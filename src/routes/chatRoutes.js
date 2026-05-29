import express from "express";
import {
  bootstrapSubmissionChatRoom,
  createChatRoom,
  getChatRoomMessages,
  getMyChatRooms,
  markChatRoomRead,
  sendChatMessage,
} from "../controllers/chatController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  createChatRoomSchema,
  markReadBodySchema,
  markReadParamsSchema,
  roomListQuerySchema,
  roomMessagesParamsSchema,
  roomMessagesQuerySchema,
  sendMessageSchema,
  submissionRoomBootstrapParamsSchema,
} from "../validators/chatValidators.js";

const router = express.Router();

router.post("/rooms", authMiddleware, validateRequest({ body: createChatRoomSchema }), createChatRoom);
router.post(
  "/rooms/submission/:submissionId/bootstrap",
  authMiddleware,
  validateRequest({ params: submissionRoomBootstrapParamsSchema }),
  bootstrapSubmissionChatRoom
);
router.get("/rooms/me", authMiddleware, validateRequest({ query: roomListQuerySchema }), getMyChatRooms);
router.get(
  "/rooms/:roomId/messages",
  authMiddleware,
  validateRequest({ params: roomMessagesParamsSchema, query: roomMessagesQuerySchema }),
  getChatRoomMessages
);
router.post("/messages", authMiddleware, validateRequest({ body: sendMessageSchema }), sendChatMessage);
router.patch(
  "/rooms/:roomId/read",
  authMiddleware,
  validateRequest({ params: markReadParamsSchema, body: markReadBodySchema }),
  markChatRoomRead
);

export default router;
