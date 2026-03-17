import axios from 'axios';

// Set default auth header for ALL axios calls globally
const token = localStorage.getItem('sm-token');
if (token) {
  axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

const API = axios.create({ baseURL: '/api' });

// Attach token to every request
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('sm-token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Auto-logout on 401
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('sm-token');
      localStorage.removeItem('sm-user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default API;