-- Create chat-related enums (IF NOT EXISTS to be idempotent)
DO $$ BEGIN
  CREATE TYPE "ChatRoomType" AS ENUM ('DIRECT', 'SUBMISSION_THREAD', 'TASK_THREAD', 'OPERATIONS');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "ChatRoomStatus" AS ENUM ('ACTIVE', 'ARCHIVED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "MessageType" AS ENUM ('TEXT', 'SYSTEM', 'ACTION_REQUEST', 'REVIEW_NOTE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "ParticipantRole" AS ENUM ('ADMIN', 'INTERN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "ParticipantStatus" AS ENUM ('ACTIVE', 'LEFT', 'REMOVED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Create ChatRoom table
CREATE TABLE IF NOT EXISTS "ChatRoom" (
  "id"              TEXT        NOT NULL,
  "type"            "ChatRoomType" NOT NULL,
  "status"          "ChatRoomStatus" NOT NULL DEFAULT 'ACTIVE',
  "title"           TEXT,
  "submissionId"    TEXT,
  "taskId"          TEXT,
  "createdByUserId" TEXT        NOT NULL,
  "lastMessageId"   TEXT,
  "lastMessageAt"   TIMESTAMP(3),
  "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "archivedAt"      TIMESTAMP(3),
  CONSTRAINT "ChatRoom_pkey" PRIMARY KEY ("id")
);

-- Create Message table (before RoomParticipant so ChatRoom can ref it)
CREATE TABLE IF NOT EXISTS "Message" (
  "id"               TEXT        NOT NULL,
  "roomId"           TEXT        NOT NULL,
  "senderUserId"     TEXT        NOT NULL,
  "type"             "MessageType" NOT NULL DEFAULT 'TEXT',
  "body"             TEXT        NOT NULL,
  "metadata"         JSONB,
  "replyToMessageId" TEXT,
  "clientMessageId"  TEXT,
  "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "editedAt"         TIMESTAMP(3),
  "deletedAt"        TIMESTAMP(3),
  CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- Create RoomParticipant table
CREATE TABLE IF NOT EXISTS "RoomParticipant" (
  "id"                 TEXT        NOT NULL,
  "roomId"             TEXT        NOT NULL,
  "userId"             TEXT        NOT NULL,
  "roleInRoom"         "ParticipantRole" NOT NULL,
  "status"             "ParticipantStatus" NOT NULL DEFAULT 'ACTIVE',
  "joinedAt"           TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "leftAt"             TIMESTAMP(3),
  "lastReadAt"         TIMESTAMP(3),
  "lastReadMessageId"  TEXT,
  "unreadCountCache"   INTEGER     NOT NULL DEFAULT 0,
  CONSTRAINT "RoomParticipant_pkey" PRIMARY KEY ("id")
);

-- Create MessageRead table
CREATE TABLE IF NOT EXISTS "MessageRead" (
  "id"        TEXT        NOT NULL,
  "messageId" TEXT        NOT NULL,
  "userId"    TEXT        NOT NULL,
  "readAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MessageRead_pkey" PRIMARY KEY ("id")
);

-- Create MessageAttachment table
CREATE TABLE IF NOT EXISTS "MessageAttachment" (
  "id"               TEXT    NOT NULL,
  "messageId"        TEXT    NOT NULL,
  "storageKey"       TEXT    NOT NULL,
  "fileName"         TEXT    NOT NULL,
  "mimeType"         TEXT    NOT NULL,
  "sizeBytes"        INTEGER NOT NULL,
  "checksum"         TEXT,
  "uploadedByUserId" TEXT    NOT NULL,
  "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MessageAttachment_pkey" PRIMARY KEY ("id")
);

-- Add foreign keys (IF NOT EXISTS via DO block)
DO $$ BEGIN
  ALTER TABLE "ChatRoom" ADD CONSTRAINT "ChatRoom_createdByUserId_fkey"
    FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "ChatRoom" ADD CONSTRAINT "ChatRoom_submissionId_fkey"
    FOREIGN KEY ("submissionId") REFERENCES "Submission"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "ChatRoom" ADD CONSTRAINT "ChatRoom_taskId_fkey"
    FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "ChatRoom" ADD CONSTRAINT "ChatRoom_lastMessageId_fkey"
    FOREIGN KEY ("lastMessageId") REFERENCES "Message"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "RoomParticipant" ADD CONSTRAINT "RoomParticipant_roomId_fkey"
    FOREIGN KEY ("roomId") REFERENCES "ChatRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "RoomParticipant" ADD CONSTRAINT "RoomParticipant_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "Message" ADD CONSTRAINT "Message_roomId_fkey"
    FOREIGN KEY ("roomId") REFERENCES "ChatRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "Message" ADD CONSTRAINT "Message_senderUserId_fkey"
    FOREIGN KEY ("senderUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "Message" ADD CONSTRAINT "Message_replyToMessageId_fkey"
    FOREIGN KEY ("replyToMessageId") REFERENCES "Message"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "MessageRead" ADD CONSTRAINT "MessageRead_messageId_fkey"
    FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "MessageRead" ADD CONSTRAINT "MessageRead_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "MessageAttachment" ADD CONSTRAINT "MessageAttachment_messageId_fkey"
    FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "MessageAttachment" ADD CONSTRAINT "MessageAttachment_uploadedByUserId_fkey"
    FOREIGN KEY ("uploadedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Unique constraints
DO $$ BEGIN
  ALTER TABLE "ChatRoom" ADD CONSTRAINT "ChatRoom_submissionId_type_key" UNIQUE ("submissionId", "type");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "ChatRoom" ADD CONSTRAINT "ChatRoom_taskId_type_key" UNIQUE ("taskId", "type");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "RoomParticipant" ADD CONSTRAINT "RoomParticipant_roomId_userId_key" UNIQUE ("roomId", "userId");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "Message" ADD CONSTRAINT "Message_roomId_clientMessageId_key" UNIQUE ("roomId", "clientMessageId");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "MessageRead" ADD CONSTRAINT "MessageRead_messageId_userId_key" UNIQUE ("messageId", "userId");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Indexes
CREATE INDEX IF NOT EXISTS "ChatRoom_type_status_updatedAt_idx" ON "ChatRoom" ("type", "status", "updatedAt" DESC);
CREATE INDEX IF NOT EXISTS "ChatRoom_lastMessageAt_idx" ON "ChatRoom" ("lastMessageAt" DESC);
CREATE INDEX IF NOT EXISTS "ChatRoom_submissionId_idx" ON "ChatRoom" ("submissionId");
CREATE INDEX IF NOT EXISTS "ChatRoom_taskId_idx" ON "ChatRoom" ("taskId");
CREATE INDEX IF NOT EXISTS "ChatRoom_createdByUserId_idx" ON "ChatRoom" ("createdByUserId");

CREATE INDEX IF NOT EXISTS "RoomParticipant_userId_status_idx" ON "RoomParticipant" ("userId", "status");
CREATE INDEX IF NOT EXISTS "RoomParticipant_roomId_status_idx" ON "RoomParticipant" ("roomId", "status");
CREATE INDEX IF NOT EXISTS "RoomParticipant_roomId_lastReadAt_idx" ON "RoomParticipant" ("roomId", "lastReadAt");

CREATE INDEX IF NOT EXISTS "Message_roomId_createdAt_idx" ON "Message" ("roomId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "Message_senderUserId_createdAt_idx" ON "Message" ("senderUserId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "Message_roomId_type_createdAt_idx" ON "Message" ("roomId", "type", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "MessageRead_userId_readAt_idx" ON "MessageRead" ("userId", "readAt" DESC);
CREATE INDEX IF NOT EXISTS "MessageRead_messageId_idx" ON "MessageRead" ("messageId");

CREATE INDEX IF NOT EXISTS "MessageAttachment_messageId_idx" ON "MessageAttachment" ("messageId");
CREATE INDEX IF NOT EXISTS "MessageAttachment_uploadedByUserId_createdAt_idx" ON "MessageAttachment" ("uploadedByUserId", "createdAt" DESC);
