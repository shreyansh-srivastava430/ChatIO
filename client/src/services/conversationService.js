import api from './api';

export const conversationService = {
  async getConversations() {
    const res = await api.get('/conversations');
    return res.data;
  },

  async createOrGetConversation(recipientId) {
    const res = await api.post('/conversations', { recipientId });
    return res.data;
  },

  async getConversationById(id) {
    const res = await api.get(`/conversations/${id}`);
    return res.data;
  },
};

