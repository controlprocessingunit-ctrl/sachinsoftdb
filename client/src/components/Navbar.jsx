import React from 'react';
import { BookOpen, LayoutGrid, ReceiptText, ShieldCheck, Sparkles } from 'lucide-react';

export default function Navbar({ settings, activeView, onNavigate, onOpenOrders }) {
  const siteName = settings?.siteName || 'SachinSoft';

  const navItemClass = (key) =>
    `px-3.5 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-1.5 ${
      activeView === key
        ? 'bg-brand-50 text-brand-600'
        : 'text-slate-700 hover:text-brand-600 hover:bg-slate-50'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <button
          onClick={() => onNavigate('store')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 text-white shadow-sm shadow-brand-500/30">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-lg font-extrabold tracking-tight text-slate-900">
              {siteName}
            </div>
            <div className="hidden text-[11px] font-medium text-slate-500 sm:block">
              {settings?.siteTagline || 'Software Hub & Digital Diary'}
            </div>
          </div>
        </button>

        <nav className="hidden items-center gap-1 md:flex">
          <button onClick={() => onNavigate('store')} className={navItemClass('store')}>
            <LayoutGrid className="h-4 w-4" />
            Software Store
          </button>
          <button onClick={() => onNavigate('diary')} className={navItemClass('diary')}>
            <BookOpen className="h-4 w-4" />
            Digital Diary
          </button>
          <button
            onClick={onOpenOrders}
            className="flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-brand-600"
          >
            <ReceiptText className="h-4 w-4" />
            My Orders
          </button>
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenOrders}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 md:hidden"
          >
            Orders
          </button>
          <button
            onClick={() => onNavigate('diary')}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 md:hidden"
          >
            Diary
          </button>
          <button
            onClick={() => onNavigate(activeView === 'admin' ? 'store' : 'admin')}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition ${
              activeView === 'admin'
                ? 'bg-slate-900 text-white'
                : 'border border-brand-200 bg-brand-50 text-brand-600 hover:bg-brand-100'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{activeView === 'admin' ? 'Back to Store' : 'Admin Portal'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
