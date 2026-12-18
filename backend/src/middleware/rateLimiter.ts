import { NextFunction, Request, Response } from "express";

interface RateLimitOptions {
    windowMs: number;
    max: number;
    message?: string;
}

interface ClientRecord {
    count: number;
    resetTime: number;
}

export const createRateLimiter = ({
    windowMs,
    max,
    message = "Too many requests, please try again later.",
}: RateLimitOptions) => {
    const clients = new Map<string, ClientRecord>();

    // Periodically clean up expired entries to prevent memory growth
    const cleanupInterval = setInterval(() => {
        const now = Date.now();
        for (const [key, record] of clients.entries()) {
            if (record.resetTime <= now) {
                clients.delete(key);
            }
        }
    }, Math.max(windowMs, 60000));

    if (typeof cleanupInterval.unref === "function") {
        cleanupInterval.unref();
    }

    return (req: Request, res: Response, next: NextFunction) => {
        const clientIp =
            (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
            req.ip ||
            req.socket.remoteAddress ||
            "unknown";

        const now = Date.now();
        const record = clients.get(clientIp);

        if (!record || record.resetTime <= now) {
            clients.set(clientIp, {
                count: 1,
                resetTime: now + windowMs,
            });
            return next();
        }

        record.count += 1;

        if (record.count > max) {
            const retryAfterSeconds = Math.ceil((record.resetTime - now) / 1000);
            res.setHeader("Retry-After", String(retryAfterSeconds));
            return res.status(429).json({ message });
        }

        next();
    };
};

