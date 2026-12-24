import React from 'react';
import { BookOpen, Check, Download, Lock, Smartphone, Terminal, X } from 'lucide-react';
import { formatBytes } from '../api.js';

export default function SoftwareDetailModal({
  software,
  diary = [],
  onClose,
  onDownloadFree,
  onBuySoftware
}) {
  if (!software) return null;
  const isPaid = Number(software.priceInr) > 0;
  const relatedDiary = diary.filter((d) => d.softwareId === software.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-600">
              {software.platform === 'Windows' ? (
                <Terminal className="h-6 w-6" />
              ) : (
                <Smartphone className="h-6 w-6" />
              )}
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">{software.name}</h2>
              <p className="text-xs font-medium text-slate-500">
                {software.platform} • v{software.version} • {formatBytes(software.sizeBytes)} •{' '}
                {software.fileName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-700">{software.description}</p>

        <div className="mt-5 rounded-2xl bg-[#F6F7FC] p-4">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Key Highlights
          </div>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {(software.highlights || []).map((h) => (
              <div key={h} className="flex items-start gap-2 text-xs font-semibold text-slate-700">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint-500" />
                <span>{h}</span>
              </div>
            ))}
          </div>
        </div>

        {relatedDiary.length > 0 && (
          <div className="mt-5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-600">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Linked Digital Diary Notes</span>
            </div>
            <div className="mt-2 space-y-2">
              {relatedDiary.map((d) => (
                <div key={d.id} className="rounded-xl border border-slate-200 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">
                      {d.mood} {d.title}
                    </span>
                    <span className="font-mono text-slate-400">{d.dateLabel}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{d.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <div>
            <div className="text-xs font-semibold text-slate-500">License &amp; Access</div>
            <div className="text-2xl font-extrabold text-brand-950">
              {isPaid ? `₹${software.priceInr}` : 'FREE'}
            </div>
          </div>

          <button
            onClick={() => {
              onClose();
              if (isPaid) onBuySoftware(software);
              else onDownloadFree(software);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-brand-600"
          >
            {isPaid ? <Lock className="h-4 w-4" /> : <Download className="h-4 w-4" />}
            <span>{isPaid ? `Buy via UPI (₹${software.priceInr})` : 'Download Now'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
