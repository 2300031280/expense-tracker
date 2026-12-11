import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// Attach the saved token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turn any API error into one readable message
export const getErrorMessage = (err) => {
  const data = err.response?.data;
  if (data?.errors?.length) return data.errors.map((e) => e.message).join('. ');
  return data?.message || 'Something went wrong. Is the server running?';
};

export default api;