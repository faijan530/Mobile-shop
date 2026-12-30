import apiClient from './api';

const notificationService = {
  getNotifications: async (params = {}) => {
    return await apiClient.get('/notifications', { params });
  },

  getUnreadCount: async () => {
    return await apiClient.get('/notifications/unread-count');
  },

  markAsRead: async (id) => {
    return await apiClient.patch(`/notifications/${id}/read`);
  },
};

export default notificationService;
