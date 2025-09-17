import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export const http = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

http.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('access_token');
  if (token) {
    config.headers = config.headers || {};
    (config.headers as Record<string, string>)['Authorization'] =
      `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response && error.response.status === 401) {
      try {
        const r = await http.post('/auth/refresh');
        const newToken = r.data?.access as string | undefined;
        if (newToken) {
          sessionStorage.setItem('access_token', newToken);
          error.config.headers['Authorization'] = `Bearer ${newToken}`;
          return http.request(error.config);
        }
      } catch (_) {}
    }
    return Promise.reject(error);
  },
);

export default http;
