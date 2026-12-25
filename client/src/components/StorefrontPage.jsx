import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Download,
  Lock,
  Search,
  Shield,
  Smartphone,
  Sparkles,
  Terminal,
  Zap
} from 'lucide-react';
import { formatBytes } from '../api.js';

const FAQS = [
  {
    q: 'How do I install downloaded software?',
    a: 'For Android (.apk) files, open the downloaded file and allow "Install from Unknown Sources" if prompted. For Windows (.exe) tools, simply double-click the portable executable to run it.'
  },
  {
    q: 'How does UPI payment work for Pro editions?',
    a: 'Clicking "Buy" generates a live UPI QR code and unique Order ID. Pay using GPay, PhonePe, or Paytm and submit your 12-digit UTR reference number. Once verified, the Download button unlocks inside "My Orders".'
  },
  {
    q: 'What is the Digital Diary section for?',
    a: 'Every tool comes with release notes, bugfix logs, and the story behind why it was built — organized chronologically like a live developer journal.'
  },
  {
    q: 'Do I get future updates?',
    a: 'Yes! Any free or unlocked Pro software receives future bugfix builds right here in the catalog and Digital Diary.'
  }
];

export default function StorefrontPage({
  bootstrap,
  onDownloadFree,
  onBuySoftware,
  onInspectSoftware,
  onNavigateDiary,
  onLikeDiary
}) {
  const { settings, stats, software = [], diary = [] } = bootstrap || {};
  const [filter, setFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [openFaq, setOpenFaq] = useState(0);

  const filteredSoftware = useMemo(() => {
    const q = query.trim().toLowerCase();
    return software.filter((item) => {
      if (filter === 'FREE' && Number(item.priceInr) > 0) return false;
      if (filter === 'PRO' && Number(item.priceInr) <= 0) return false;
      if (filter === 'ANDROID' && item.platform.toLowerCase() !== 'android') return false;
      if (filter === 'WINDOWS' && item.platform.toLowerCase() !== 'windows') return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.tagline.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [software, filter, query]);

  const latestDiary = diary.slice(0, 3);
  const featuredApp = software.find((s) => s.featured) || software[0];

  return (
    <div>
      {/* Hostinger-style Hero */}
      <section className="hostinger-hero-bg border-b border-slate-200/70">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3.5 py-1.5 text-xs font-bold text-brand-600 shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{settings?.heroBadge || 'Built with ❤️ • 100% Tested Offline & Utility Software'}</span>
            </div>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.12] tracking-tight text-brand-950 sm:text-5xl">
              {settings?.heroTitle || 'Your Software Hub. One Digital Diary.'}
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              {settings?.heroSubtitle ||
                'Download tested Android APKs and Windows utilities directly, read the dev story behind every release, and unlock Pro editions instantly via UPI.'}
            </p>

            <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {[
                'Direct APK & EXE downloads — zero spam ads',
                'Instant UPI QR checkout for Pro editions',
                'Live Digital Diary with release notes & dev log',
                'Maintained and updated directly via Admin Portal'
              ].map((point) => (
                <div key={point} className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mint-500/15 text-mint-600">
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  </span>
                  <span>{point}</span>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-brand-500/25 transition hover:bg-brand-600"
              >
                <span>Browse Software ({stats?.totalApps || 0})</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <button
                onClick={onNavigateDiary}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-bold text-slate-800 transition hover:border-brand-300 hover:text-brand-600"
              >
                <BookOpen className="h-4 w-4" />
                <span>Open Digital Diary</span>
              </button>
            </div>
          </div>

          {/* Right Hero Featured Showcase Card */}
          <div className="lg:col-span-5">
            {featuredApp && (
              <div className="rounded-3xl border border-brand-200/80 bg-white p-6 shadow-xl shadow-brand-900/10">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-brand-600">
                    Featured Release
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-500">
                    v{featuredApp.version} • {featuredApp.platform}
                  </span>
                </div>

                <h3 className="mt-4 text-2xl font-extrabold text-slate-900">{featuredApp.name}</h3>
                <p className="mt-1 text-sm text-slate-600">{featuredApp.tagline}</p>

                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-brand-950">
                    {featuredApp.priceInr > 0 ? `₹${featuredApp.priceInr}` : 'FREE'}
                  </span>
                  {featuredApp.originalPriceInr > featuredApp.priceInr && (
                    <span className="text-sm font-semibold text-slate-400 line-through">
                      ₹{featuredApp.originalPriceInr}
                    </span>
                  )}
                  <span className="text-xs font-medium text-slate-500">
                    • {formatBytes(featuredApp.sizeBytes)}
                  </span>
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                  {(featuredApp.highlights || []).slice(0, 3).map((h) => (
                    <div key={h} className="flex items-start gap-2 text-xs font-medium text-slate-700">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint-500" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex gap-2.5">
                  <button
                    onClick={() =>
                      featuredApp.priceInr > 0
                        ? onBuySoftware(featuredApp)
                        : onDownloadFree(featuredApp)
                    }
                    className="flex-1 rounded-xl bg-brand-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-600"
                  >
                    {featuredApp.priceInr > 0
                      ? `Unlock Pro • ₹${featuredApp.priceInr}`
                      : 'Download Now'}
                  </button>
                  <button
                    onClick={() => onInspectSoftware(featuredApp)}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Details
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Trust & Stats Bar */}
      <section className="border-b border-slate-200/70 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-6 sm:grid-cols-4 sm:px-6 lg:px-8">
          {[
            { label: 'Published Tools', value: stats?.totalApps ?? 0, icon: Sparkles },
            { label: 'Total Downloads', value: `${(stats?.totalDownloads ?? 0).toLocaleString()}+`, icon: Download },
            { label: 'Free Utilities', value: stats?.freeApps ?? 0, icon: Zap },
            { label: 'Diary Entries', value: stats?.totalDiaryEntries ?? 0, icon: BookOpen }
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="flex items-center gap-3 rounded-2xl bg-[#F8F9FE] p-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-lg font-extrabold text-slate-900">{value}</div>
                <div className="text-xs font-medium text-slate-500">{label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Software Store Catalog */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-brand-600">
              Software Catalog
            </span>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-brand-950">
              Choose Your Utility &amp; Download Instantly
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Every build is offline-tested and ad-free — download free tools in one click or unlock Pro editions via UPI.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search BachatBox, PDF, Print..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
        </div>

        {/* Filter Chips */}
        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { id: 'ALL', label: `All (${software.length})` },
            { id: 'FREE', label: 'Free Tools' },
            { id: 'PRO', label: 'Pro / Paid' },
            { id: 'ANDROID', label: 'Android (.apk)' },
            { id: 'WINDOWS', label: 'Windows (.exe)' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                filter === tab.id
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Cards Grid */}
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredSoftware.map((item) => {
            const isPaid = Number(item.priceInr) > 0;
            const discountPct =
              isPaid && item.originalPriceInr > item.priceInr
                ? Math.round(((item.originalPriceInr - item.priceInr) * 100) / item.originalPriceInr)
                : 0;

            return (
              <div
                key={item.id}
                className={`card-hover relative flex flex-col rounded-2xl border bg-white p-6 ${
                  item.featured
                    ? 'border-brand-300 ring-1 ring-brand-200'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                      {item.platform === 'Windows' ? (
                        <Terminal className="h-5 w-5" />
                      ) : (
                        <Smartphone className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold text-slate-900">{item.name}</h3>
                      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                        <span>{item.platform}</span>
                        <span>•</span>
                        <span className="font-mono">v{item.version}</span>
                        <span>•</span>
                        <span>{formatBytes(item.sizeBytes)}</span>
                      </div>
                    </div>
                  </div>

                  {isPaid ? (
                    <span className="shrink-0 rounded-full bg-brand-100 px-2.5 py-1 text-[11px] font-extrabold text-brand-600">
                      {discountPct > 0 ? `SAVE ${discountPct}%` : 'PRO'}
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-mint-500/15 px-2.5 py-1 text-[11px] font-extrabold text-mint-600">
                      FREE
                    </span>
                  )}
                </div>

                <p className="mt-3 text-sm font-medium text-slate-600">{item.tagline}</p>

                {/* Price Block */}
                <div className="mt-4 flex items-baseline gap-2 border-b border-slate-100 pb-4">
                  <span className="text-3xl font-extrabold text-brand-950">
                    {isPaid ? `₹${item.priceInr}` : '₹0'}
                  </span>
                  {isPaid && item.originalPriceInr > item.priceInr && (
                    <span className="text-sm font-semibold text-slate-400 line-through">
                      ₹{item.originalPriceInr}
                    </span>
                  )}
                  <span className="text-xs font-semibold text-slate-500">
                    {isPaid ? 'one-time lifetime' : 'free forever'}
                  </span>
                </div>

                {/* Highlights */}
                <ul className="mt-4 flex-1 space-y-2">
                  {(item.highlights || []).slice(0, 4).map((h) => (
                    <li key={h} className="flex items-start gap-2 text-xs font-medium text-slate-700">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint-500" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex items-center justify-between text-xs text-slate-400">
                  <span>{item.category}</span>
                  <span>{(item.downloads || 0).toLocaleString()} downloads</span>
                </div>

                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => (isPaid ? onBuySoftware(item) : onDownloadFree(item))}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition ${
                      isPaid
                        ? 'bg-brand-500 hover:bg-brand-600'
                        : 'bg-slate-900 hover:bg-brand-600'
                    }`}
                  >
                    {isPaid ? <Lock className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                    <span>{isPaid ? `Buy ₹${item.priceInr}` : 'Download'}</span>
                  </button>
                  <button
                    onClick={() => onInspectSoftware(item)}
                    className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Details
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {filteredSoftware.length === 0 && (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No matching software found — try clearing your search or filter.
          </div>
        )}
      </section>

      {/* Deep Violet Digital Diary Preview Band */}
      <section className="hostinger-dark-band py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-brand-200">
                <BookOpen className="h-3.5 w-3.5" />
                Digital Software Diary
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight">
                Stories, Release Notes &amp; Changelogs Behind Every Build
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-300">
                More than a download catalog — this is a living digital diary documenting new releases, improvements, and dev notes.
              </p>
            </div>
            <button
              onClick={onNavigateDiary}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-brand-900 transition hover:bg-brand-50"
            >
              <span>Read Full Diary</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {latestDiary.map((entry) => {
              const linkedApp = software.find((s) => s.id === entry.softwareId);
              return (
                <div
                  key={entry.id}
                  className="flex flex-col rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-full bg-brand-500/40 px-2.5 py-1 font-bold text-brand-100">
                      {entry.mood} {entry.tag}
                    </span>
                    <span className="font-mono text-slate-300">{entry.dateLabel}</span>
                  </div>
                  <h3 className="mt-3 text-base font-bold leading-snug">{entry.title}</h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-slate-200">
                    {entry.content}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                    <button
                      onClick={() => onLikeDiary(entry.id)}
                      className="text-xs font-bold text-brand-200 hover:text-white"
                    >
                      ❤️ {entry.likes || 0} Helpful
                    </button>
                    {linkedApp && (
                      <button
                        onClick={() => onInspectSoftware(linkedApp)}
                        className="text-xs font-bold text-mint-500 hover:underline"
                      >
                        {linkedApp.name} →
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-600">
            <Shield className="h-4 w-4" />
            <span>Help &amp; FAQ</span>
          </div>
          <h2 className="mt-1 text-2xl font-extrabold text-brand-950 sm:text-3xl">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="mt-8 space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <button
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-slate-900"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-500 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 px-5 py-3.5 text-sm leading-relaxed text-slate-600">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
