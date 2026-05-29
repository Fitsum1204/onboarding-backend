import { Server } from "socket.io";
import { registerConnectionHandlers } from "./handlers/connectionHandler.js";
import { socketAuthMiddleware } from "./socketAuth.js";

let ioInstance = null;

export const initSocketServer = ({ httpServer, allowedOrigins }) => {
  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  io.use(socketAuthMiddleware);

  io.on("connection", (socket) => {
    registerConnectionHandlers({ io, socket });
  });

  ioInstance = io;
  return io;
};

export const getSocketServer = () => ioInstance;
