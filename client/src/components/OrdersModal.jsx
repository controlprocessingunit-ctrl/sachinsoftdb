import React, { useEffect, useState } from 'react';
import { Download, Search, X } from 'lucide-react';
import { api } from '../api.js';
import { getRecentOrderIds } from './CheckoutModal.jsx';

export default function OrdersModal({ onClose }) {
  const [query, setQuery] = useState('');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  async function runLookup(searchTerm) {
    if (!searchTerm.trim()) return;
    setLoading(true);
    try {
      const res = await api.lookupOrders(searchTerm.trim());
      setOrders(res.orders || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const recent = getRecentOrderIds();
    if (recent.length > 0) {
      setQuery(recent[0]);
      runLookup(recent[0]);
    }
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">My Orders &amp; Downloads</h2>
            <p className="text-xs text-slate-500">
              Enter your Order ID, Email, or UTR to check status and unlock your download
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runLookup(query);
          }}
          className="mt-4 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ORD-XXXXXX or email@example.com"
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-600"
          >
            {loading ? '...' : 'Check'}
          </button>
        </form>

        <div className="mt-5 space-y-3">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-slate-200 bg-[#FAFBFF] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-extrabold text-slate-900">
                    {order.softwareName}
                  </div>
                  <div className="font-mono text-xs text-slate-500">
                    {order.id} • ₹{order.amountInr} • UTR: {order.utr || '—'}
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                    order.status === 'APPROVED'
                      ? 'bg-mint-500/15 text-mint-600'
                      : order.status === 'REJECTED'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {order.status}
                </span>
              </div>

              {order.status === 'APPROVED' && order.downloadToken && (
                <a
                  href={`/api/public/download/${order.softwareId}?token=${encodeURIComponent(
                    order.downloadToken
                  )}`}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-2.5 text-xs font-bold text-white hover:bg-brand-600"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Now</span>
                </a>
              )}
            </div>
          ))}

          {orders.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
              No matching orders found yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
