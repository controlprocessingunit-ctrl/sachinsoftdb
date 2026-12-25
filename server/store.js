import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createInitialStore, FIXED_ADMIN_PASSWORD } from './seed.js';
import { hashPassword } from './auth.js';

export class StoreManager {
  constructor({ dataDir, workspaceRoot, projectRoot, driveSync = null }) {
    this.dataDir = dataDir;
    this.uploadsDir = path.join(dataDir, 'uploads');
    this.storeFile = path.join(dataDir, 'store.json');
    this.workspaceRoot = path.resolve(workspaceRoot);
    this.bundledDir = path.resolve(projectRoot || workspaceRoot, 'binaries');
    this.driveSync = driveSync;

    fs.mkdirSync(this.dataDir, { recursive: true });
    fs.mkdirSync(this.uploadsDir, { recursive: true });

    this.state = this.loadOrInit();
  }

  normalizePasswordAndSecrets(obj) {
    // Always enforce the configured fixed admin password so it never drifts or resets
    obj.adminPasswordHash = hashPassword(FIXED_ADMIN_PASSWORD);
    if (process.env.SESSION_SECRET) {
      obj.sessionSecret = process.env.SESSION_SECRET;
    } else if (!obj.sessionSecret) {
      obj.sessionSecret = crypto.randomBytes(32).toString('hex');
    }
    return obj;
  }

  loadOrInit() {
    if (fs.existsSync(this.storeFile)) {
      try {
        const raw = fs.readFileSync(this.storeFile, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.software)) {
          return this.normalizePasswordAndSecrets(parsed);
        }
      } catch {
        // Fall through to re-init if corrupted
      }
    }
    const fresh = this.normalizePasswordAndSecrets(
      createInitialStore(this.workspaceRoot, this.bundledDir)
    );
    this.save(fresh, { skipDrive: true });
    return fresh;
  }

  applyExternalState(parsed) {
    const normalized = this.normalizePasswordAndSecrets(parsed);
    this.save(normalized, { skipDrive: true });
  }

  save(nextState = this.state, { skipDrive = false } = {}) {
    this.state = nextState;
    const tmp = `${this.storeFile}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(nextState, null, 2), 'utf8');
    fs.renameSync(tmp, this.storeFile);
    if (!skipDrive && this.driveSync) {
      this.driveSync.queueStoreSync(this.state);
    }
  }

  getPublicBootstrap() {
    const { settings, software, diary } = this.state;
    const totalDownloads = software.reduce((acc, s) => acc + (s.downloads || 0), 0);
    return {
      settings: {
        siteName: settings.siteName,
        siteTagline: settings.siteTagline,
        ownerName: settings.ownerName,
        heroBadge: settings.heroBadge,
        heroTitle: settings.heroTitle,
        heroSubtitle: settings.heroSubtitle,
        upiId: settings.upiId,
        upiPayeeName: settings.upiPayeeName,
        autoApproveOrders: Boolean(settings.autoApproveOrders),
        razorpayEnabled: Boolean(settings.razorpayKeyId),
        supportEmail: settings.supportEmail,
        supportWhatsapp: settings.supportWhatsapp
      },
      stats: {
        totalApps: software.length,
        freeApps: software.filter((s) => Number(s.priceInr) <= 0).length,
        proApps: software.filter((s) => Number(s.priceInr) > 0).length,
        totalDownloads,
        totalDiaryEntries: diary.length
      },
      software: [...software].sort(
        (a, b) => Number(b.featured) - Number(a.featured) || b.updatedAt - a.updatedAt
      ),
      diary: [...diary].sort(
        (a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt
      )
    };
  }

  resolveSoftwareFilePath(item) {
    if (!item || !item.storageRef) return null;
    if (item.storageType === 'upload') {
      const safeName = path.basename(item.storageRef);
      const resolved = path.resolve(this.uploadsDir, safeName);
      if (!resolved.startsWith(path.resolve(this.uploadsDir))) return null;
      return fs.existsSync(resolved) ? resolved : null;
    }
    if (item.storageType === 'bundled') {
      const safeName = path.basename(item.storageRef);
      const resolved = path.resolve(this.bundledDir, safeName);
      if (!resolved.startsWith(this.bundledDir)) return null;
      return fs.existsSync(resolved) ? resolved : null;
    }
    if (item.storageType === 'workspace') {
      const safeName = path.basename(item.storageRef);
      const bundledFallback = path.resolve(this.bundledDir, safeName);
      if (bundledFallback.startsWith(this.bundledDir) && fs.existsSync(bundledFallback)) {
        return bundledFallback;
      }
      const resolved = path.resolve(this.workspaceRoot, safeName);
      if (path.dirname(resolved) !== this.workspaceRoot) return null;
      return fs.existsSync(resolved) ? resolved : null;
    }
    return null;
  }

  calculateOrderAmount(softwareItem, couponCode) {
    const basePrice = Math.max(0, Number(softwareItem.priceInr) || 0);
    if (!couponCode) {
      return { basePrice, discountInr: 0, finalPrice: basePrice, appliedCoupon: null };
    }
    const clean = String(couponCode).trim().toUpperCase();
    const coupon = this.state.coupons.find((c) => c.active && c.code.toUpperCase() === clean);
    if (!coupon) {
      return { basePrice, discountInr: 0, finalPrice: basePrice, appliedCoupon: null, invalidCoupon: true };
    }
    const pct = Math.min(100, Math.max(0, Number(coupon.discountPercent) || 0));
    const discountInr = Math.round((basePrice * pct) / 100);
    const finalPrice = Math.max(0, basePrice - discountInr);
    return { basePrice, discountInr, finalPrice, appliedCoupon: coupon.code };
  }

  buildUpiLink({ amountInr, orderId }) {
    const pa = encodeURIComponent(this.state.settings.upiId || 'sachinkumar@upi');
    const pn = encodeURIComponent(this.state.settings.upiPayeeName || 'Sachin Kumar');
    const tn = encodeURIComponent(`SoftDiary ${orderId}`);
    const am = encodeURIComponent(String(amountInr));
    return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&tn=${tn}&cu=INR`;
  }

  createOrder({ softwareId, buyerName, buyerEmail, buyerPhone, couponCode }) {
    const item = this.state.software.find((s) => s.id === softwareId);
    if (!item) return { error: 'Software not found' };
    const pricing = this.calculateOrderAmount(item, couponCode);
    if (pricing.invalidCoupon) {
      return { error: 'Invalid or expired coupon code' };
    }
    const orderId = `ORD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const now = Date.now();
    const isFreeNow = pricing.finalPrice === 0;
    const status = isFreeNow ? 'APPROVED' : 'AWAITING_PAYMENT';
    const downloadToken = isFreeNow ? `dl_${crypto.randomBytes(16).toString('hex')}` : null;

    const order = {
      id: orderId,
      softwareId: item.id,
      softwareName: item.name,
      buyerName: String(buyerName || '').trim(),
      buyerEmail: String(buyerEmail || '').trim(),
      buyerPhone: String(buyerPhone || '').trim(),
      basePriceInr: pricing.basePrice,
      discountInr: pricing.discountInr,
      amountInr: pricing.finalPrice,
      couponCode: pricing.appliedCoupon,
      utr: isFreeNow ? 'COUPON_100' : '',
      status,
      downloadToken,
      createdAt: now,
      updatedAt: now
    };

    this.state.orders.unshift(order);
    this.save();
    return {
      order,
      upiLink: isFreeNow ? null : this.buildUpiLink({ amountInr: pricing.finalPrice, orderId })
    };
  }

  submitOrderUtr({ orderId, utr }) {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) return { error: 'Order not found' };
    const cleanUtr = String(utr || '').trim();
    if (cleanUtr.length < 6) {
      return { error: 'Please enter a valid 6+ character UTR / Transaction ID' };
    }
    order.utr = cleanUtr;
    order.updatedAt = Date.now();
    if (this.state.settings.autoApproveOrders) {
      order.status = 'APPROVED';
      if (!order.downloadToken) {
        order.downloadToken = `dl_${crypto.randomBytes(16).toString('hex')}`;
      }
    } else {
      order.status = 'PENDING_VERIFICATION';
    }
    this.save();
    return { order };
  }

  approveOrder(orderId) {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) return null;
    order.status = 'APPROVED';
    if (!order.downloadToken) {
      order.downloadToken = `dl_${crypto.randomBytes(16).toString('hex')}`;
    }
    order.updatedAt = Date.now();
    this.save();
    return order;
  }

  rejectOrder(orderId) {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) return null;
    order.status = 'REJECTED';
    order.downloadToken = null;
    order.updatedAt = Date.now();
    this.save();
    return order;
  }

  lookupOrders(query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return [];
    return this.state.orders
      .filter(
        (o) =>
          o.id.toLowerCase() === q ||
          (o.buyerEmail && o.buyerEmail.toLowerCase() === q) ||
          (o.utr && o.utr.toLowerCase() === q)
      )
      .slice(0, 20);
  }

  verifyDownloadAccess(softwareId, token) {
    const item = this.state.software.find((s) => s.id === softwareId);
    if (!item) return { ok: false, status: 404, error: 'Software not found' };
    if (Number(item.priceInr) <= 0) {
      return { ok: true, item };
    }
    if (!token) {
      return { ok: false, status: 402, error: 'Payment required before downloading this Pro software' };
    }
    const order = this.state.orders.find(
      (o) => o.softwareId === softwareId && o.status === 'APPROVED' && o.downloadToken === token
    );
    if (!order) {
      return { ok: false, status: 403, error: 'Invalid or unapproved download token' };
    }
    return { ok: true, item, order };
  }

  recordDownload(softwareId) {
    const item = this.state.software.find((s) => s.id === softwareId);
    if (!item) return;
    item.downloads = (item.downloads || 0) + 1;
    this.save();
  }
}
