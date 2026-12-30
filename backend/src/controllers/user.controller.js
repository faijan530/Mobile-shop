const userService = require('../services/user.service');
const { sendSuccess, sendPaginated } = require('../utils/response');
const { HTTP_STATUS } = require('../utils/constants');

const logout = async (req, res, next) => {
  try {
    return sendSuccess(res, 'Logout successful', {}, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const identifier = req.body.identifier || req.body.email;
    const result = await userService.forgotPassword(identifier);
    return sendSuccess(res, result.message, {}, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const result = await userService.resetPassword(req.body);
    return sendSuccess(res, result.message, {}, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const result = await userService.changePassword(req.user.userId, req.body);
    return sendSuccess(res, result.message, {}, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const user = await userService.getUserProfile(req.user.userId);
    return sendSuccess(res, 'Profile fetched successfully', { user }, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const user = await userService.updateUserProfile(req.user.userId, req.body);
    return sendSuccess(res, 'Profile updated successfully', { user }, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

const getAdminUsers = async (req, res, next) => {
  try {
    const { users, pagination } = await userService.getAdminUsers(req.query);
    return sendPaginated(res, 'Users fetched successfully', users, pagination, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

const getAdminUserById = async (req, res, next) => {
  try {
    const user = await userService.getAdminUserById(req.params.id);
    return sendSuccess(res, 'User details fetched successfully', { user }, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

const adminUpdateUser = async (req, res, next) => {
  try {
    const user = await userService.adminUpdateUser(req.params.id, req.body);
    return sendSuccess(res, 'User updated successfully', { user }, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

const adminUpdateUserStatus = async (req, res, next) => {
  try {
    const user = await userService.adminUpdateUserStatus(req.params.id, req.body);
    return sendSuccess(res, `User status updated to ${user.isActive ? 'ACTIVE' : 'INACTIVE'}`, { user }, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

const exportUserData = async (req, res, next) => {
  try {
    const data = await userService.exportUserData(req.user.userId);
    return sendSuccess(res, 'Personal data exported successfully under DPDP Act 2023', data, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

const withdrawConsent = async (req, res, next) => {
  try {
    const result = await userService.withdrawConsent(req.user.userId, req.body || {});
    return sendSuccess(res, result.message, result, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

const requestDataErasure = async (req, res, next) => {
  try {
    const result = await userService.requestDataErasure(req.user.userId, req.body || {});
    return sendSuccess(res, result.message, result, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
  getProfile,
  updateProfile,
  getAdminUsers,
  getAdminUserById,
  adminUpdateUser,
  adminUpdateUserStatus,
  exportUserData,
  withdrawConsent,
  requestDataErasure,
};
