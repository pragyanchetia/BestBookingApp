import express, { Request, Response } from "express";
import { check, validationResult } from "express-validator";
import User from "../models/user";
import Hotel from "../models/hotel";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import verifyToken, { getAuthCookieOptions } from "../middleware/auth";

const router = express.Router();

router.post(
    "/login",
    [
        check("email", "Email is required").isEmail(),
        check(
            "password",
            "Password with 6 or more characters required"
        ).isLength({
            min: 6,
            max: 128,
        }),
    ],
    async (req: Request, res: Response) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: errors.array()[0]?.msg || "Invalid credentials",
                errors: errors.array(),
            });
        }

        const email = String(req.body.email).trim().toLowerCase();
        const password = String(req.body.password);

        try {
            const user = await User.findOne({ email });
            if (!user) {
                return res.status(400).json({ message: "Wrong Credentials" });
            }

            const isMatched = await bcrypt.compare(password, user.password);

            if (!isMatched) {
                return res.status(400).json({ message: "Wrong Credentials" });
            }

            let role = user.role || "user";
            if (role !== "owner") {
                const ownsHotel = await Hotel.exists({
                    userId: String(user._id),
                });
                if (ownsHotel) {
                    role = "owner";
                    user.role = "owner";
                    await user.save();
                }
            }

            const token = jwt.sign(
                { userId: user.id, role },
                process.env.JWT_SECRET_KEY as string,
                {
                    expiresIn: "1d",
                }
            );

            res.cookie("auth_token", token, getAuthCookieOptions());

            return res.status(200).json({ userId: user._id, role });
        } catch (_error) {
            return res.status(500).json({ message: "Something went wrong" });
        }
    }
);

router.get(
    "/validate-token",
    verifyToken,
    async (req: Request, res: Response) => {
        try {
            const user = await User.findById(req.userId).select("role");
            let role = user?.role || "user";
            if (role !== "owner") {
                const ownsHotel = await Hotel.exists({ userId: req.userId });
                if (ownsHotel) {
                    role = "owner";
                }
            }
            return res.status(200).send({ userId: req.userId, role });
        } catch (_err) {
            return res.status(200).send({ userId: req.userId, role: "user" });
        }
    }
);

router.post("/logout", (_req: Request, res: Response) => {
    res.cookie("auth_token", "", getAuthCookieOptions(true));
    return res.status(200).send({ message: "Signed out" });
});

export default router;
