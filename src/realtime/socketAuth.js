import jwt from "jsonwebtoken";
import { prisma } from "../config/db.js";

const extractCookieToken = (cookieHeader) => {
  if (!cookieHeader || typeof cookieHeader !== "string") {
    return null;
  }

  const cookiePairs = cookieHeader.split(";");
  for (const pair of cookiePairs) {
    const [rawName, ...rest] = pair.trim().split("=");
    if (rawName === "jwt") {
      const value = rest.join("=").trim();
      if (value) {
        return decodeURIComponent(value);
      }
    }
  }

  return null;
};

const extractToken = (socket) => {
  const authToken = socket.handshake?.auth?.token;
  if (typeof authToken === "string" && authToken.trim().length > 0) {
    return authToken.startsWith("Bearer ") ? authToken.slice(7) : authToken;
  }

  const authorizationHeader = socket.handshake?.headers?.authorization;
  if (typeof authorizationHeader === "string" && authorizationHeader.startsWith("Bearer ")) {
    return authorizationHeader.slice(7);
  }

  const cookieHeader = socket.handshake?.headers?.cookie;
  const cookieToken = extractCookieToken(cookieHeader);
  if (cookieToken) {
    return cookieToken;
  }

  return null;
};

export const socketAuthMiddleware = async (socket, next) => {
  try {
    const token = extractToken(socket);

    if (!token) {
      return next(new Error("Unauthorized: Missing socket token"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        role: true,
        firstName: true,
        lastName: true,
      },
    });

    if (!user) {
      return next(new Error("Unauthorized: Invalid user"));
    }

    socket.data.user = user;
    return next();
  } catch (error) {
    return next(new Error("Unauthorized: Invalid socket token"));
  }
};
