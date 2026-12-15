export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    PROFILE: '/auth/profile',
  },
  CATEGORIES: {
    LIST: '/categories',
    CREATE: '/categories',
    DETAIL: (id) => `/categories/${id}`,
    UPDATE: (id) => `/categories/${id}`,
    DELETE: (id) => `/categories/${id}`,
  },
  SUB_CATEGORIES: {
    LIST: '/sub-categories',
    CREATE: '/sub-categories',
    DETAIL: (id) => `/sub-categories/${id}`,
    UPDATE: (id) => `/sub-categories/${id}`,
    DELETE: (id) => `/sub-categories/${id}`,
  },
  PRODUCTS: {
    LIST: '/products',
    CREATE: '/products',
    DETAIL: (id) => `/products/${id}`,
    UPDATE: (id) => `/products/${id}`,
    DELETE: (id) => `/products/${id}`,
    REVIEWS: (id) => `/products/${id}/reviews`,
  },
  PAYMENT_ACCOUNTS: {
    LIST: '/payment-accounts',
    CREATE: '/payment-accounts',
    DETAIL: (id) => `/payment-accounts/${id}`,
    UPDATE: (id) => `/payment-accounts/${id}`,
    DELETE: (id) => `/payment-accounts/${id}`,
  },
  BANNERS: {
    LIST: '/banners',
    DETAIL: (id) => `/banners/${id}`,
  },
  ORDERS: {
    LIST: '/orders',
    CREATE: '/orders',
    CHECKOUT_META: '/orders/checkout-meta',
    BY_CODE: (code) => `/orders/by-code/${encodeURIComponent(code)}`,
    DETAIL: (id) => `/orders/${id}`,
    PAYMENT_PROOF: (id) => `/orders/${id}/payment-proof`,
    UPDATE_STATUS: (id) => `/orders/${id}/status`,
  },
  REVIEWS: {
    CREATE: '/reviews',
  },
  RETURNS: {
    LIST: '/returns',
    CREATE: '/returns',
    UPDATE_STATUS: (id) => `/returns/${id}/status`,
  },
  MEMBERSHIPS: {
    LIST: '/memberships',
    CREATE: '/memberships',
    MY: '/memberships/my',
    CHECK: '/memberships/check',
    DETAIL: (id) => `/memberships/${id}`,
    UPDATE_STATUS: (id) => `/memberships/${id}/status`,
    DELETE: (id) => `/memberships/${id}`,
  },
  ADMIN: {
    STATS: '/admin/stats',
  },
  SETTINGS: {
    GET: '/settings',
    UPDATE: '/settings',
  },
};
