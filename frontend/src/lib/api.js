import axios from 'axios';
import { handleDemoRequest } from './demoStore';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Add JWT token and route active offline demo sessions to the local demo sandbox
api.interceptors.request.use(
  (config) => {
    const demoRole = localStorage.getItem('filoxenia_demo_role');
    const url = config.url || '';
    const isAuthEndpoint = url.startsWith('/auth/');

    if (demoRole && !isAuthEndpoint) {
      config.adapter = () => handleDemoRequest(config);
      return config;
    }

    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
