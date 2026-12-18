import { NextFunction, Request, Response } from "express";

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function sanitizeValue(value: unknown): unknown {
    if (Array.isArray(value)) {
        return value.map(sanitizeValue);
    }

    if (value !== null && typeof value === "object" && !(value instanceof Date) && !Buffer.isBuffer(value)) {
        const sanitizedObj: Record<string, unknown> = {};
        for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
            // Strip MongoDB operators ($gt, $ne, $where, etc.) and prototype pollution keys
            if (key.startsWith("$") || key.includes(".") || DANGEROUS_KEYS.has(key)) {
                continue;
            }
            sanitizedObj[key] = sanitizeValue(val);
        }
        return sanitizedObj;
    }

    return value;
}

export const sanitizeRequest = (req: Request, _res: Response, next: NextFunction) => {
    if (req.body && typeof req.body === "object") {
        req.body = sanitizeValue(req.body);
    }
    if (req.query && typeof req.query === "object") {
        req.query = sanitizeValue(req.query) as Request["query"];
    }
    if (req.params && typeof req.params === "object") {
        req.params = sanitizeValue(req.params) as Request["params"];
    }
    next();
};

export const securityHeaders = (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("X-Permitted-Cross-Domain-Policies", "none");
    next();
};

export const escapeRegex = (input: string): string => {
    return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

