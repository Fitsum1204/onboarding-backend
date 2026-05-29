import { getUserRoomIds, verifyRoomAccess } from "../../services/chat/chatService.js";
import { CHAT_EVENTS, roomChannelKey } from "../events/chatEvents.js";

const typingRate = new Map();

const canEmitTypingEvent = ({ userId, roomId }) => {
  const key = `${userId}:${roomId}`;
  const now = Date.now();
  const lastTimestamp = typingRate.get(key) || 0;
  if (now - lastTimestamp < 2000) {
    return false;
  }

  typingRate.set(key, now);
  return true;
};

export const emitPresenceToUserRooms = async ({ io, userId, eventName, payload }) => {
  const roomIds = await getUserRoomIds({ userId });
  roomIds.forEach((roomId) => {
    io.to(roomChannelKey(roomId)).emit(eventName, payload);
  });
};

export const registerPresenceHandlers = ({ socket, io }) => {
  socket.on(CHAT_EVENTS.TYPING_START, async (payload = {}) => {
    try {
      if (!payload.roomId) {
        return;
      }

      await verifyRoomAccess({ roomId: payload.roomId, userId: socket.data.user.id });

      if (!canEmitTypingEvent({ userId: socket.data.user.id, roomId: payload.roomId })) {
        return;
      }

      socket.to(roomChannelKey(payload.roomId)).emit(CHAT_EVENTS.TYPING_START, {
        roomId: payload.roomId,
        userId: socket.data.user.id,
        at: new Date().toISOString(),
      });
    } catch {
      // Intentionally ignore invalid typing events.
    }
  });

  socket.on(CHAT_EVENTS.TYPING_STOP, async (payload = {}) => {
    try {
      if (!payload.roomId) {
        return;
      }

      await verifyRoomAccess({ roomId: payload.roomId, userId: socket.data.user.id });

      socket.to(roomChannelKey(payload.roomId)).emit(CHAT_EVENTS.TYPING_STOP, {
        roomId: payload.roomId,
        userId: socket.data.user.id,
        at: new Date().toISOString(),
      });
    } catch {
      // Intentionally ignore invalid typing events.
    }
  });
};
