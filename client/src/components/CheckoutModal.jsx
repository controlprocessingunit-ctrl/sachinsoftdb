import React, { useState } from 'react';
import { CheckCircle2, Copy, Download, ExternalLink, Loader2, QrCode, ShieldCheck, X } from 'lucide-react';
import { api } from '../api.js';

const MY_ORDERS_KEY = 'softdiary_my_orders';

export function saveRecentOrderId(orderId) {
  try {
    const existing = JSON.parse(localStorage.getItem(MY_ORDERS_KEY) || '[]');
    const next = [orderId, ...existing.filter((id) => id !== orderId)].slice(0, 15);
    localStorage.setItem(MY_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function getRecentOrderIds() {
  try {
    return JSON.parse(localStorage.getItem(MY_ORDERS_KEY) || '[]');
  } catch {
    return [];
  }
}

export default function CheckoutModal({ software, settings, onClose, onOpenOrders }) {
  const [step, setStep] = useState('DETAILS'); // DETAILS | PAY | DONE
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [utr, setUtr] = useState('');
  const [orderState, setOrderState] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState(null);
  const [upiLink, setUpiLink] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  if (!software) return null;

  async function handleCreateOrder(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.createOrder({
        softwareId: software.id,
        buyerName,
        buyerEmail,
        buyerPhone,
        couponCode: couponCode.trim() || undefined
      });
      setOrderState(res.order);
      setQrDataUrl(res.qrDataUrl);
      setUpiLink(res.upiLink);
      saveRecentOrderId(res.order.id);
      if (res.order.status === 'APPROVED') {
        setStep('DONE');
      } else {
        setStep('PAY');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitUtr(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.submitUtr(orderState.id, utr);
      setOrderState(res.order);
      setStep('DONE');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleCopyUpi() {
    navigator.clipboard?.writeText(settings?.upiId || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-brand-600">
              Secure UPI Checkout
            </span>
            <h2 className="mt-0.5 text-xl font-extrabold text-slate-900">{software.name}</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {step === 'DETAILS' && (
          <form onSubmit={handleCreateOrder} className="mt-5 space-y-3.5">
            <div className="flex items-center justify-between rounded-2xl bg-brand-50 p-4">
              <div>
                <div className="text-xs font-semibold text-slate-600">
                  {software.platform} • v{software.version}
                </div>
                <div className="text-sm font-bold text-slate-900">Lifetime Pro Build</div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-extrabold text-brand-950">₹{software.priceInr}</div>
                {software.originalPriceInr > software.priceInr && (
                  <div className="text-xs text-slate-400 line-through">
                    ₹{software.originalPriceInr}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">Your Name *</label>
              <input
                required
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="e.g. Rahul Verma"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">
                Email Address * (Order lookup ke liye)
              </label>
              <input
                required
                type="email"
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                placeholder="rahul@example.com"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-700">WhatsApp / Phone</label>
                <input
                  type="tel"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="Optional"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Coupon Code</label>
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="e.g. WELCOME50"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm uppercase outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-3 text-sm font-bold text-white shadow-md hover:bg-brand-600 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <QrCode className="h-4 w-4" />}
              <span>Generate UPI Payment QR</span>
            </button>
          </form>
        )}

        {step === 'PAY' && orderState && (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-brand-200 bg-brand-50/70 p-4 text-center">
              <div className="text-xs font-bold text-slate-500">
                Order ID: <span className="font-mono text-slate-900">{orderState.id}</span>
              </div>
              <div className="mt-1 text-2xl font-extrabold text-brand-950">
                Pay ₹{orderState.amountInr}
              </div>
              {orderState.discountInr > 0 && (
                <div className="text-xs font-bold text-mint-600">
                  Coupon {orderState.couponCode} applied (Saved ₹{orderState.discountInr})!
                </div>
              )}

              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="UPI QR Code"
                  className="mx-auto mt-3 h-48 w-48 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"
                />
              )}

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{copied ? 'Copied!' : settings?.upiId}</span>
                </button>
                {upiLink && (
                  <a
                    href={upiLink}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-600"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Open UPI App</span>
                  </a>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmitUtr} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700">
                  Payment karne ke baad 12-digit UTR / Ref ID daalein *
                </label>
                <input
                  required
                  type="text"
                  value={utr}
                  onChange={(e) => setUtr(e.target.value)}
                  placeholder="e.g. 435819204512"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-brand-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-brand-600 disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                <span>Verify &amp; Submit Payment</span>
              </button>
            </form>
          </div>
        )}

        {step === 'DONE' && orderState && (
          <div className="mt-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint-500/15 text-mint-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            {orderState.status === 'APPROVED' ? (
              <>
                <h3 className="mt-3 text-xl font-extrabold text-slate-900">
                  Download Unlocked!
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Order <span className="font-mono font-bold">{orderState.id}</span> approved hai. Neeche se turant download karein.
                </p>
                <a
                  href={`/api/public/download/${orderState.softwareId}?token=${encodeURIComponent(
                    orderState.downloadToken
                  )}`}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-3 text-sm font-bold text-white shadow-md hover:bg-brand-600"
                >
                  <Download className="h-4 w-4" />
                  <span>Download {software.name}</span>
                </a>
              </>
            ) : (
              <>
                <h3 className="mt-3 text-xl font-extrabold text-slate-900">
                  Payment Submitted for Verification
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Order <span className="font-mono font-bold">{orderState.id}</span> (UTR:{' '}
                  <span className="font-mono">{orderState.utr}</span>) Admin review mein hai. Approve hote hi aap{' '}
                  <strong>My Orders</strong> se download kar sakte hain.
                </p>
                <button
                  onClick={() => {
                    onClose();
                    onOpenOrders();
                  }}
                  className="mt-5 w-full rounded-xl bg-brand-500 py-3 text-sm font-bold text-white hover:bg-brand-600"
                >
                  Check Status in My Orders
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
