import apiClient from './api';

export const getAuditLogs = async (params = {}, options = {}) => {
  return await apiClient.get('/admin/audit-logs', { params, ...options });
};
