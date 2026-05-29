import {
  connectUserSocket,
  disconnectUserSocket,
} from "../../services/chat/presenceService.js";
import { CHAT_EVENTS } from "../events/chatEvents.js";
import { registerChatRoomHandlers } from "./chatRoomHandler.js";
import { registerMessageHandlers } from "./messageHandler.js";
import { emitPresenceToUserRooms, registerPresenceHandlers } from "./presenceHandler.js";

export const registerConnectionHandlers = ({ io, socket }) => {
  const userId = socket.data.user.id;
  console.info("[socket-connected]", { userId, socketId: socket.id });
  const activeSocketCount = connectUserSocket({ userId, socketId: socket.id });

  if (activeSocketCount === 1) {
    void emitPresenceToUserRooms({
      io,
      userId,
      eventName: CHAT_EVENTS.PRESENCE_ONLINE,
      payload: {
        userId,
        at: new Date().toISOString(),
      },
    });
  }

  registerChatRoomHandlers({ socket, io });
  registerMessageHandlers({ socket, io });
  registerPresenceHandlers({ socket, io });

  socket.on("error", (error) => {
    console.warn("[socket-error]", {
      userId,
      socketId: socket.id,
      message: error?.message || String(error),
    });
  });

  socket.on("disconnect", (reason) => {
    console.info("[socket-disconnected]", { userId, socketId: socket.id, reason });
    const remainingSocketCount = disconnectUserSocket({ userId, socketId: socket.id });

    if (remainingSocketCount === 0) {
      void emitPresenceToUserRooms({
        io,
        userId,
        eventName: CHAT_EVENTS.PRESENCE_OFFLINE,
        payload: {
          userId,
          at: new Date().toISOString(),
        },
      });
    }
  });
};
