import cookieParser from "cookie-parser";
import express from "express";

import authRoutes from "../../src/routes/authRoutes.js";
import notificationRoutes from "../../src/routes/notificationRoutes.js";
import submissionRoutes from "../../src/routes/submissionRoutes.js";

export const createApiTestApp = () => {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: process.env.REQUEST_SIZE_LIMIT || "1mb" }));
  app.use(
    express.urlencoded({
      extended: true,
      limit: process.env.REQUEST_SIZE_LIMIT || "1mb",
    })
  );
  app.use(cookieParser());

  app.use("/auth", authRoutes);
  app.use("/api/submissions", submissionRoutes);
  app.use("/api/notifications", notificationRoutes);

  app.use((req, res) => {
    res.status(404).json({
      success: false,
      message: "Route not found",
    });
  });

  app.use((err, req, res, next) => {
    const statusCode = err?.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: err?.message || "Internal server error",
    });
  });

  return app;
};
