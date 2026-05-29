export const CHAT_EVENTS = {
  ROOM_JOIN: "chat.room.join",
  ROOM_LEAVE: "chat.room.leave",
  MESSAGE_SEND: "chat.message.send",
  MESSAGE_CREATED: "chat.message.created",
  MESSAGE_READ: "chat.message.read",
  TYPING_START: "chat.typing.start",
  TYPING_STOP: "chat.typing.stop",
  PRESENCE_ONLINE: "chat.presence.online",
  PRESENCE_OFFLINE: "chat.presence.offline",
  ERROR: "chat.error",
};

export const roomChannelKey = (roomId) => `chat:room:${roomId}`;
