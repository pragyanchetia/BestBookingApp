import { CookieOptions, NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import mongoose from "mongoose";

declare global {
    namespace Express {
        interface Request {
            userId: string;
        }
    }
}

export const getAuthCookieOptions = (isClearing = false): CookieOptions => {
    const isProduction = process.env.NODE_ENV === "production";
    const sameSiteEnv = process.env.COOKIE_SAME_SITE as
        | "lax"
        | "strict"
        | "none"
        | undefined;

    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: sameSiteEnv || "lax",
        path: "/",
        ...(isClearing ? { expires: new Date(0) } : { maxAge: 86400000 }),
    };
};

const verifyToken = (req: Request, res: Response, next: NextFunction) => {
    const token = req.cookies["auth_token"];

    if (!token || typeof token !== "string") {
        return res.status(401).json({ message: "Unauthorized" });
    }

    const secret = process.env.JWT_SECRET_KEY;
    if (!secret) {
        console.error("CRITICAL: JWT_SECRET_KEY is not configured");
        return res.status(500).json({ message: "Server configuration error" });
    }

    try {
        const decoded = jwt.verify(token, secret);
        if (
            typeof decoded !== "object" ||
            decoded === null ||
            typeof (decoded as JwtPayload).userId !== "string" ||
            !mongoose.Types.ObjectId.isValid((decoded as JwtPayload).userId)
        ) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        req.userId = (decoded as JwtPayload).userId;
        next();
    } catch (_error) {
        return res.status(401).json({ message: "Unauthorized" });
    }
};

export default verifyToken;
