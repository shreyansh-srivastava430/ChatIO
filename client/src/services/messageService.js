import api from './api';

export const messageService = {
  async getMessages(conversationId, page = 1, limit = 50) {
    const res = await api.get(`/messages/${conversationId}?page=${page}&limit=${limit}`);
    return res.data;
  },

  async sendMessage(data) {
    const res = await api.post('/messages', data);
    return res.data;
  },

  async markAsRead(messageId) {
    const res = await api.put(`/messages/${messageId}/read`);
    return res.data;
  },

  async markConversationAsRead(conversationId) {
    const res = await api.put(`/messages/conversation/${conversationId}/read-all`);
    return res.data;
  },

  async toggleReaction(messageId, emoji) {
    const res = await api.put(`/messages/${messageId}/reaction`, { emoji });
    return res.data;
  },

  async deleteMessage(messageId, forEveryone = false) {
    const res = await api.delete(`/messages/${messageId}?forEveryone=${forEveryone}`);
    return res.data;
  },

  async uploadMedia(formData) {
    const res = await api.post('/messages/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },
};

