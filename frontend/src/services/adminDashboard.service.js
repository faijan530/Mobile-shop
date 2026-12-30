import apiClient from './api';

const adminDashboardService = {
  getDashboard: async (options = {}) => {
    return await apiClient.get('/admin/dashboard', options);
  },

  getRecentEnquiries: async (limit = 5, options = {}) => {
    return await apiClient.get('/admin/dashboard/recent-enquiries', { params: { limit }, ...options });
  },

  getRecentRequests: async (limit = 5, options = {}) => {
    return await apiClient.get('/admin/dashboard/recent-requests', { params: { limit }, ...options });
  },

  getAttentionItems: async (options = {}) => {
    return await apiClient.get('/admin/dashboard/attention', options);
  },
};

export default adminDashboardService;
