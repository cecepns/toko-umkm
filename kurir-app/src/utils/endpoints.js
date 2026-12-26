export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    PROFILE: '/auth/profile',
  },
  COURIER: {
    SUMMARY: '/courier/summary',
    DAILY_FOLDERS: '/courier/daily-folders',
    ORDERS: '/courier/orders',
    SCAN_INPUT: '/courier/scan-input',
    SCAN_OUTPUT: '/courier/scan-output',
    UPDATE_STATUS: (id) => `/courier/orders/${id}/status`,
    SEND_BRANCH_REPORT: '/courier/send-branch-report',
  },
  ORDERS: {
    BY_CODE: (code) => `/orders/by-code/${encodeURIComponent(code)}`,
    DELETE: (id) => `/orders/${id}`,
  },
  ADMIN: {
    COURIERS: '/admin/couriers',
    DELETE_COURIER: (id) => `/admin/couriers/${id}`,
  },
  SETTINGS: {
    GET: '/settings',
  },
};
