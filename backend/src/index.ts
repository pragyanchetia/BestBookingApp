import express, { Request, Response } from "express";
import cors from "cors";
import "dotenv/config";
import dns from "dns";
import mongoose from "mongoose";

// Ensure reliable DNS SRV/TXT resolution for mongodb+srv:// Atlas URIs on Windows/ISP routers
try {
    dns.setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1"]);
} catch (_err) {
    // Fallback to default system DNS servers
}
import userRoutes from "./routes/users";
import authRoutes from "./routes/auth";
import myHotelRoutes from "./routes/my-hotels";
import hotelRoutes from "./routes/hotels";
import myBookingsRoutes from "./routes/my-bookings";
import ownerDashboardRoutes from "./routes/owner-dashboard";

import cookieParser from "cookie-parser";
import path from "path";
import { v2 as cloudinary } from "cloudinary";
import { sanitizeRequest, securityHeaders } from "./middleware/security";
import { createRateLimiter } from "./middleware/rateLimiter";
import { errorHandler } from "./middleware/errorHandler";
import User from "./models/user";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function cleanupLegacyUserIndexes() {
    try {
        const indexes = await User.collection.indexes();
        const legacyUniqueFields = ["password_1", "firstName_1", "lastName_1"];
        for (const idx of indexes) {
            if (idx.name && legacyUniqueFields.includes(idx.name)) {
                await User.collection.dropIndex(idx.name);
            }
        }
    } catch (_err) {
        // Collection or index may not exist yet; safe to ignore
    }
}

if (process.env.MONGODB_CONNECTION_STRING) {
    mongoose
        .connect(process.env.MONGODB_CONNECTION_STRING as string)
        .then(() => {
            console.log("Connected to MongoDB successfully");
            cleanupLegacyUserIndexes();
        })
        .catch((err) => {
            console.error("MongoDB connection error:", err.message);
            if (err?.reason?.servers) {
                for (const [host, desc] of err.reason.servers.entries()) {
                    if (desc?.error) {
                        console.error(`  -> Shard ${host}: ${desc.error.message}`);
                    }
                }
            }
        });
}

export const app = express();

app.disable("x-powered-by");
app.use(securityHeaders);
app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(sanitizeRequest);

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
                callback(null, true);
            } else {
                callback(new Error("Not allowed by CORS"));
            }
        },
        credentials: true,
    })
);

const authRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === "test" ? 1000 : 60,
    message: "Too many authentication attempts, please try again later.",
});

const apiRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === "test" ? 5000 : 500,
    message: "Too many requests from this IP, please try again later.",
});

app.use(express.static(path.join(__dirname, "../../frontend/dist")));

app.use("/api/users", authRateLimiter, userRoutes);
app.use("/api/auth", authRateLimiter, authRoutes);
app.use("/api/my-hotels", apiRateLimiter, myHotelRoutes);
app.use("/api/hotels", apiRateLimiter, hotelRoutes);
app.use("/api/my-bookings", apiRateLimiter, myBookingsRoutes);
app.use("/api/owner", apiRateLimiter, ownerDashboardRoutes);

app.use("/api/*", (_req: Request, res: Response) => {
    res.status(404).json({ message: "API endpoint not found" });
});

app.get("*", (_req: Request, res: Response) => {
    res.sendFile(path.join(__dirname, "../../frontend/dist/index.html"));
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`server running on localhost:${PORT}`);
});

export default app;
