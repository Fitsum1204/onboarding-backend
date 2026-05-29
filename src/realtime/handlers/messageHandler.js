import {
  markRoomReadUpTo,
  postOperationalMessage,
  verifyRoomAccess,
} from "../../services/chat/chatService.js";
import {
  markReadBodySchema,
  sendMessageSchema,
} from "../../validators/chatValidators.js";
import { CHAT_EVENTS, roomChannelKey } from "../events/chatEvents.js";

const rateState = new Map();

const enforceMessageRateLimit = ({ userId, roomId }) => {
  const key = `${userId}:${roomId}`;
  const now = Date.now();
  const current = rateState.get(key) || { count: 0, windowStartMs: now };

  if (now - current.windowStartMs > 60_000) {
    rateState.set(key, { count: 1, windowStartMs: now });
    return;
  }

  if (current.count >= 20) {
    const error = new Error("Too many messages. Please slow down.");
    error.statusCode = 429;
    throw error;
  }

  current.count += 1;
  rateState.set(key, current);
};

export const registerMessageHandlers = ({ socket, io }) => {
  socket.on(CHAT_EVENTS.MESSAGE_SEND, async (payload = {}, callback) => {
    try {
      const parsed = sendMessageSchema.safeParse(payload);
      if (!parsed.success) {
        const [firstIssue] = parsed.error.issues;
        throw new Error(firstIssue?.message || "Invalid message payload");
      }

      const body = parsed.data;
      enforceMessageRateLimit({ userId: socket.data.user.id, roomId: body.roomId });

      const message = await postOperationalMessage({
        actor: socket.data.user,
        roomId: body.roomId,
        body: body.body,
        type: body.type,
        clientMessageId: body.clientMessageId,
        replyToMessageId: body.replyToMessageId,
        metadata: body.metadata,
      });

      io.to(roomChannelKey(body.roomId)).emit(CHAT_EVENTS.MESSAGE_CREATED, {
        roomId: body.roomId,
        message,
      });

      if (typeof callback === "function") {
        callback({ ok: true, message });
      }
    } catch (error) {
      socket.emit(CHAT_EVENTS.ERROR, {
        event: CHAT_EVENTS.MESSAGE_SEND,
        message: error.message || "Unable to send message",
      });

      if (typeof callback === "function") {
        callback({ ok: false, message: error.message || "Unable to send message" });
      }
    }
  });

  socket.on(CHAT_EVENTS.MESSAGE_READ, async (payload = {}, callback) => {
    try {
      if (!payload.roomId) {
        throw new Error("roomId is required");
      }

      const parsed = markReadBodySchema.safeParse({ messageId: payload.messageId });
      if (!parsed.success) {
        const [firstIssue] = parsed.error.issues;
        throw new Error(firstIssue?.message || "Invalid read payload");
      }

      await verifyRoomAccess({ roomId: payload.roomId, userId: socket.data.user.id });

      const result = await markRoomReadUpTo({
        roomId: payload.roomId,
        actorUserId: socket.data.user.id,
        messageId: parsed.data.messageId,
      });

      io.to(roomChannelKey(payload.roomId)).emit(CHAT_EVENTS.MESSAGE_READ, {
        roomId: payload.roomId,
        userId: socket.data.user.id,
        messageId: result.messageId,
        readAt: new Date().toISOString(),
      });

      if (typeof callback === "function") {
        callback({ ok: true, result });
      }
    } catch (error) {
      socket.emit(CHAT_EVENTS.ERROR, {
        event: CHAT_EVENTS.MESSAGE_READ,
        message: error.message || "Unable to mark message as read",
      });

      if (typeof callback === "function") {
        callback({ ok: false, message: error.message || "Unable to mark message as read" });
      }
    }
  });
};
