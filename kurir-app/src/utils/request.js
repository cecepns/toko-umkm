import { api } from './api';

export const getErrorMessage = (error, fallback = 'Terjadi kesalahan, silakan coba lagi.') => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.message) return error.message;
  return fallback;
};

export const requestGet = async (url, params = {}) => {
  const res = await api.get(url, { params });
  return res.data;
};

export const requestPost = async (url, data = {}, config = {}) => {
  const res = await api.post(url, data, config);
  return res.data;
};

export const requestPatch = async (url, data = {}, config = {}) => {
  const res = await api.patch(url, data, config);
  return res.data;
};

export const requestDelete = async (url) => {
  const res = await api.delete(url);
  return res.data;
};
