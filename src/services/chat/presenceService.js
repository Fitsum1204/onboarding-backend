const onlineUserSockets = new Map();

export const connectUserSocket = ({ userId, socketId }) => {
  const existing = onlineUserSockets.get(userId) || new Set();
  existing.add(socketId);
  onlineUserSockets.set(userId, existing);
  return existing.size;
};

export const disconnectUserSocket = ({ userId, socketId }) => {
  const existing = onlineUserSockets.get(userId);
  if (!existing) {
    return 0;
  }

  existing.delete(socketId);
  if (existing.size === 0) {
    onlineUserSockets.delete(userId);
    return 0;
  }

  onlineUserSockets.set(userId, existing);
  return existing.size;
};

export const isUserOnline = ({ userId }) => {
  const existing = onlineUserSockets.get(userId);
  return Boolean(existing && existing.size > 0);
};
