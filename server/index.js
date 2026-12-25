import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import QRCode from 'qrcode';
import {
  extractBearerToken,
  signSessionToken,
  verifyPassword,
  verifySessionToken
} from './auth.js';
import { StoreManager } from './store.js';
import { DriveSyncManager } from './driveSync.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');

export function createApp({
  dataDir = path.join(PROJECT_ROOT, 'data'),
  workspaceRoot = path.resolve(PROJECT_ROOT, '..'),
  projectRoot = PROJECT_ROOT,
  clientDistDir = path.join(PROJECT_ROOT, 'client', 'dist'),
  enableDriveSync = true
} = {}) {
  const driveSync = enableDriveSync ? new DriveSyncManager() : null;
  const store = new StoreManager({ dataDir, workspaceRoot, projectRoot, driveSync });
  const app = express();
  app.set('trust proxy', 1);

  const readyPromise = driveSync
    ? driveSync.initializeAndRestore(store)
    : Promise.resolve(false);

  app.use(express.json({ limit: '4mb' }));

  // Ensure initial Google Drive restore finishes before handling requests
  app.use(async (_req, _res, next) => {
    await readyPromise;
    next();
  });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, store.uploadsDir),
    filename: (_req, file, cb) => {
      const base = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
      cb(null, `${Date.now()}_${base}`);
    }
  });

  const upload = multer({
    storage,
    limits: { fileSize: 250 * 1024 * 1024 }
  });

  function requireAdmin(req, res, next) {
    const token = extractBearerToken(req);
    const verified = verifySessionToken(token, store.state.sessionSecret);
    if (!verified || verified.role !== 'admin') {
      return res.status(401).json({ error: 'Admin authentication required' });
    }
    req.admin = verified;
    return next();
  }

  // ---------------- PUBLIC API ----------------
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, time: Date.now(), driveSync: Boolean(driveSync?.enabled) });
  });

  app.get('/api/public/bootstrap', (_req, res) => {
    res.json(store.getPublicBootstrap());
  });

  app.post('/api/public/diary/:id/like', (req, res) => {
    const entry = store.state.diary.find((d) => d.id === req.params.id);
    if (!entry) return res.status(404).json({ error: 'Diary entry not found' });
    entry.likes = (entry.likes || 0) + 1;
    store.save();
    return res.json({ id: entry.id, likes: entry.likes });
  });

  app.post('/api/public/orders', async (req, res) => {
    const { softwareId, buyerName, buyerEmail, buyerPhone, couponCode } = req.body || {};
    if (!softwareId || !buyerName || !buyerEmail) {
      return res.status(400).json({ error: 'Name, email, and softwareId are required' });
    }
    const result = store.createOrder({ softwareId, buyerName, buyerEmail, buyerPhone, couponCode });
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }
    let qrDataUrl = null;
    if (result.upiLink) {
      qrDataUrl = await QRCode.toDataURL(result.upiLink, { width: 300, margin: 2 });
    }
    return res.status(201).json({
      order: result.order,
      upiLink: result.upiLink,
      qrDataUrl
    });
  });

  app.post('/api/public/orders/:orderId/submit-utr', (req, res) => {
    const result = store.submitOrderUtr({
      orderId: req.params.orderId,
      utr: req.body?.utr
    });
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }
    return res.json({ order: result.order });
  });

  app.get('/api/public/orders/lookup', (req, res) => {
    const orders = store.lookupOrders(req.query.q);
    return res.json({ orders });
  });

  app.get('/api/public/download/:softwareId', (req, res) => {
    const access = store.verifyDownloadAccess(req.params.softwareId, req.query.token);
    if (!access.ok) {
      return res.status(access.status).json({ error: access.error });
    }
    const filePath = store.resolveSoftwareFilePath(access.item);
    if (!filePath) {
      return res.status(404).json({ error: 'Software binary file missing on server' });
    }
    store.recordDownload(access.item.id);
    return res.download(filePath, access.item.fileName);
  });

  // ---------------- ADMIN AUTH ----------------
  app.post('/api/admin/login', (req, res) => {
    const password = String(req.body?.password || '');
    if (!verifyPassword(password, store.state.adminPasswordHash)) {
      return res.status(401).json({ error: 'Invalid admin password' });
    }
    const token = signSessionToken(
      { role: 'admin', exp: Date.now() + 7 * 24 * 60 * 60 * 1000 },
      store.state.sessionSecret
    );
    return res.json({ token });
  });

  app.get('/api/admin/me', requireAdmin, (_req, res) => {
    res.json({ authenticated: true });
  });

  // ---------------- ADMIN OVERVIEW ----------------
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const totalDownloads = store.state.software.reduce((sum, s) => sum + (s.downloads || 0), 0);
    const approvedOrders = store.state.orders.filter((o) => o.status === 'APPROVED');
    const totalRevenueInr = approvedOrders.reduce((sum, o) => sum + (Number(o.amountInr) || 0), 0);
    const pendingOrdersCount = store.state.orders.filter((o) => o.status === 'PENDING_VERIFICATION').length;

    res.json({
      stats: {
        totalApps: store.state.software.length,
        totalDownloads,
        totalRevenueInr,
        pendingOrdersCount,
        totalDiaryEntries: store.state.diary.length
      },
      driveSync: {
        enabled: Boolean(driveSync?.enabled),
        lastSyncAt: driveSync?.lastSyncAt || null,
        lastError: driveSync?.lastError || ''
      },
      settings: store.state.settings,
      software: store.state.software,
      diary: store.state.diary,
      orders: store.state.orders,
      coupons: store.state.coupons
    });
  });

  // ---------------- ADMIN BACKUP / RESTORE ----------------
  app.get('/api/admin/backup', requireAdmin, (_req, res) => {
    res.setHeader('Content-Disposition', 'attachment; filename="sachinsoftdb-backup.json"');
    res.json(store.state);
  });

  app.post('/api/admin/restore', requireAdmin, (req, res) => {
    const incoming = req.body;
    if (!incoming || !Array.isArray(incoming.software) || !Array.isArray(incoming.diary)) {
      return res.status(400).json({ error: 'Invalid backup JSON payload' });
    }
    store.applyExternalState(incoming);
    if (driveSync?.enabled) {
      driveSync.queueStoreSync(store.state);
    }
    return res.json({ restored: true });
  });

  // ---------------- ADMIN SOFTWARE CRUD ----------------
  function parseHighlights(raw) {
    if (Array.isArray(raw)) return raw.map((x) => String(x).trim()).filter(Boolean);
    return String(raw || '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
  }

  app.post('/api/admin/software', requireAdmin, upload.single('binary'), (req, res) => {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Software name is required' });
    if (!req.file) return res.status(400).json({ error: 'Please upload a software file (.apk, .exe, .zip, etc.)' });

    const now = Date.now();
    const item = {
      id: `sw_${crypto.randomBytes(4).toString('hex')}`,
      name,
      tagline: String(body.tagline || '').trim(),
      description: String(body.description || '').trim(),
      platform: String(body.platform || 'Android'),
      category: String(body.category || 'Utilities'),
      version: String(body.version || '1.0.0'),
      priceInr: Math.max(0, Number(body.priceInr) || 0),
      originalPriceInr: Math.max(0, Number(body.originalPriceInr) || 0),
      featured: body.featured === 'true' || body.featured === true,
      fileName: path.basename(req.file.originalname),
      storageType: 'upload',
      storageRef: req.file.filename,
      sizeBytes: req.file.size,
      downloads: 0,
      highlights: parseHighlights(body.highlights),
      createdAt: now,
      updatedAt: now
    };
    store.state.software.unshift(item);
    store.save();
    if (driveSync?.enabled) {
      driveSync.queueUploadBinary(req.file.path, req.file.filename);
    }
    return res.status(201).json({ software: item });
  });

  app.put('/api/admin/software/:id', requireAdmin, upload.single('binary'), (req, res) => {
    const idx = store.state.software.findIndex((s) => s.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Software not found' });

    const existing = store.state.software[idx];
    const body = req.body || {};

    let storageType = existing.storageType;
    let storageRef = existing.storageRef;
    let fileName = existing.fileName;
    let sizeBytes = existing.sizeBytes;

    if (req.file) {
      if (existing.storageType === 'upload' && existing.storageRef) {
        const oldPath = path.resolve(store.uploadsDir, path.basename(existing.storageRef));
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      storageType = 'upload';
      storageRef = req.file.filename;
      fileName = path.basename(req.file.originalname);
      sizeBytes = req.file.size;
      if (driveSync?.enabled) {
        driveSync.queueUploadBinary(req.file.path, req.file.filename);
      }
    }

    const updated = {
      ...existing,
      name: body.name !== undefined ? String(body.name).trim() : existing.name,
      tagline: body.tagline !== undefined ? String(body.tagline).trim() : existing.tagline,
      description: body.description !== undefined ? String(body.description).trim() : existing.description,
      platform: body.platform !== undefined ? String(body.platform) : existing.platform,
      category: body.category !== undefined ? String(body.category) : existing.category,
      version: body.version !== undefined ? String(body.version) : existing.version,
      priceInr: body.priceInr !== undefined ? Math.max(0, Number(body.priceInr) || 0) : existing.priceInr,
      originalPriceInr:
        body.originalPriceInr !== undefined ? Math.max(0, Number(body.originalPriceInr) || 0) : existing.originalPriceInr,
      featured: body.featured !== undefined ? body.featured === 'true' || body.featured === true : existing.featured,
      highlights: body.highlights !== undefined ? parseHighlights(body.highlights) : existing.highlights,
      storageType,
      storageRef,
      fileName,
      sizeBytes,
      updatedAt: Date.now()
    };

    store.state.software[idx] = updated;
    store.save();
    return res.json({ software: updated });
  });

  app.delete('/api/admin/software/:id', requireAdmin, (req, res) => {
    const idx = store.state.software.findIndex((s) => s.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Software not found' });
    const [removed] = store.state.software.splice(idx, 1);
    if (removed.storageType === 'upload' && removed.storageRef) {
      const p = path.resolve(store.uploadsDir, path.basename(removed.storageRef));
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
    store.save();
    return res.json({ deleted: removed.id });
  });

  // ---------------- ADMIN DIARY CRUD ----------------
  app.post('/api/admin/diary', requireAdmin, (req, res) => {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const content = String(body.content || '').trim();
    if (!title || !content) return res.status(400).json({ error: 'Title and content are required' });

    const entry = {
      id: `diary_${crypto.randomBytes(4).toString('hex')}`,
      title,
      tag: String(body.tag || 'Release'),
      mood: String(body.mood || '📝'),
      softwareId: body.softwareId || null,
      pinned: Boolean(body.pinned),
      likes: 0,
      dateLabel: String(body.dateLabel || new Date().toISOString().slice(0, 10)),
      content,
      createdAt: Date.now()
    };
    store.state.diary.unshift(entry);
    store.save();
    return res.status(201).json({ entry });
  });

  app.put('/api/admin/diary/:id', requireAdmin, (req, res) => {
    const entry = store.state.diary.find((d) => d.id === req.params.id);
    if (!entry) return res.status(404).json({ error: 'Diary entry not found' });
    const body = req.body || {};
    if (body.title !== undefined) entry.title = String(body.title).trim();
    if (body.content !== undefined) entry.content = String(body.content).trim();
    if (body.tag !== undefined) entry.tag = String(body.tag);
    if (body.mood !== undefined) entry.mood = String(body.mood);
    if (body.softwareId !== undefined) entry.softwareId = body.softwareId || null;
    if (body.pinned !== undefined) entry.pinned = Boolean(body.pinned);
    if (body.dateLabel !== undefined) entry.dateLabel = String(body.dateLabel);
    store.save();
    return res.json({ entry });
  });

  app.delete('/api/admin/diary/:id', requireAdmin, (req, res) => {
    const idx = store.state.diary.findIndex((d) => d.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Diary entry not found' });
    const [removed] = store.state.diary.splice(idx, 1);
    store.save();
    return res.json({ deleted: removed.id });
  });

  // ---------------- ADMIN ORDERS & COUPONS ----------------
  app.post('/api/admin/orders/:orderId/approve', requireAdmin, (req, res) => {
    const updated = store.approveOrder(req.params.orderId);
    if (!updated) return res.status(404).json({ error: 'Order not found' });
    return res.json({ order: updated });
  });

  app.post('/api/admin/orders/:orderId/reject', requireAdmin, (req, res) => {
    const updated = store.rejectOrder(req.params.orderId);
    if (!updated) return res.status(404).json({ error: 'Order not found' });
    return res.json({ order: updated });
  });

  app.post('/api/admin/coupons', requireAdmin, (req, res) => {
    const code = String(req.body?.code || '').trim().toUpperCase();
    const discountPercent = Math.min(100, Math.max(1, Number(req.body?.discountPercent) || 0));
    if (!code || discountPercent <= 0) {
      return res.status(400).json({ error: 'Valid coupon code and discount % required' });
    }
    const existing = store.state.coupons.find((c) => c.code === code);
    if (existing) {
      existing.discountPercent = discountPercent;
      existing.active = true;
    } else {
      store.state.coupons.push({ code, discountPercent, active: true, createdAt: Date.now() });
    }
    store.save();
    return res.status(201).json({ coupons: store.state.coupons });
  });

  app.delete('/api/admin/coupons/:code', requireAdmin, (req, res) => {
    const code = String(req.params.code || '').toUpperCase();
    store.state.coupons = store.state.coupons.filter((c) => c.code !== code);
    store.save();
    return res.json({ coupons: store.state.coupons });
  });

  // ---------------- ADMIN SETTINGS ----------------
  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const body = req.body || {};
    const allowedKeys = [
      'siteName',
      'siteTagline',
      'ownerName',
      'heroBadge',
      'heroTitle',
      'heroSubtitle',
      'upiId',
      'upiPayeeName',
      'autoApproveOrders',
      'razorpayKeyId',
      'supportEmail',
      'supportWhatsapp'
    ];
    for (const k of allowedKeys) {
      if (body[k] !== undefined) {
        store.state.settings[k] = k === 'autoApproveOrders' ? Boolean(body[k]) : String(body[k]).trim();
      }
    }
    store.save();
    return res.json({ settings: store.state.settings });
  });

  // ---------------- FRONTEND STATIC & SPA FALLBACK ----------------
  if (fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  return { app, store, driveSync, readyPromise };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  const { app, readyPromise } = createApp();
  readyPromise.finally(() => {
    app.listen(port, () => {
      console.log(`SoftDiaryStore running on http://localhost:${port}`);
    });
  });
}
