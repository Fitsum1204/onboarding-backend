import express from "express";
import { vi } from "vitest";

const makeDefaultControllers = () => ({
  createTrack: vi.fn((req, res) =>
    res.status(201).json({ success: true, data: { id: "track-1" } })
  ),
  createModule: vi.fn((req, res) =>
    res.status(201).json({ success: true, data: { id: "module-1" } })
  ),
  createTask: vi.fn((req, res) =>
    res.status(201).json({ success: true, data: { id: "task-1" } })
  ),
  getTrackById: vi.fn((req, res) =>
    res.status(200).json({ success: true, data: { id: req.params.id } })
  ),
  getAllTracks: vi.fn((req, res) =>
    res.status(200).json({ success: true, data: [] })
  ),
});

export const createTrackTestApp = async (options = {}) => {
  const {
    controllerOverrides = {},
    requireAuthForProtectedRoutes = true,
  } = options;

  vi.resetModules();

  const controllers = {
    ...makeDefaultControllers(),
    ...controllerOverrides,
  };

  vi.doMock("../../src/controllers/trackController.js", () => controllers);

  vi.doMock("../../src/middleware/authMiddleware.js", () => ({
    authMiddleware: (req, res, next) => {
      if (!requireAuthForProtectedRoutes) {
        req.user = { id: "user-1", role: "INTERN" };
        return next();
      }

      const authHeader = req.headers.authorization;
      if (authHeader === "Bearer test-token") {
        const roleHeader = String(req.headers["x-user-role"] || "INTERN").toUpperCase();
        req.user = {
          id: "user-1",
          role: roleHeader === "ADMIN" ? "ADMIN" : "INTERN",
        };
        return next();
      }

      return res.status(401).json({ message: "1. No token provided" });
    },
    adminMiddleware: (req, res, next) => {
      if (req.user?.role !== "ADMIN") {
        return res.status(403).json({ message: "Forbidden" });
      }
      return next();
    },
  }));

  const trackRoutes = (await import("../../src/routes/trackRoutes.js")).default;

  const app = express();
  app.use(express.json());
  app.use("/api/tracks", trackRoutes);
  app.use((err, req, res, next) => {
    const status = err?.statusCode || 500;
    res.status(status).json({ success: false, message: err?.message || "Internal server error" });
  });

  return { app, controllers };
};
