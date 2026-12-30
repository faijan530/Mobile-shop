import apiClient from './api';

const requestService = {
  createRequest: async (payload) => {
    return await apiClient.post('/requests', payload);
  },

  getMyRequests: async (params = {}, options = {}) => {
    return await apiClient.get('/requests/my', { params, ...options });
  },

  getRequestById: async (id, options = {}) => {
    return await apiClient.get(`/requests/${id}`, options);
  },

  cancelRequest: async (id, payload = {}) => {
    return await apiClient.patch(`/requests/${id}/cancel`, payload);
  },

  getAdminRequests: async (params = {}, options = {}) => {
    return await apiClient.get('/admin/requests', { params, ...options });
  },

  getAdminRequestById: async (id, options = {}) => {
    return await apiClient.get(`/admin/requests/${id}`, options);
  },

  confirmRequest: async (id) => {
    return await apiClient.patch(`/admin/requests/${id}/confirm`);
  },

  processRequest: async (id) => {
    return await apiClient.patch(`/admin/requests/${id}/process`);
  },

  completeRequest: async (id) => {
    return await apiClient.patch(`/admin/requests/${id}/complete`);
  },

  cancelAdminRequest: async (id, payload = {}) => {
    return await apiClient.patch(`/admin/requests/${id}/cancel`, payload);
  },

  rejectCancellationRequest: async (id, payload = {}) => {
    return await apiClient.patch(`/admin/requests/${id}/reject-cancellation`, payload);
  },

  updateRequestStatus: async (id, payload) => {
    return await apiClient.patch(`/admin/requests/${id}/status`, payload);
  },
};

export default requestService;
