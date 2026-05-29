import cookieParser from "cookie-parser";
import express from "express";
import { vi } from "vitest";

const makeDefaultControllers = () => ({
  register: vi.fn((req, res) =>
    res.status(201).json({ success: true, message: "User registered", data: { user: { id: "user-1" } } })
  ),
  createAdminAccount: vi.fn((req, res) =>
    res.status(201).json({ success: true, message: "Admin created", data: { user: { id: "admin-1" } } })
  ),
  login: vi.fn((req, res) =>
    res.status(200).json({ success: true, message: "Login successful", data: { user: { id: "user-1" } } })
  ),
  logout: vi.fn((req, res) =>
    res.status(200).json({ success: true, message: "Logged out successfully" })
  ),
  refreshTokenHandler: vi.fn((req, res) =>
    res.status(200).json({ success: true, message: "Token refreshed" })
  ),
  getSessions: vi.fn((req, res) =>
    res.status(200).json({ success: true, message: "Sessions retrieved", data: { sessions: [] } })
  ),
  logoutAllDevices: vi.fn((req, res) =>
    res.status(200).json({ success: true, message: "Logged out from all other devices" })
  ),
  googleLogin: vi.fn((req, res) =>
    res.status(200).json({ status: "success", message: "Logged in with Google successfully" })
  ),
  verifyEmail: vi.fn((req, res) =>
    res.status(200).json({ success: true, message: "Email verified successfully" })
  ),
  forgotPassword: vi.fn((req, res) =>
    res.status(200).json({ success: true, message: "OTP sent to email" })
  ),
  resetPassword: vi.fn((req, res) =>
    res.status(200).json({ status: "success", message: "Password updated successfully" })
  ),
  setup2FA: vi.fn((req, res) =>
    res.status(200).json({ qrCodeImageUrl: "data:image/png;base64,abc", secret: "ABC123" })
  ),
  verifyAndEnable2FA: vi.fn((req, res) =>
    res.status(200).json({ message: "2FA enabled successfully" })
  ),
  login2FA: vi.fn((req, res) =>
    res.status(200).json({ status: "success", data: { user: { id: "user-1", role: "INTERN" } } })
  ),
  disable2FA: vi.fn((req, res) =>
    res.status(200).json({ message: "2FA has been disabled successfully" })
  ),
});

export const createAuthTestApp = async (options = {}) => {
  const {
    authRateLimitMax = 20,
    controllerOverrides = {},
    requireAuthForProtectedRoutes = true,
  } = options;

  process.env.AUTH_RATE_LIMIT_MAX = String(authRateLimitMax);

  vi.resetModules();

  const controllers = {
    ...makeDefaultControllers(),
    ...controllerOverrides,
  };

  vi.doMock("../../src/controllers/authController.js", () => controllers);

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

  const authRoutes = (await import("../../src/routes/authRoutes.js")).default;

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use("/auth", authRoutes);
  app.use((err, req, res, next) => {
    const status = err?.statusCode || 500;
    res.status(status).json({ success: false, message: err?.message || "Internal server error" });
  });

  return { app, controllers };
};
