import express from "express";
import { vi } from "vitest";

const makeDefaultControllers = () => ({
  getNotifications: vi.fn((req, res) =>
    res.status(200).json({ success: true, data: [] })
  ),
  markAllAsRead: vi.fn((req, res) =>
    res.status(200).json({ success: true, updatedCount: 0 })
  ),
  markAsRead: vi.fn((req, res) =>
    res.status(200).json({ success: true })
  ),
});

export const createNotificationTestApp = async (options = {}) => {
  const {
    controllerOverrides = {},
    requireAuthForProtectedRoutes = true,
  } = options;

  vi.resetModules();

  const controllers = {
    ...makeDefaultControllers(),
    ...controllerOverrides,
  };

  vi.doMock("../../src/controllers/notificationController.js", () => controllers);

  vi.doMock("../../src/middleware/authMiddleware.js", () => ({
    authMiddleware: (req, res, next) => {
      if (!requireAuthForProtectedRoutes) {
        req.user = { id: "user-1", role: "INTERN" };
        return next();
      }

      const authHeader = req.headers.authorization;
      if (authHeader === "Bearer test-token") {
        req.user = { id: "user-1", role: "INTERN" };
        return next();
      }

      return res.status(401).json({ message: "1. No token provided" });
    },
  }));

  const notificationRoutes = (await import("../../src/routes/notificationRoutes.js")).default;

  const app = express();
  app.use(express.json());
  app.use("/api/notifications", notificationRoutes);
  app.use((err, req, res, next) => {
    const status = err?.statusCode || 500;
    res.status(status).json({ success: false, message: err?.message || "Internal server error" });
  });

  return { app, controllers };
};
