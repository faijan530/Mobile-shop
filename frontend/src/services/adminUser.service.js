import apiClient from './api';

const adminUserService = {
  getAdminUsers: async (params = {}, options = {}) => {
    return await apiClient.get('/admin/users', { params, ...options });
  },

  getAdminUserById: async (id, options = {}) => {
    return await apiClient.get(`/admin/users/${id}`, options);
  },

  updateUserStatus: async (id, payload) => {
    return await apiClient.patch(`/admin/users/${id}/status`, payload);
  },

  updateUser: async (id, payload) => {
    return await apiClient.patch(`/admin/users/${id}`, payload);
  },
};

export default adminUserService;
