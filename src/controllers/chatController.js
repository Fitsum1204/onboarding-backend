import {
  createOperationalRoom,
  ensureSubmissionThreadRoom,
  getRoomMessageHistory,
  getUserOperationalRoomsWithUnread,
  markRoomReadUpTo,
  postOperationalMessage,
} from "../services/chat/chatService.js";
import { sendError, sendSuccess } from "../utils/response.js";
import { getSocketServer } from "../realtime/socketServer.js";
import { CHAT_EVENTS, roomChannelKey } from "../realtime/events/chatEvents.js";

const getValidatedQuery = (req) => req.validatedQuery ?? req.query ?? {};

const toPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const createChatRoom = async (req, res) => {
  try {
    const room = await createOperationalRoom({
      actor: req.user,
      type: req.body.type,
      title: req.body.title,
      participantUserIds: req.body.participantUserIds,
      context: req.body.context,
    });

    return sendSuccess(res, room, "Chat room ready", 201);
  } catch (error) {
    console.error("Failed to create chat room", error);
    return sendError(res, error.message || "Failed to create chat room", error.statusCode || 500);
  }
};

export const getMyChatRooms = async (req, res) => {
  try {
    const query = getValidatedQuery(req);

    const rooms = await getUserOperationalRoomsWithUnread({
      userId: req.user.id,
      status: query.status,
      limit: toPositiveInt(query.limit, 20),
      cursor: query.cursor,
    });

    return sendSuccess(res, rooms, "Chat rooms loaded");
  } catch (error) {
    console.error("Failed to load chat rooms", error);
    return sendError(res, error.message || "Failed to load chat rooms", error.statusCode || 500);
  }
};

export const getChatRoomMessages = async (req, res) => {
  try {
    const query = getValidatedQuery(req);

    const messages = await getRoomMessageHistory({
      roomId: req.params.roomId,
      actorUserId: req.user.id,
      limit: toPositiveInt(query.limit, 30),
      cursor: query.cursor,
    });

    return sendSuccess(res, messages, "Chat room messages loaded");
  } catch (error) {
    console.error("Failed to load chat messages", error);
    return sendError(res, error.message || "Failed to load chat messages", error.statusCode || 500);
  }
};

export const sendChatMessage = async (req, res) => {
  try {
    const message = await postOperationalMessage({
      actor: req.user,
      roomId: req.body.roomId,
      body: req.body.body,
      type: req.body.type,
      clientMessageId: req.body.clientMessageId,
      replyToMessageId: req.body.replyToMessageId,
      metadata: req.body.metadata,
    });

    const io = getSocketServer();
    if (io) {
      io.to(roomChannelKey(req.body.roomId)).emit(CHAT_EVENTS.MESSAGE_CREATED, {
        roomId: req.body.roomId,
        message,
      });
    }

    return sendSuccess(res, message, "Message sent", 201);
  } catch (error) {
    console.error("Failed to send chat message", error);
    return sendError(res, error.message || "Failed to send chat message", error.statusCode || 500);
  }
};

export const markChatRoomRead = async (req, res) => {
  try {
    const result = await markRoomReadUpTo({
      roomId: req.params.roomId,
      actorUserId: req.user.id,
      messageId: req.body.messageId,
    });

    const io = getSocketServer();
    if (io) {
      io.to(roomChannelKey(req.params.roomId)).emit(CHAT_EVENTS.MESSAGE_READ, {
        roomId: req.params.roomId,
        userId: req.user.id,
        messageId: result.messageId,
        readAt: new Date().toISOString(),
      });
    }

    return sendSuccess(res, result, "Room marked as read");
  } catch (error) {
    console.error("Failed to mark room as read", error);
    return sendError(res, error.message || "Failed to mark room as read", error.statusCode || 500);
  }
};

export const bootstrapSubmissionChatRoom = async (req, res) => {
  try {
    const room = await ensureSubmissionThreadRoom({
      submissionId: req.params.submissionId,
      actor: req.user,
    });

    return sendSuccess(res, room, "Submission discussion room ready");
  } catch (error) {
    console.error("Failed to bootstrap submission room", error);
    return sendError(
      res,
      error.message || "Failed to bootstrap submission room",
      error.statusCode || 500
    );
  }
};
