import express from "express";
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
import { testConnection } from "./controllers/testController.js";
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

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: Number(process.env.AUTH_RATE_LIMIT_MAX || 20),
    message: "Too many authentication attempts. Please try again later.",
});

app.use(
  cors({
        origin: (origin, callback) => {
            // Allow same-origin server calls and non-browser clients that omit Origin.
            if (!origin || allowedOrigins.includes(origin)) {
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

app.use("/auth", authLimiter, authRoutes);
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

const server = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

export default server;

//handle unhandled promise rejections
process.on("unhandledRejection", async (error) => {
    console.log(`Error: ${error.message}`);
    server.close(async () => {
        await disconnectDb();
        process.exit(1);
    });
});

//handle uncaught exceptions
process.on("uncaughtException", async (error) => {
    console.log(`Error: ${error.message}`);
    server.close(async () => {
        await disconnectDb();
        process.exit(1);
    });
});

//handle uncaught exceptions
process.on("SIGINT", async (error) => {
    console.log("SIGINT signal received. Shutting down gracefully");
    server.close(async () => {
        await disconnectDb();
        process.exit(0);
    });
});
