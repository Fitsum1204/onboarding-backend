import express from "express";
import http from "http";
import cookieParser from "cookie-parser";
//import moviesRoute from "./routes/moviesRoute.js";
import { connectDb, disconnectDb } from "./config/db.js";
import { config } from "dotenv";
import authRoutes from "./routes/authRoutes.js";
import internRoutes from "./routes/internRoutes.js";
import trackRoutes from "./routes/trackRoutes.js";
import submissionRoutes from "./routes/submissionRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import notificationRoutes from "./routes/notificationRoutes.js";
import documentationRoutes from "./routes/documentationRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import techStackRoutes from "./routes/techStackRoutes.js";
import customTrackRoutes from "./routes/customTrackRoutes.js";
import jobMarketRoutes from "./routes/jobMarketRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import { initSocketServer } from "./realtime/socketServer.js";
import { testConnection } from "./controllers/testController.js";
import {
    startReadinessSnapshotScheduler,
    stopReadinessSnapshotScheduler,
} from "./services/readinessService.js";
config()
connectDb();

const app = express();
app.disable("x-powered-by");

const PORT = Number(process.env.PORT || 5000);
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

// 1. Basic security headers
app.use(helmet());

// 2. Global Rate Limiter (Prevent Brute Force)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per window
  message: "Too many requests from this IP, please try again later."
});
app.use("/api/", limiter);

app.use(
  cors({
        origin: (origin, callback) => {
            const isLocalDevOrigin =
                typeof origin === "string" &&
                process.env.NODE_ENV !== "production" &&
                (/^http:\/\/localhost:\d+$/i.test(origin) ||
                    /^http:\/\/127\.0\.0\.1:\d+$/i.test(origin));

            // Allow same-origin server calls and non-browser clients that omit Origin.
            if (!origin || allowedOrigins.includes(origin) || isLocalDevOrigin) {
                return callback(null, true);
            }

            return callback(new Error("Origin not allowed by CORS"));
        },
    credentials: true,
  })
);
app.use(express.json({ limit: process.env.REQUEST_SIZE_LIMIT || "1mb" }));
app.use(
    express.urlencoded({
        extended: true,
        limit: process.env.REQUEST_SIZE_LIMIT || "1mb",
    })
);
app.use(cookieParser());

app.use("/auth", authRoutes);
app.use("/api/interns", internRoutes);
app.use("/api/tracks", trackRoutes);
app.use("/api/submissions", submissionRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api", documentationRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/tech-stack", techStackRoutes);
app.use("/api/custom-tracks", customTrackRoutes);
app.use("/api/job-market", jobMarketRoutes);
app.use("/api/chat", chatRoutes);

// Test endpoint for debugging
app.get("/api/test", testConnection);

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found",
    });
});

app.use((err, req, res, next) => {
    const isCorsError = err?.message === "Origin not allowed by CORS";
    const statusCode = isCorsError ? 403 : err?.statusCode || 500;

    console.error("Unhandled error:", err);
    res.status(statusCode).json({
        success: false,
        message: isCorsError ? err.message : "Internal server error",
    });
});

const httpServer = http.createServer(app);

initSocketServer({
    httpServer,
    allowedOrigins,
});

const server = httpServer.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    startReadinessSnapshotScheduler();
});

export default server;

//handle unhandled promise rejections
process.on("unhandledRejection", async (error) => {
    console.log(`Error: ${error.message}`);
    stopReadinessSnapshotScheduler();
    server.close(async () => {
        await disconnectDb();
        process.exit(1);
    });
});

//handle uncaught exceptions
process.on("uncaughtException", async (error) => {
    console.log(`Error: ${error.message}`);
    stopReadinessSnapshotScheduler();
    server.close(async () => {
        await disconnectDb();
        process.exit(1);
    });
});

//handle uncaught exceptions
process.on("SIGINT", async (error) => {
    console.log("SIGINT signal received. Shutting down gracefully");
    stopReadinessSnapshotScheduler();
    server.close(async () => {
        await disconnectDb();
        process.exit(0);
    });
});
