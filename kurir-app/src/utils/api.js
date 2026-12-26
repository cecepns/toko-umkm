import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'https://api.kingcreativestudio.my.id/toko-umkm/api';

export const ASSET_BASE_URL =
  import.meta.env.VITE_ASSET_URL || API_BASE_URL.replace(/\/api\/?$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gercep_kurir_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem('gercep_kurir_token');
      localStorage.removeItem('gercep_kurir_user');
    }
    return Promise.reject(error);
  }
);

export const resolveAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${ASSET_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};
