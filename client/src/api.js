const ADMIN_TOKEN_KEY = 'softdiary_admin_token';

export function getStoredAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
}

export function setStoredAdminToken(token) {
  if (token) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  }
}

async function request(url, options = {}) {
  const res = await fetch(url, options);
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data;
}

function adminHeaders(extra = {}) {
  const token = getStoredAdminToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra
  };
}

export const api = {
  getBootstrap: () => request('/api/public/bootstrap'),
  likeDiary: (id) => request(`/api/public/diary/${id}/like`, { method: 'POST' }),
  createOrder: (payload) =>
    request('/api/public/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }),
  submitUtr: (orderId, utr) =>
    request(`/api/public/orders/${orderId}/submit-utr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ utr })
    }),
  lookupOrders: (q) => request(`/api/public/orders/lookup?q=${encodeURIComponent(q)}`),

  adminLogin: (password) =>
    request('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    }),
  adminOverview: () =>
    request('/api/admin/overview', {
      headers: adminHeaders()
    }),
  adminCreateSoftware: (formData) =>
    request('/api/admin/software', {
      method: 'POST',
      headers: adminHeaders(),
      body: formData
    }),
  adminUpdateSoftware: (id, formData) =>
    request(`/api/admin/software/${id}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: formData
    }),
  adminDeleteSoftware: (id) =>
    request(`/api/admin/software/${id}`, {
      method: 'DELETE',
      headers: adminHeaders()
    }),
  adminCreateDiary: (payload) =>
    request('/api/admin/diary', {
      method: 'POST',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    }),
  adminUpdateDiary: (id, payload) =>
    request(`/api/admin/diary/${id}`, {
      method: 'PUT',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    }),
  adminDeleteDiary: (id) =>
    request(`/api/admin/diary/${id}`, {
      method: 'DELETE',
      headers: adminHeaders()
    }),
  adminApproveOrder: (orderId) =>
    request(`/api/admin/orders/${orderId}/approve`, {
      method: 'POST',
      headers: adminHeaders()
    }),
  adminRejectOrder: (orderId) =>
    request(`/api/admin/orders/${orderId}/reject`, {
      method: 'POST',
      headers: adminHeaders()
    }),
  adminSaveCoupon: (payload) =>
    request('/api/admin/coupons', {
      method: 'POST',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    }),
  adminDeleteCoupon: (code) =>
    request(`/api/admin/coupons/${encodeURIComponent(code)}`, {
      method: 'DELETE',
      headers: adminHeaders()
    }),
  adminSaveSettings: (payload) =>
    request('/api/admin/settings', {
      method: 'PUT',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    })
};

export function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
