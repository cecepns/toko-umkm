import { api } from './api';

export const getErrorMessage = (error, fallback = 'Terjadi kesalahan pada server') => {
  return error?.response?.data?.message || error?.message || fallback;
};

export const requestGet = async (url, params = {}) => {
  const { data } = await api.get(url, { params });
  return data;
};

export const requestPost = async (url, payload, config = {}) => {
  const { data } = await api.post(url, payload, config);
  return data;
};

export const requestPut = async (url, payload, config = {}) => {
  const { data } = await api.put(url, payload, config);
  return data;
};

export const requestPatch = async (url, payload = {}) => {
  const { data } = await api.patch(url, payload);
  return data;
};

export const requestDelete = async (url) => {
  const { data } = await api.delete(url);
  return data;
};

export const request = {
  get: requestGet,
  post: requestPost,
  put: requestPut,
  patch: requestPatch,
  delete: requestDelete,
};
