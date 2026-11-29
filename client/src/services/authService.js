import api from './api';

export const authService = {
  async register(data) {
    const res = await api.post('/auth/register', data);
    return res.data;
  },

  async login(data) {
    const res = await api.post('/auth/login', data);
    return res.data;
  },

  async sendOtp(data) {
    const res = await api.post('/auth/send-otp', data);
    return res.data;
  },

  async verifyOtp(data) {
    const res = await api.post('/auth/verify-otp', data);
    return res.data;
  },

  async logout() {
    try {
      const res = await api.post('/auth/logout');
      return res.data;
    } catch {
      // Ignore error on logout
    }
  },

  async getMe() {
    const res = await api.get('/auth/me');
    return res.data;
  },
};

