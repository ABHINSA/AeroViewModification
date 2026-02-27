// src/services/api.js
import axios from 'axios';
import { store } from '../store';

const api = axios.create({
  baseURL: 'https://aeroviewbackend.dockyardsoftware.com/',
  timeout: 15000,
});

// Request interceptor - adds auth-key automatically
api.interceptors.request.use((config) => {
  const authKey = 
    store.getState().auth?.authKey || 
    localStorage.getItem('authKey') || 
    (typeof window !== 'undefined' && window.__REDUX_STATE__?.auth?.authKey);

  if (authKey) {
    config.headers['auth-key'] = authKey;
    // console.log('Sending auth-key:', authKey); // Optional debug
  } else {
    console.warn('No authKey found in request!');
  }

  return config;
});

// Optional: Response interceptor for debugging
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.warn('Unauthorized - redirecting to login...');
      // Optional: window.location = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;