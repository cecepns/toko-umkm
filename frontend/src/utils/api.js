import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://api.kingcreativestudio.my.id/ud-mahatani/api';
export const ASSET_BASE_URL = import.meta.env.VITE_BASE_URL || 'https://api.kingcreativestudio.my.id/ud-mahatani';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('mahatani_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hadToken = Boolean(localStorage.getItem('mahatani_token'));
      if (hadToken) {
        localStorage.removeItem('mahatani_token');
        localStorage.removeItem('mahatani_user');
      }
    }
    return Promise.reject(error);
  }
);

export const resolveAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('blob:')) {
    return path;
  }
  return `${ASSET_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};
