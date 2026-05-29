import { verifyRoomAccess } from "../../services/chat/chatService.js";
import { CHAT_EVENTS, roomChannelKey } from "../events/chatEvents.js";

export const registerChatRoomHandlers = ({ socket, io }) => {
  socket.on(CHAT_EVENTS.ROOM_JOIN, async (payload = {}, callback) => {
    try {
      const roomId = payload.roomId;
      if (!roomId) {
        throw new Error("roomId is required");
      }

      await verifyRoomAccess({ roomId, userId: socket.data.user.id });
      await socket.join(roomChannelKey(roomId));

      if (typeof callback === "function") {
        callback({ ok: true, roomId });
      }
    } catch (error) {
      socket.emit(CHAT_EVENTS.ERROR, {
        event: CHAT_EVENTS.ROOM_JOIN,
        message: error.message || "Unable to join room",
      });

      if (typeof callback === "function") {
        callback({ ok: false, message: error.message || "Unable to join room" });
      }
    }
  });

  socket.on(CHAT_EVENTS.ROOM_LEAVE, async (payload = {}, callback) => {
    const roomId = payload.roomId;
    if (!roomId) {
      if (typeof callback === "function") {
        callback({ ok: false, message: "roomId is required" });
      }
      return;
    }

    await socket.leave(roomChannelKey(roomId));

    if (typeof callback === "function") {
      callback({ ok: true, roomId });
    }
  });
};
