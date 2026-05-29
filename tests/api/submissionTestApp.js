import express from "express";
import { vi } from "vitest";

const makeDefaultControllers = () => ({
  submitTask: vi.fn((req, res) =>
    res.status(201).json({ success: true, message: "Task submitted", data: { id: "sub-1" } })
  ),
  updateSubmission: vi.fn((req, res) =>
    res.status(200).json({ success: true, message: "Submission updated", data: { id: "sub-1" } })
  ),
  getMySubmissions: vi.fn((req, res) =>
    res.status(200).json({ success: true, message: "Submissions loaded", data: [] })
  ),
  reviewSubmission: vi.fn((req, res) =>
    res.status(200).json({ success: true, message: "Submission reviewed", data: { id: "sub-1" } })
  ),
});

export const createSubmissionTestApp = async (options = {}) => {
  const {
    controllerOverrides = {},
    requireAuthForProtectedRoutes = true,
  } = options;

  vi.resetModules();

  const controllers = {
    ...makeDefaultControllers(),
    ...controllerOverrides,
  };

  vi.doMock("../../src/controllers/submissionController.js", () => controllers);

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

  const submissionRoutes = (await import("../../src/routes/submissionRoutes.js")).default;

  const app = express();
  app.use(express.json());
  app.use("/api/submissions", submissionRoutes);
  app.use((err, req, res, next) => {
    const status = err?.statusCode || 500;
    res.status(status).json({ success: false, message: err?.message || "Internal server error" });
  });

  return { app, controllers };
};
