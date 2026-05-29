import { z } from "./../middleware/validateRequest.js";

const chatRoomTypeEnum = z.enum(["DIRECT", "SUBMISSION_THREAD", "TASK_THREAD", "OPERATIONS"]);
const messageTypeEnum = z.enum(["TEXT", "SYSTEM", "ACTION_REQUEST", "REVIEW_NOTE"]);

export const chatRoomContextSchema = z
  .object({
    submissionId: z.string().uuid().optional(),
    taskId: z.string().uuid().optional(),
  })
  .refine(
    (value) => !(value.submissionId && value.taskId),
    "Room context must target either submissionId or taskId, not both"
  );

export const createChatRoomSchema = z
  .object({
    type: chatRoomTypeEnum,
    title: z.string().trim().min(1).max(200).optional(),
    participantUserIds: z.array(z.string().uuid()).min(1).max(20),
    context: chatRoomContextSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.type === "SUBMISSION_THREAD" && !value.context?.submissionId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["context", "submissionId"],
        message: "submissionId is required for SUBMISSION_THREAD",
      });
    }

    if (value.type === "TASK_THREAD" && !value.context?.taskId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["context", "taskId"],
        message: "taskId is required for TASK_THREAD",
      });
    }
  });

export const roomListQuerySchema = z.object({
  status: z.enum(["ACTIVE", "ARCHIVED"]).default("ACTIVE"),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().datetime().optional(),
});

export const roomMessagesParamsSchema = z.object({
  roomId: z.string().uuid(),
});

export const roomMessagesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  cursor: z.string().datetime().optional(),
});

export const sendMessageSchema = z.object({
  roomId: z.string().uuid(),
  body: z.string().trim().min(1).max(4000),
  type: messageTypeEnum.default("TEXT"),
  clientMessageId: z.string().trim().min(1).max(100),
  replyToMessageId: z.string().uuid().optional(),
  metadata: z.record(z.any()).optional(),
});

export const markReadParamsSchema = z.object({
  roomId: z.string().uuid(),
});

export const markReadBodySchema = z.object({
  messageId: z.string().uuid(),
});

export const submissionRoomBootstrapParamsSchema = z.object({
  submissionId: z.string().uuid(),
});
