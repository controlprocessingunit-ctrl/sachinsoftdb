import React, { useMemo, useState } from 'react';
import { BookOpen, Heart, Pin, Search, Sparkles } from 'lucide-react';

export default function DiarySection({
  diary = [],
  software = [],
  onLikeDiary,
  onInspectSoftware,
  onBackToStore
}) {
  const [tagFilter, setTagFilter] = useState('ALL');
  const [query, setQuery] = useState('');

  const tags = useMemo(() => {
    const set = new Set(['ALL']);
    diary.forEach((d) => set.add(d.tag || 'Release'));
    return Array.from(set);
  }, [diary]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return diary.filter((entry) => {
      if (tagFilter !== 'ALL' && entry.tag !== tagFilter) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.content.toLowerCase().includes(q)
      );
    });
  }, [diary, tagFilter, query]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-brand-200 bg-gradient-to-br from-white to-brand-50 p-6 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-600">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Digital Software Diary</span>
          </div>
          <h1 className="mt-2.5 text-3xl font-extrabold text-brand-950">
            Release Notes, Dev Stories &amp; Daily Logs
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Har software update ki timeline, problem-solving story aur direct download links.
          </p>
        </div>
        <button
          onClick={onBackToStore}
          className="shrink-0 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-600"
        >
          ← Back to Store
        </button>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <button
              key={t}
              onClick={() => setTagFilter(t)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                tagFilter === t
                  ? 'bg-brand-500 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-300'
              }`}
            >
              {t === 'ALL' ? `All Notes (${diary.length})` : t}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search diary entries..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500"
          />
        </div>
      </div>

      {/* Timeline */}
      <div className="mt-8 space-y-5 border-l-2 border-brand-200 pl-5 sm:pl-7">
        {filtered.map((entry) => {
          const linked = software.find((s) => s.id === entry.softwareId);
          return (
            <article
              key={entry.id}
              className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <span className="absolute -left-[31px] top-6 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-brand-500 sm:-left-[39px]" />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-600">
                    {entry.mood} {entry.tag}
                  </span>
                  {entry.pinned && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                      <Pin className="h-3 w-3" /> Pinned
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs font-semibold text-slate-400">
                  {entry.dateLabel}
                </span>
              </div>

              <h2 className="mt-3 text-xl font-extrabold text-slate-900">{entry.title}</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {entry.content}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button
                  onClick={() => onLikeDiary(entry.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-100"
                >
                  <Heart className="h-3.5 w-3.5" />
                  <span>Helpful ({entry.likes || 0})</span>
                </button>

                {linked && (
                  <button
                    onClick={() => onInspectSoftware(linked)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3.5 py-1.5 text-xs font-bold text-brand-600 hover:bg-brand-100"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Open {linked.name} (v{linked.version}) →</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}

        {filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Is filter mein koi diary entry nahi mili.
          </div>
        )}
      </div>
    </div>
  );
}
