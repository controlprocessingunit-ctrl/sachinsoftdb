import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { hashPassword } from './auth.js';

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
      tagline: 'Smart Gullak, Streak & Daily Expense Guard',
      description:
        'Apne daily savings ko track karne ka sabse aasan offline Android app. Isme Jhatpat Bachat quick-save buttons, Skip & Save impulse blocker, 50/30/20 rule calculator, aur interactive 30-day saving challenges shamil hain.',
      platform: 'Android',
      category: 'Finance',
      version: '1.0.0',
      priceInr: 0,
      originalPriceInr: 0,
      featured: true,
      fileName: 'BachatBox.apk',
      highlights: [
        'One-tap +₹50 / +₹100 / +₹500 Gullak save',
        'Beat Impulse Spend & Zero-Spend Day tracker',
        '50/30/20 rule + Safe-to-Spend-Today meter',
        '100% offline privacy + CSV report export'
      ]
    },
    {
      id: 'sw_beamtophone',
      name: 'BeamToPhone (Android)',
      tagline: 'High-Speed Local Wi-Fi File & Clipboard Beam',
      description:
        'Bina cable aur bina internet ke PC aur Phone ke beech files, photos, aur text clipboard turant share karein. QR code scan karke seconds mein connect hota hai.',
      platform: 'Android',
      category: 'Utilities',
      version: '1.1.0',
      priceInr: 0,
      originalPriceInr: 0,
      featured: true,
      fileName: 'BeamToPhone.apk',
      highlights: [
        'Zero internet required — pure local Wi-Fi speed',
        'QR scan instant pairing with PC companion',
        'Bidirectional clipboard & bulk file transfer',
        'Lightweight 6.3 MB ad-free build'
      ]
    },
    {
      id: 'sw_beamtophone_pc',
      name: 'BeamToPhone PC Client',
      tagline: 'Windows Companion EXE for BeamToPhone',
      description:
        'Windows desktop aur laptop ke liye lightweight BeamToPhone client. Apne PC se seedhe Android phone par files drag-and-drop karke bhejein.',
      platform: 'Windows',
      category: 'Utilities',
      version: '1.1.0',
      priceInr: 0,
      originalPriceInr: 0,
      featured: false,
      fileName: 'BeamToPhone.exe',
      highlights: [
        'Portable 65 KB Windows executable',
        'Instant drag & drop file beaming',
        'Works alongside BeamToPhone Android APK',
        'No background bloatware'
      ]
    },
    {
      id: 'sw_debitpulse',
      name: 'DebitPulse',
      tagline: 'Real-Time UPI & Bank Debit Alert Monitor',
      description:
        'Har UPI transaction aur bank debit par clean visual summary. Apne GPay, PhonePe, Paytm, aur card kharchon ka instant hisaab ek jagah dekhein.',
      platform: 'Android',
      category: 'Finance',
      version: '1.0.0',
      priceInr: 49,
      originalPriceInr: 149,
      featured: true,
      fileName: 'DebitPulse.apk',
      highlights: [
        'Bank & UPI app wise smart categorization',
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
        'Apne Android phone se Wi-Fi printers par seedhe PDF, receipts, aur photos print karein — fast layout preview aur printer auto-discovery ke saath.',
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
        'Bade RAR, ZIP, aur password-protected archives ko phone par tezi se extract aur manage karne ka pro tool.',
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
        'Incoming OTP SMS ko turant highlight karke 1-tap copy aur auto-clear capability ke saath productivity badhayein.',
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
        'Battery friendly background listener',
        '100% offline — SMS never leaves device'
      ]
    },
    {
      id: 'sw_pdfshelf',
      name: 'PdfShelf',
      tagline: 'Organized Offline PDF Library & Reader',
      description:
        'Apne sabhi notes, bills, eBooks aur study PDFs ko shelves aur tags mein sajayein aur distraction-free padhein.',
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
        'Important email invoices aur PDF documents ko structured local vault mein save karein taaki zaroorat padne par turant mil sakein.',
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
        'Apne passwords, PINs, aur private notes ko bina kisi cloud server ke phone mein encrypted vault ke andar surakshit rakhein.',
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
        'Clean categorization for accounts'
      ]
    },
    {
      id: 'sw_pohomaster',
      name: 'PO/HO Master',
      tagline: 'Field & Branch Office Operations Companion',
      description:
        'PO aur HO workflows, daily records, aur field reporting ko streamline karne ke liye dedicated Android utility.',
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
      title: 'Welcome to My Software Diary — Kyun banaya yeh platform?',
      tag: 'Story',
      mood: '✨',
      softwareId: 'sw_bachatbox',
      pinned: true,
      likes: 42,
      dateLabel: '2026-12-24',
      content:
        'Main roz kuch naye tools aur Android/PC utilities banata hoon jo real-life problems solve karein — chahe paise bachana ho, bina cable ke files bhejni ho, ya Wi-Fi se direct print nikalna ho. Yeh site meri digital diary bhi hai aur download hub bhi: yahan aapko har app ka latest build, uske peeche ki kahani, aur har update ka changelog milega.',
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
        'Aaj WiFiPrintMaster ka naya build release kiya hai. Purane version mein kuch network printers ko detect hone mein 4–5 seconds lagte the; ab local mDNS discovery ko optimize kiya hai jisse print preview aur page scaling turant open hota hai.',
      createdAt: now - 18 * 3600000
    },
    {
      id: 'diary_3',
      title: 'BachatBox v1.0 — Gullak + 50/30/20 Rule in One Offline App',
      tag: 'Release',
      mood: '🪙',
      softwareId: 'sw_bachatbox',
      pinned: false,
      likes: 35,
      dateLabel: '2026-12-19',
      content:
        'Paise bachane ke liye complex spreadsheets ki zaroorat nahi hoti. BachatBox mein maine "Skip & Save" feature dala hai — jab bhi aap bahar ka khana ya impulse buy skip karte hain, ek tap mein woh paisa aapki Gullak mein jud jaata hai aur streak badhti hai.',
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
        'Har baar phone se laptop par APK ya photos bhejne ke liye USB dhoondhna irritating tha. Isliye 65 KB ka Windows EXE aur Android APK pair banaya — bas QR scan karo aur local Wi-Fi par full speed transfer shuru!',
      createdAt: now - 6 * 86400000
    }
  ];

  const coupons = [
    { code: 'WELCOME50', discountPercent: 50, active: true, createdAt: now },
    { code: 'FRIEND100', discountPercent: 100, active: true, createdAt: now }
  ];

  const initialPassword = process.env.ADMIN_PASSWORD || 'sachin@admin123';
  const sessionSecret = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

  return {
    version: 1,
    sessionSecret,
    adminPasswordHash: hashPassword(initialPassword),
    settings: {
      siteName: 'SachinSoft',
      siteTagline: 'Personal Software Hub & Digital Diary',
      ownerName: 'Sachin Kumar',
      heroBadge: 'Built with ❤️ • 100% Tested Offline & Utility Software',
      heroTitle: 'Apne Softwares. Ek Digital Diary.',
      heroSubtitle:
        'Mere banaye Android APKs aur Windows tools seedhe download karein, har release ke peeche ki Dev Diary padhein, aur Pro tools instant UPI se unlock karein.',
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
