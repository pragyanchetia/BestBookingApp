import { NextFunction, Request, Response } from "express";
import multer from "multer";
import mongoose from "mongoose";

export class AppError extends Error {
    public statusCode: number;
    public isOperational: boolean;

    constructor(message: string, statusCode = 400) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Object.setPrototypeOf(this, AppError.prototype);
    }
}

export const errorHandler = (
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction
) => {
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({ message: err.message });
    }

    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
                message: "File size exceeds the 5MB limit",
            });
        }
        if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
            return res.status(400).json({
                message: "Maximum of 6 image files allowed",
            });
        }
        return res.status(400).json({ message: err.message });
    }

    if (err instanceof mongoose.Error.ValidationError) {
        const messages = Object.values(err.errors).map((e) => e.message);
        return res.status(400).json({
            message: messages.join(", ") || "Database validation failed",
        });
    }

    if (err instanceof mongoose.Error.CastError) {
        return res.status(400).json({
            message: "Invalid resource identifier",
        });
    }

    if (
        typeof err === "object" &&
        err !== null &&
        "code" in err &&
        (err as { code?: number }).code === 11000
    ) {
        return res.status(400).json({
            message: "Duplicate value violates unique constraint",
        });
    }

    if (err instanceof Error && err.message.startsWith("Unsupported image format")) {
        return res.status(400).json({ message: err.message });
    }

    if (process.env.NODE_ENV !== "production") {
        console.error("Unhandled error:", err);
    } else {
        console.error(
            "Unhandled error:",
            err instanceof Error ? err.message : "Unknown error"
        );
    }

    return res.status(500).json({ message: "Something went wrong" });
};

