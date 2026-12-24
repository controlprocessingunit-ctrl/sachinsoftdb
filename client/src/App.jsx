import React, { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import Navbar from './components/Navbar.jsx';
import StorefrontPage from './components/StorefrontPage.jsx';
import DiarySection from './components/DiarySection.jsx';
import AdminPortal from './components/AdminPortal.jsx';
import SoftwareDetailModal from './components/SoftwareDetailModal.jsx';
import CheckoutModal from './components/CheckoutModal.jsx';
import OrdersModal from './components/OrdersModal.jsx';

export default function App() {
  const [bootstrap, setBootstrap] = useState(null);
  const [activeView, setActiveView] = useState('store'); // store | diary | admin
  const [inspectItem, setInspectItem] = useState(null);
  const [checkoutItem, setCheckoutItem] = useState(null);
  const [ordersOpen, setOrdersOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const data = await api.getBootstrap();
      setBootstrap(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleDownloadFree(item) {
    window.location.href = `/api/public/download/${encodeURIComponent(item.id)}`;
    setTimeout(() => loadData(), 1000);
  }

  async function handleLikeDiary(entryId) {
    try {
      const res = await api.likeDiary(entryId);
      setBootstrap((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          diary: prev.diary.map((d) => (d.id === entryId ? { ...d, likes: res.likes } : d))
        };
      });
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        settings={bootstrap?.settings}
        activeView={activeView}
        onNavigate={setActiveView}
        onOpenOrders={() => setOrdersOpen(true)}
      />

      <main className="flex-1">
        {!bootstrap ? (
          <div className="py-24 text-center text-sm font-semibold text-slate-500">
            Loading {bootstrap?.settings?.siteName || 'SachinSoft'}...
          </div>
        ) : activeView === 'store' ? (
          <StorefrontPage
            bootstrap={bootstrap}
            onDownloadFree={handleDownloadFree}
            onBuySoftware={setCheckoutItem}
            onInspectSoftware={setInspectItem}
            onNavigateDiary={() => {
              setActiveView('diary');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onLikeDiary={handleLikeDiary}
          />
        ) : activeView === 'diary' ? (
          <DiarySection
            diary={bootstrap.diary}
            software={bootstrap.software}
            onLikeDiary={handleLikeDiary}
            onInspectSoftware={setInspectItem}
            onBackToStore={() => setActiveView('store')}
          />
        ) : (
          <AdminPortal onDataChanged={loadData} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <div>
            <span className="font-extrabold text-slate-900">
              {bootstrap?.settings?.siteName || 'SachinSoft'}
            </span>{' '}
            • Maintained by {bootstrap?.settings?.ownerName || 'Sachin Kumar'}
          </div>
          <div className="flex items-center gap-4">
            <span>UPI: {bootstrap?.settings?.upiId}</span>
            <span>{bootstrap?.settings?.supportEmail}</span>
          </div>
        </div>
      </footer>

      <SoftwareDetailModal
        software={inspectItem}
        diary={bootstrap?.diary}
        onClose={() => setInspectItem(null)}
        onDownloadFree={handleDownloadFree}
        onBuySoftware={setCheckoutItem}
      />

      <CheckoutModal
        software={checkoutItem}
        settings={bootstrap?.settings}
        onClose={() => setCheckoutItem(null)}
        onOpenOrders={() => setOrdersOpen(true)}
      />

      {ordersOpen && <OrdersModal onClose={() => setOrdersOpen(false)} />}
    </div>
  );
}
