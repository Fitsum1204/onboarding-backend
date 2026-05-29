import { prisma } from './src/config/db.js';
const tables = await prisma.$queryRawUnsafe(
  "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('ChatRoom','RoomParticipant','Message','MessageRead','MessageAttachment') ORDER BY table_name"
);
console.log('Chat tables found:', tables.map(t => t.table_name).join(', '));
await prisma.$disconnect();
