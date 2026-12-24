import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  Edit3,
  KeyRound,
  LayoutDashboard,
  LogOut,
  PackagePlus,
  ReceiptText,
  Settings,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { api, formatBytes, getStoredAdminToken, setStoredAdminToken } from '../api.js';

export default function AdminPortal({ onDataChanged }) {
  const [token, setToken] = useState(getStoredAdminToken());
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [overview, setOverview] = useState(null);
  const [activeTab, setActiveTab] = useState('OVERVIEW');
  const [statusMsg, setStatusMsg] = useState('');

  // Software editor state
  const [editingSoftware, setEditingSoftware] = useState(null);
  const [swForm, setSwForm] = useState({
    name: '',
    tagline: '',
    description: '',
    platform: 'Android',
    category: 'Utilities',
    version: '1.0.0',
    priceInr: '0',
    originalPriceInr: '0',
    featured: false,
    highlights: ''
  });
  const [swFile, setSwFile] = useState(null);

  // Diary editor state
  const [editingDiary, setEditingDiary] = useState(null);
  const [diaryForm, setDiaryForm] = useState({
    title: '',
    tag: 'Release',
    mood: '✨',
    softwareId: '',
    dateLabel: new Date().toISOString().slice(0, 10),
    pinned: false,
    content: ''
  });

  // Settings & coupons state
  const [settingsForm, setSettingsForm] = useState({});
  const [newPassword, setNewPassword] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState('25');

  function flash(msg) {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3200);
  }

  async function loadOverview() {
    try {
      const data = await api.adminOverview();
      setOverview(data);
      setSettingsForm(data.settings || {});
    } catch {
      setStoredAdminToken('');
      setToken('');
    }
  }

  useEffect(() => {
    if (token) {
      loadOverview();
    }
  }, [token]);

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await api.adminLogin(password);
      setStoredAdminToken(res.token);
      setToken(res.token);
      setPassword('');
    } catch (err) {
      setLoginError(err.message);
    }
  }

  function handleLogout() {
    setStoredAdminToken('');
    setToken('');
    setOverview(null);
  }

  function startEditSoftware(item) {
    setEditingSoftware(item);
    setSwForm({
      name: item.name || '',
      tagline: item.tagline || '',
      description: item.description || '',
      platform: item.platform || 'Android',
      category: item.category || 'Utilities',
      version: item.version || '1.0.0',
      priceInr: String(item.priceInr ?? 0),
      originalPriceInr: String(item.originalPriceInr ?? 0),
      featured: Boolean(item.featured),
      highlights: (item.highlights || []).join('\n')
    });
    setSwFile(null);
  }

  function resetSoftwareForm() {
    setEditingSoftware(null);
    setSwForm({
      name: '',
      tagline: '',
      description: '',
      platform: 'Android',
      category: 'Utilities',
      version: '1.0.0',
      priceInr: '0',
      originalPriceInr: '0',
      featured: false,
      highlights: ''
    });
    setSwFile(null);
  }

  async function handleSaveSoftware(e) {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(swForm).forEach(([k, v]) => fd.append(k, String(v)));
    if (swFile) fd.append('binary', swFile);

    if (editingSoftware) {
      await api.adminUpdateSoftware(editingSoftware.id, fd);
      flash('Software updated!');
    } else {
      await api.adminCreateSoftware(fd);
      flash('New software published!');
    }
    resetSoftwareForm();
    await loadOverview();
    onDataChanged?.();
  }

  async function handleDeleteSoftware(item) {
    if (!window.confirm(`Delete ${item.name}?`)) return;
    await api.adminDeleteSoftware(item.id);
    flash(`Deleted ${item.name}`);
    await loadOverview();
    onDataChanged?.();
  }

  function startEditDiary(entry) {
    setEditingDiary(entry);
    setDiaryForm({
      title: entry.title || '',
      tag: entry.tag || 'Release',
      mood: entry.mood || '✨',
      softwareId: entry.softwareId || '',
      dateLabel: entry.dateLabel || new Date().toISOString().slice(0, 10),
      pinned: Boolean(entry.pinned),
      content: entry.content || ''
    });
  }

  function resetDiaryForm() {
    setEditingDiary(null);
    setDiaryForm({
      title: '',
      tag: 'Release',
      mood: '✨',
      softwareId: '',
      dateLabel: new Date().toISOString().slice(0, 10),
      pinned: false,
      content: ''
    });
  }

  async function handleSaveDiary(e) {
    e.preventDefault();
    if (editingDiary) {
      await api.adminUpdateDiary(editingDiary.id, diaryForm);
      flash('Diary entry updated!');
    } else {
      await api.adminCreateDiary(diaryForm);
      flash('Diary entry published!');
    }
    resetDiaryForm();
    await loadOverview();
    onDataChanged?.();
  }

  async function handleDeleteDiary(entry) {
    if (!window.confirm('Delete this diary note?')) return;
    await api.adminDeleteDiary(entry.id);
    flash('Diary entry deleted');
    await loadOverview();
    onDataChanged?.();
  }

  async function handleApproveOrder(orderId) {
    await api.adminApproveOrder(orderId);
    flash(`Order ${orderId} approved! Download unlocked.`);
    await loadOverview();
  }

  async function handleRejectOrder(orderId) {
    await api.adminRejectOrder(orderId);
    flash(`Order ${orderId} rejected.`);
    await loadOverview();
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    await api.adminSaveSettings({
      ...settingsForm,
      ...(newPassword.trim().length >= 6 ? { newAdminPassword: newPassword.trim() } : {})
    });
    setNewPassword('');
    flash('Settings saved!');
    await loadOverview();
    onDataChanged?.();
  }

  async function handleAddCoupon(e) {
    e.preventDefault();
    await api.adminSaveCoupon({ code: couponCode, discountPercent: Number(couponDiscount) });
    setCouponCode('');
    flash('Coupon saved!');
    await loadOverview();
  }

  if (!token) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-brand-900/5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-600">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-center text-2xl font-extrabold text-slate-900">
            Admin Portal Login
          </h1>
          <p className="mt-1 text-center text-xs text-slate-500">
            Software upload, Digital Diary, aur UPI orders manage karne ke liye sign in karein.
          </p>

          {loginError && (
            <div className="mt-4 rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700">Admin Password</label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-brand-500 py-3 text-sm font-bold text-white hover:bg-brand-600"
            >
              Sign In to Admin Portal
            </button>
          </form>

          <div className="mt-4 rounded-xl bg-brand-50 p-3 text-[11px] text-brand-700">
            First-time default password: <span className="font-mono font-bold">sachin@admin123</span> (Settings se badal sakte hain)
          </div>
        </div>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="py-20 text-center text-sm font-semibold text-slate-500">
        Loading Admin Portal...
      </div>
    );
  }

  const tabs = [
    { id: 'OVERVIEW', label: 'Overview', icon: LayoutDashboard },
    { id: 'SOFTWARE', label: `Software (${overview.software.length})`, icon: PackagePlus },
    { id: 'DIARY', label: `Digital Diary (${overview.diary.length})`, icon: BookOpen },
    { id: 'ORDERS', label: `Orders (${overview.stats.pendingOrdersCount} pending)`, icon: ReceiptText },
    { id: 'SETTINGS', label: 'Settings & UPI', icon: Settings }
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-950">Admin Control Center</h1>
          <p className="text-xs text-slate-500">
            Manage software builds, digital diary logs, UPI payments &amp; site appearance
          </p>
        </div>

        <div className="flex items-center gap-3">
          {statusMsg && (
            <span className="rounded-xl bg-mint-500/15 px-3.5 py-2 text-xs font-bold text-mint-600">
              {statusMsg}
            </span>
          )}
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === id
                ? 'bg-brand-500 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'OVERVIEW' && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Revenue', val: `₹${overview.stats.totalRevenueInr}` },
              { label: 'Pending UPI Orders', val: overview.stats.pendingOrdersCount },
              { label: 'Total Downloads', val: overview.stats.totalDownloads },
              { label: 'Published Apps / Diary', val: `${overview.stats.totalApps} / ${overview.stats.totalDiaryEntries}` }
            ].map((k) => (
              <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="text-xs font-semibold text-slate-500">{k.label}</div>
                <div className="mt-1 text-2xl font-extrabold text-brand-950">{k.val}</div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-extrabold text-slate-900">Recent Orders Needing Action</h2>
            <div className="mt-3 space-y-2.5">
              {overview.orders.filter((o) => o.status === 'PENDING_VERIFICATION').map((o) => (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 p-3.5"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {o.softwareName} — ₹{o.amountInr}
                    </div>
                    <div className="font-mono text-xs text-slate-600">
                      {o.id} • {o.buyerName} ({o.buyerEmail}) • UTR: {o.utr}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleApproveOrder(o.id)}
                      className="rounded-lg bg-mint-500 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleRejectOrder(o.id)}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
              {overview.orders.filter((o) => o.status === 'PENDING_VERIFICATION').length === 0 && (
                <div className="text-xs text-slate-500">Koi pending UPI verification nahi hai.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SOFTWARE TAB */}
      {activeTab === 'SOFTWARE' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveSoftware}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                {editingSoftware ? `Edit: ${editingSoftware.name}` : 'Upload New Software'}
              </h2>
              {editingSoftware && (
                <button
                  type="button"
                  onClick={resetSoftwareForm}
                  className="text-xs font-bold text-slate-500 hover:text-slate-900"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <input
              required
              type="text"
              placeholder="Software Name"
              value={swForm.name}
              onChange={(e) => setSwForm({ ...swForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Short Tagline"
              value={swForm.tagline}
              onChange={(e) => setSwForm({ ...swForm, tagline: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              placeholder="Full Description"
              value={swForm.description}
              onChange={(e) => setSwForm({ ...swForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />

            <div className="grid grid-cols-3 gap-2">
              <select
                value={swForm.platform}
                onChange={(e) => setSwForm({ ...swForm, platform: e.target.value })}
                className="rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
              >
                <option value="Android">Android</option>
                <option value="Windows">Windows</option>
                <option value="Cross-Platform">Cross-Platform</option>
              </select>
              <input
                type="text"
                placeholder="Category"
                value={swForm.category}
                onChange={(e) => setSwForm({ ...swForm, category: e.target.value })}
                className="rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Version"
                value={swForm.version}
                onChange={(e) => setSwForm({ ...swForm, version: e.target.value })}
                className="rounded-xl border border-slate-200 px-2.5 py-2 font-mono text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-500">Price ₹ (0 = Free)</label>
                <input
                  type="number"
                  min="0"
                  value={swForm.priceInr}
                  onChange={(e) => setSwForm({ ...swForm, priceInr: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500">MRP ₹ (Strike-through)</label>
                <input
                  type="number"
                  min="0"
                  value={swForm.originalPriceInr}
                  onChange={(e) => setSwForm({ ...swForm, originalPriceInr: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <textarea
              rows={3}
              placeholder="Feature bullet points (ek line mein ek point)"
              value={swForm.highlights}
              onChange={(e) => setSwForm({ ...swForm, highlights: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={swForm.featured}
                onChange={(e) => setSwForm({ ...swForm, featured: e.target.checked })}
              />
              <span>Featured Spotlight App</span>
            </label>

            <div className="rounded-xl border border-dashed border-brand-300 bg-brand-50/50 p-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-brand-700">
                <Upload className="h-4 w-4" />
                <span>
                  {swFile
                    ? `Selected: ${swFile.name}`
                    : editingSoftware
                      ? `Replace Binary (${editingSoftware.fileName})`
                      : 'Upload APK / EXE / ZIP File *'}
                </span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => setSwFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-brand-500 py-2.5 text-sm font-bold text-white hover:bg-brand-600"
            >
              {editingSoftware ? 'Save Changes' : 'Publish Software'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {overview.software.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-slate-900">{item.name}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold">
                      v{item.version}
                    </span>
                    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-600">
                      {item.priceInr > 0 ? `₹${item.priceInr}` : 'FREE'}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {item.fileName} • {formatBytes(item.sizeBytes)} • {item.downloads || 0} downloads
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => startEditSoftware(item)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteSoftware(item)}
                    className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DIARY TAB */}
      {activeTab === 'DIARY' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveDiary}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                {editingDiary ? 'Edit Diary Entry' : 'Write Digital Diary Note'}
              </h2>
              {editingDiary && (
                <button
                  type="button"
                  onClick={resetDiaryForm}
                  className="text-xs font-bold text-slate-500"
                >
                  Cancel
                </button>
              )}
            </div>

            <input
              required
              type="text"
              placeholder="Diary Entry Title"
              value={diaryForm.title}
              onChange={(e) => setDiaryForm({ ...diaryForm, title: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />

            <div className="grid grid-cols-3 gap-2">
              <select
                value={diaryForm.tag}
                onChange={(e) => setDiaryForm({ ...diaryForm, tag: e.target.value })}
                className="rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
              >
                <option value="Release">Release</option>
                <option value="Dev Note">Dev Note</option>
                <option value="Story">Story</option>
                <option value="Bugfix">Bugfix</option>
              </select>
              <input
                type="text"
                placeholder="Emoji"
                value={diaryForm.mood}
                onChange={(e) => setDiaryForm({ ...diaryForm, mood: e.target.value })}
                className="rounded-xl border border-slate-200 px-2.5 py-2 text-center text-sm"
              />
              <input
                type="date"
                value={diaryForm.dateLabel}
                onChange={(e) => setDiaryForm({ ...diaryForm, dateLabel: e.target.value })}
                className="rounded-xl border border-slate-200 px-2 py-2 text-xs"
              />
            </div>

            <select
              value={diaryForm.softwareId}
              onChange={(e) => setDiaryForm({ ...diaryForm, softwareId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Link to Software (optional)</option>
              {overview.software.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (v{s.version})
                </option>
              ))}
            </select>

            <textarea
              required
              rows={5}
              placeholder="Write your diary entry / changelog / story..."
              value={diaryForm.content}
              onChange={(e) => setDiaryForm({ ...diaryForm, content: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={diaryForm.pinned}
                onChange={(e) => setDiaryForm({ ...diaryForm, pinned: e.target.checked })}
              />
              <span>Pin to top of Diary</span>
            </label>

            <button
              type="submit"
              className="w-full rounded-xl bg-brand-500 py-2.5 text-sm font-bold text-white hover:bg-brand-600"
            >
              {editingDiary ? 'Update Diary Entry' : 'Publish Diary Entry'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {overview.diary.map((entry) => (
              <div
                key={entry.id}
                className="rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-brand-600">
                      {entry.mood} {entry.tag} • {entry.dateLabel}
                    </div>
                    <h3 className="mt-1 text-sm font-extrabold text-slate-900">{entry.title}</h3>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => startEditDiary(entry)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteDiary(entry)}
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">{entry.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {activeTab === 'ORDERS' && (
        <div className="mt-6 space-y-3">
          {overview.orders.map((o) => (
            <div
              key={o.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-900">{o.id}</span>
                  <span className="text-sm font-extrabold text-slate-900">{o.softwareName}</span>
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">
                    ₹{o.amountInr}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {o.buyerName} • {o.buyerEmail} • UTR:{' '}
                  <span className="font-mono font-bold text-slate-800">{o.utr || '—'}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
                    o.status === 'APPROVED'
                      ? 'bg-mint-500/15 text-mint-600'
                      : o.status === 'REJECTED'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {o.status}
                </span>
                {o.status !== 'APPROVED' && (
                  <button
                    onClick={() => handleApproveOrder(o.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-mint-500 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    <Check className="h-3.5 w-3.5" /> Approve
                  </button>
                )}
                {o.status !== 'REJECTED' && (
                  <button
                    onClick={() => handleRejectOrder(o.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    <X className="h-3.5 w-3.5" /> Reject
                  </button>
                )}
              </div>
            </div>
          ))}
          {overview.orders.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              Abhi tak koi paid order nahi aaya hai.
            </div>
          )}
        </div>
      )}

      {/* SETTINGS & COUPONS TAB */}
      {activeTab === 'SETTINGS' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveSettings}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7"
          >
            <h2 className="text-base font-extrabold text-slate-900">
              Site &amp; UPI Payment Settings
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-700">Site Name</label>
                <input
                  type="text"
                  value={settingsForm.siteName || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, siteName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Owner Name</label>
                <input
                  type="text"
                  value={settingsForm.ownerName || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, ownerName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">Hero Headline</label>
              <input
                type="text"
                value={settingsForm.heroTitle || ''}
                onChange={(e) => setSettingsForm({ ...settingsForm, heroTitle: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">Hero Subtitle</label>
              <textarea
                rows={2}
                value={settingsForm.heroSubtitle || ''}
                onChange={(e) => setSettingsForm({ ...settingsForm, heroSubtitle: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-700">Your UPI ID *</label>
                <input
                  type="text"
                  value={settingsForm.upiId || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, upiId: e.target.value })}
                  placeholder="yourname@okicici"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">UPI Payee Name</label>
                <input
                  type="text"
                  value={settingsForm.upiPayeeName || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, upiPayeeName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-700">Support Email</label>
                <input
                  type="email"
                  value={settingsForm.supportEmail || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Razorpay Key ID (Optional)</label>
                <input
                  type="text"
                  value={settingsForm.razorpayKeyId || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, razorpayKeyId: e.target.value })}
                  placeholder="rzp_live_..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 rounded-xl bg-brand-50 p-3 text-xs font-bold text-brand-800">
              <input
                type="checkbox"
                checked={Boolean(settingsForm.autoApproveOrders)}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, autoApproveOrders: e.target.checked })
                }
              />
              <span>Auto-approve orders as soon as buyer submits UTR (otherwise manual Admin review)</span>
            </label>

            <div>
              <label className="text-xs font-bold text-slate-700">
                Change Admin Password (leave blank to keep current)
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              className="rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-600"
            >
              Save Settings
            </button>
          </form>

          {/* Coupons */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <h2 className="text-base font-extrabold text-slate-900">Discount Coupons</h2>
            <form onSubmit={handleAddCoupon} className="flex gap-2">
              <input
                required
                type="text"
                placeholder="CODE (e.g. SAVE50)"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs uppercase"
              />
              <input
                required
                type="number"
                min="1"
                max="100"
                value={couponDiscount}
                onChange={(e) => setCouponDiscount(e.target.value)}
                className="w-20 rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
              >
                Add
              </button>
            </form>

            <div className="space-y-2">
              {overview.coupons.map((c) => (
                <div
                  key={c.code}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5"
                >
                  <div>
                    <span className="font-mono text-xs font-extrabold text-brand-700">{c.code}</span>
                    <span className="ml-2 text-xs text-slate-600">{c.discountPercent}% OFF</span>
                  </div>
                  <button
                    onClick={async () => {
                      await api.adminDeleteCoupon(c.code);
                      await loadOverview();
                    }}
                    className="text-xs font-bold text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
