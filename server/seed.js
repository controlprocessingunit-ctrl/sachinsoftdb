import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { hashPassword } from './auth.js';

export const FIXED_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Sach@1104151';

function fileSizeOrDefault(filePath, fallback) {
  try {
    return fs.statSync(filePath).size;
  } catch {
    return fallback;
  }
}

function buildWorkspaceBinaryCatalog(workspaceRoot, bundledDir) {
  const defs = [
    {
      id: 'sw_bachatbox',
      name: 'BachatBox',
      tagline: 'Smart Piggy Bank, Streaks & Daily Expense Guard',
      description:
        'A clean offline Android app for tracking daily savings. Includes Quick Save buttons, an Impulse Saver (Skip & Save) tracker, a 50/30/20 budget split calculator, and interactive 30-day saving challenges.',
      platform: 'Android',
      category: 'Finance',
      version: '1.0.0',
      priceInr: 0,
      originalPriceInr: 0,
      featured: true,
      fileName: 'BachatBox.apk',
      highlights: [
        'One-tap +₹50 / +₹100 / +₹500 quick save',
        'Beat Impulse Spend & Zero-Spend Day tracker',
        '50/30/20 rule + Safe-to-Spend-Today meter',
        '100% offline privacy + CSV report export'
      ]
    },
    {
      id: 'sw_beamtophone',
      name: 'BeamToPhone (Android)',
      tagline: 'High-Speed Local Wi-Fi File & Clipboard Transfer',
      description:
        'Transfer files, photos, and clipboard text between your PC and Android phone over local Wi-Fi without cables or internet. Scan a QR code to pair in seconds.',
      platform: 'Android',
      category: 'Utilities',
      version: '1.1.0',
      priceInr: 0,
      originalPriceInr: 0,
      featured: true,
      fileName: 'BeamToPhone.apk',
      highlights: [
        'Zero internet required — pure local Wi-Fi speed',
        'Instant QR scan pairing with PC companion',
        'Bidirectional clipboard & bulk file transfer',
        'Lightweight 6.3 MB ad-free build'
      ]
    },
    {
      id: 'sw_beamtophone_pc',
      name: 'BeamToPhone PC Client',
      tagline: 'Windows Companion EXE for BeamToPhone',
      description:
        'A lightweight Windows desktop companion for BeamToPhone. Drag and drop files straight from your PC to your Android phone over local Wi-Fi.',
      platform: 'Windows',
      category: 'Utilities',
      version: '1.1.0',
      priceInr: 0,
      originalPriceInr: 0,
      featured: false,
      fileName: 'BeamToPhone.exe',
      highlights: [
        'Portable 65 KB Windows executable',
        'Instant drag & drop file transfer',
        'Works alongside BeamToPhone Android APK',
        'No background bloatware'
      ]
    },
    {
      id: 'sw_debitpulse',
      name: 'DebitPulse',
      tagline: 'Real-Time UPI & Bank Debit Alert Monitor',
      description:
        'Clean visual summaries for every UPI transaction and bank debit. Track GPay, PhonePe, Paytm, and card expenses in one organized offline dashboard.',
      platform: 'Android',
      category: 'Finance',
      version: '1.0.0',
      priceInr: 49,
      originalPriceInr: 149,
      featured: true,
      fileName: 'DebitPulse.apk',
      highlights: [
        'Bank & UPI app smart categorization',
        'Self-transfer detection rules',
        'Monthly & daily spend insights',
        'Offline local storage, zero cloud tracking'
      ]
    },
    {
      id: 'sw_wifiprint',
      name: 'WiFiPrintMaster',
      tagline: 'Wireless Document & Photo Printing Utility',
      description:
        'Print PDFs, receipts, and photos directly from your Android phone to Wi-Fi printers with fast layout preview and automatic printer discovery.',
      platform: 'Android',
      category: 'Productivity',
      version: '1.2.0',
      priceInr: 99,
      originalPriceInr: 249,
      featured: true,
      fileName: 'New WiFiPrintMaster.apk',
      highlights: [
        'Automatic local Wi-Fi printer discovery',
        'PDF, image & receipt page scaling',
        'Zero watermark clean prints',
        'Lifetime single-device offline build'
      ]
    },
    {
      id: 'sw_rarextract',
      name: 'RarExtractPro',
      tagline: 'Fast RAR, ZIP & 7z Archive Extractor',
      description:
        'Extract and manage large RAR, ZIP, and password-protected archives quickly right on your Android device.',
      platform: 'Android',
      category: 'Utilities',
      version: '1.0.0',
      priceInr: 79,
      originalPriceInr: 199,
      featured: false,
      fileName: 'RarExtractPro.apk',
      highlights: [
        'Supports RAR, ZIP, TAR & 7z formats',
        'Password-protected archive extraction',
        'Built-in clean folder browser',
        'No ads, completely offline'
      ]
    },
    {
      id: 'sw_otpflash',
      name: 'OtpFlash',
      tagline: 'Instant OTP Reader & Quick Copy Overlay',
      description:
        'Boost productivity by highlighting incoming OTP SMS messages instantly with one-tap copy and automatic cleanup.',
      platform: 'Android',
      category: 'Utilities',
      version: '1.0.0',
      priceInr: 0,
      originalPriceInr: 0,
      featured: false,
      fileName: 'OtpFlash.apk',
      highlights: [
        'Instant OTP extraction & 1-tap copy',
        'Clean minimal history log',
        'Battery-friendly background listener',
        '100% offline — SMS never leaves device'
      ]
    },
    {
      id: 'sw_pdfshelf',
      name: 'PdfShelf',
      tagline: 'Organized Offline PDF Library & Reader',
      description:
        'Organize notes, invoices, eBooks, and study PDFs into custom shelves and tags for fast, distraction-free reading.',
      platform: 'Android',
      category: 'Productivity',
      version: '1.0.0',
      priceInr: 0,
      originalPriceInr: 0,
      featured: false,
      fileName: 'PdfShelf.apk',
      highlights: [
        'Fast offline PDF rendering',
        'Custom shelves & quick search',
        'Bookmark last-read page',
        'Lightweight & clean UI'
      ]
    },
    {
      id: 'sw_gmailvault',
      name: 'GmailVaultPDF',
      tagline: 'Save & Archive Important Bills & PDFs',
      description:
        'Save important email invoices and PDF documents into a structured local vault so you can find them whenever needed.',
      platform: 'Android',
      category: 'Productivity',
      version: '1.0.0',
      priceInr: 99,
      originalPriceInr: 199,
      featured: false,
      fileName: 'GmailVaultPDF.apk',
      highlights: [
        'Smart PDF archiving & quick filtering',
        'Export & share organized bundles',
        'Offline local vault protection',
        'Ideal for freelancers & receipts'
      ]
    },
    {
      id: 'sw_safevault',
      name: 'SafeVault Offline (SACHIN_SM)',
      tagline: 'Encrypted Local Password & Secret Notes Vault',
      description:
        'Keep passwords, PINs, and private notes protected inside an encrypted local vault with zero cloud storage.',
      platform: 'Android',
      category: 'Security',
      version: '1.0.0',
      priceInr: 149,
      originalPriceInr: 299,
      featured: false,
      fileName: 'SACHIN_SM.apk',
      highlights: [
        'Zero-cloud offline encrypted storage',
        'PIN / Biometric vault lock',
        'Encrypted local backup & restore',
        'Clean account categorization'
      ]
    },
    {
      id: 'sw_pohomaster',
      name: 'PO/HO Master',
      tagline: 'Field & Branch Office Operations Companion',
      description:
        'Dedicated Android utility to streamline PO/HO workflows, daily records, and field reporting.',
      platform: 'Android',
      category: 'Business',
      version: '1.0.0',
      priceInr: 149,
      originalPriceInr: 299,
      featured: false,
      fileName: 'PO_HO_Master.apk',
      highlights: [
        'Structured daily reporting templates',
        'Fast offline entry & quick export',
        'Built for practical field usage',
        'Regular updates via SachinSoft Diary'
      ]
    }
  ];

  const now = Date.now();
  return defs
    .map((item, idx) => {
      const bundledPath = bundledDir ? path.join(bundledDir, item.fileName) : null;
      const rootPath = path.join(workspaceRoot, item.fileName);
      const hasBundled = bundledPath && fs.existsSync(bundledPath);
      const candidatePath = hasBundled ? bundledPath : rootPath;
      const exists = fs.existsSync(candidatePath);
      if (!exists) return null;
      const sizeBytes = fileSizeOrDefault(candidatePath, 0);
      return {
        id: item.id,
        name: item.name,
        tagline: item.tagline,
        description: item.description,
        platform: item.platform,
        category: item.category,
        version: item.version,
        priceInr: item.priceInr,
        originalPriceInr: item.originalPriceInr,
        featured: item.featured,
        fileName: item.fileName,
        storageType: hasBundled ? 'bundled' : 'workspace',
        storageRef: item.fileName,
        sizeBytes,
        downloads: 120 + idx * 37,
        highlights: item.highlights,
        createdAt: now - (defs.length - idx) * 86400000,
        updatedAt: now - idx * 43200000
      };
    })
    .filter(Boolean);
}

export function createInitialStore(workspaceRoot, bundledDir) {
  const now = Date.now();
  const software = buildWorkspaceBinaryCatalog(workspaceRoot, bundledDir);

  const diary = [
    {
      id: 'diary_1',
      title: 'Welcome to My Software Diary — Why I Built This Platform',
      tag: 'Story',
      mood: '✨',
      softwareId: 'sw_bachatbox',
      pinned: true,
      likes: 42,
      dateLabel: '2026-12-24',
      content:
        'I build practical Android and Windows utilities to solve everyday problems — from tracking savings and transferring files without cables to printing wirelessly over Wi-Fi. This site works as both my software download hub and a digital release diary where every build, changelog, and story lives in one place.',
      createdAt: now - 3600000
    },
    {
      id: 'diary_2',
      title: 'WiFiPrintMaster v1.2 — Faster Local Printer Discovery',
      tag: 'Release',
      mood: '🖨️',
      softwareId: 'sw_wifiprint',
      pinned: false,
      likes: 28,
      dateLabel: '2026-12-24',
      content:
        'Released a new build of WiFiPrintMaster today. Previously, some network printers took 4–5 seconds to appear; local mDNS discovery is now optimized so print previews and page scaling open almost instantaneously.',
      createdAt: now - 18 * 3600000
    },
    {
      id: 'diary_3',
      title: 'BachatBox v1.0 — Piggy Bank + 50/30/20 Rule in One Offline App',
      tag: 'Release',
      mood: '🪙',
      softwareId: 'sw_bachatbox',
      pinned: false,
      likes: 35,
      dateLabel: '2026-12-19',
      content:
        'Saving money does not require complicated spreadsheets. BachatBox includes a "Skip & Save" feature — whenever you skip ordering out or an impulse purchase, one tap drops that exact amount into your digital piggy bank and extends your streak.',
      createdAt: now - 5 * 86400000
    },
    {
      id: 'diary_4',
      title: 'BeamToPhone (Android + Windows EXE) — Cable-Free Transfer Log',
      tag: 'Dev Note',
      mood: '⚡',
      softwareId: 'sw_beamtophone',
      pinned: false,
      likes: 19,
      dateLabel: '2026-12-18',
      content:
        'Hunting for a USB cable every time you want to send an APK or photo from your laptop to your phone gets old fast. That is why I built this 65 KB Windows EXE and Android APK pair — scan a QR code and transfer over local Wi-Fi at full speed.',
      createdAt: now - 6 * 86400000
    }
  ];

  const coupons = [
    { code: 'WELCOME50', discountPercent: 50, active: true, createdAt: now },
    { code: 'FRIEND100', discountPercent: 100, active: true, createdAt: now }
  ];

  const sessionSecret = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

  return {
    version: 1,
    sessionSecret,
    adminPasswordHash: hashPassword(FIXED_ADMIN_PASSWORD),
    settings: {
      siteName: 'SachinSoft',
      siteTagline: 'Personal Software Hub & Digital Diary',
      ownerName: 'Sachin Kumar',
      heroBadge: 'Built with ❤️ • 100% Tested Offline & Utility Software',
      heroTitle: 'Your Software Hub. One Digital Diary.',
      heroSubtitle:
        'Download my Android APKs and Windows utilities directly, read the dev story behind every release, and unlock Pro tools instantly via UPI.',
      upiId: 'sachinkumar@upi',
      upiPayeeName: 'Sachin Kumar',
      autoApproveOrders: false,
      razorpayKeyId: '',
      supportEmail: 'support@sachinsoft.local',
      supportWhatsapp: ''
    },
    software,
    diary,
    orders: [],
    coupons
  };
}
