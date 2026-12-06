import axios from 'axios';

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });
export const fileUrl = (p) => {
  if (!p) return '';
  const base = `${import.meta.env.VITE_FILE_URL || ''}${p}`;
  if (p.startsWith('/uploads/documents/')) {
    const token = localStorage.getItem('token');
    if (token) return `${base}?token=${encodeURIComponent(token)}`;
  }
  return base;
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turns any failed request into { message, details } the UI can show.
export const parseError = (err) => ({
  message: err.response?.data?.message || (err.request ? 'Cannot reach the server. Check your connection.' : err.message),
  details: err.response?.data?.details || {},
});
