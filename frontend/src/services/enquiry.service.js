import apiClient from './api';

const enquiryService = {
  createEnquiry: async (payload) => {
    return await apiClient.post('/enquiries', payload);
  },

  getMyEnquiries: async (params = {}, options = {}) => {
    return await apiClient.get('/enquiries/my', { params, ...options });
  },

  getEnquiryById: async (id, options = {}) => {
    return await apiClient.get(`/enquiries/${id}`, options);
  },

  cancelEnquiry: async (id) => {
    return await apiClient.patch(`/enquiries/${id}/cancel`);
  },

  getAdminEnquiries: async (params = {}, options = {}) => {
    return await apiClient.get('/admin/enquiries', { params, ...options });
  },

  getAdminEnquiryById: async (id, options = {}) => {
    return await apiClient.get(`/admin/enquiries/${id}`, options);
  },

  respondToEnquiry: async (id, payload) => {
    return await apiClient.patch(`/admin/enquiries/${id}/respond`, payload);
  },

  updateEnquiryStatus: async (id, payload) => {
    return await apiClient.patch(`/admin/enquiries/${id}/status`, payload);
  },
};

export default enquiryService;
