const { getIO } = require('../config/socket');

const emitToUser = (userId, event, payload = {}) => {
  try {
    const io = getIO();
    if (!io || !userId || !event) return false;
    io.to(`user:${userId}`).emit(event, {
      ...payload,
      timestamp: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    console.error('⚠️ [SOCKET EMIT ERROR - USER]:', err.message);
    return false;
  }
};

const emitToAdmin = (event, payload = {}) => {
  try {
    const io = getIO();
    if (!io || !event) return false;
    io.to('admin').emit(event, {
      ...payload,
      timestamp: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    console.error('⚠️ [SOCKET EMIT ERROR - ADMIN]:', err.message);
    return false;
  }
};

const broadcastEvent = (event, payload = {}) => {
  try {
    const io = getIO();
    if (!io || !event) return false;
    io.emit(event, {
      ...payload,
      timestamp: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    console.error('⚠️ [SOCKET EMIT ERROR - BROADCAST]:', err.message);
    return false;
  }
};

module.exports = {
  emitToUser,
  emitToAdmin,
  broadcastEvent,
};
