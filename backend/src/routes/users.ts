import express, { Request, Response } from "express";
import multer from "multer";
import cloudinary from "cloudinary";
import User from "../models/user";
import Hotel from "../models/hotel";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { body, check, validationResult } from "express-validator";
import verifyToken, { getAuthCookieOptions } from "../middleware/auth";
import { normalizeStringArray } from "./my-hotels";

const router = express.Router();

const ALLOWED_IMAGE_MIME_TYPES = new Set([
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/avif",
]);

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 6,
    },
    fileFilter: (_req, file, cb) => {
        if (ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype.toLowerCase())) {
            cb(null, true);
        } else {
            cb(
                new Error(
                    "Unsupported image format. Allowed formats: JPEG, PNG, WebP, AVIF"
                )
            );
        }
    },
});

async function uploadOwnerHotelImages(imageFiles: Express.Multer.File[]) {
    const uploadPromises = imageFiles.map(async (image) => {
        const b64 = Buffer.from(image.buffer).toString("base64");
        const dataURI = "data:" + image.mimetype + ";base64," + b64;
        const res = await cloudinary.v2.uploader.upload(dataURI);
        return res.secure_url || res.url;
    });
    return Promise.all(uploadPromises);
}

router.get("/me", verifyToken, async (req: Request, res: Response) => {
    const userId = req.userId;

    try {
        const user = await User.findById(userId).select("-password");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const userObj = user.toObject();
        if (userObj.role !== "owner") {
            const hasHotels = await Hotel.exists({ userId: String(user._id) });
            if (hasHotels) {
                userObj.role = "owner";
            } else {
                userObj.role = "user";
            }
        }

        return res.json(userObj);
    } catch (_error) {
        return res.status(500).json({ message: "Something went wrong" });
    }
});

router.put(
    "/me",
    verifyToken,
    [
        check("firstName", "First name is required")
            .optional()
            .isString()
            .trim()
            .notEmpty()
            .isLength({ max: 100 }),
        check("lastName", "Last name is required")
            .optional()
            .isString()
            .trim()
            .notEmpty()
            .isLength({ max: 100 }),
        check("phone").optional().isString().trim().isLength({ max: 30 }),
        check("companyName")
            .optional()
            .isString()
            .trim()
            .isLength({ max: 150 }),
        check("newPassword")
            .optional()
            .isString()
            .isLength({ min: 6, max: 128 })
            .withMessage("New password must be at least 6 characters"),
    ],
    async (req: Request, res: Response) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: errors.array()[0]?.msg || "Invalid input",
                errors: errors.array(),
            });
        }

        try {
            const user = await User.findById(req.userId);
            if (!user) {
                return res.status(404).json({ message: "User not found" });
            }

            const {
                firstName,
                lastName,
                phone,
                companyName,
                currentPassword,
                newPassword,
            } = req.body;

            if (typeof firstName === "string" && firstName.trim()) {
                user.firstName = firstName.trim();
            }
            if (typeof lastName === "string" && lastName.trim()) {
                user.lastName = lastName.trim();
            }
            if (typeof phone === "string") {
                user.phone = phone.trim();
            }
            if (typeof companyName === "string") {
                user.companyName = companyName.trim();
            }

            if (newPassword) {
                if (!currentPassword || typeof currentPassword !== "string") {
                    return res.status(400).json({
                        message:
                            "Current password is required to set a new password",
                    });
                }
                const isPasswordValid = await bcrypt.compare(
                    currentPassword,
                    user.password
                );
                if (!isPasswordValid) {
                    return res.status(400).json({
                        message: "Current password is incorrect",
                    });
                }
                user.password = newPassword;
            }

            await user.save();

            const updatedUser = await User.findById(req.userId).select(
                "-password"
            );
            return res.status(200).json(updatedUser);
        } catch (_error) {
            return res.status(500).json({ message: "Something went wrong" });
        }
    }
);

// Normal User Registration (Guest)
router.post(
    "/register",
    [
        check("firstName", "First name is required")
            .isString()
            .trim()
            .notEmpty()
            .isLength({ max: 100 }),
        check("lastName", "Last name is required")
            .isString()
            .trim()
            .notEmpty()
            .isLength({ max: 100 }),
        check("email", "Email is required")
            .isEmail()
            .normalizeEmail({ gmail_remove_dots: false }),
        check(
            "password",
            "Password must contain 6 or more characters"
        ).isLength({ min: 6, max: 128 }),
    ],
    async (req: Request, res: Response) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: errors.array()[0]?.msg || "Validation failed",
                errors: errors.array(),
            });
        }

        try {
            const normalizedEmail = String(req.body.email).trim().toLowerCase();
            const firstName = String(req.body.firstName).trim();
            const lastName = String(req.body.lastName).trim();
            const password = String(req.body.password);
            const phone = req.body.phone ? String(req.body.phone).trim() : "";

            const existingUser = await User.findOne({ email: normalizedEmail });
            if (existingUser) {
                return res.status(400).json({
                    message: "User already exists",
                });
            }

            const user = new User({
                firstName,
                lastName,
                email: normalizedEmail,
                password,
                phone,
                role: "user",
            });
            await user.save();

            const token = jwt.sign(
                { userId: user.id, role: "user" },
                process.env.JWT_SECRET_KEY as string,
                {
                    expiresIn: "1d",
                }
            );

            res.cookie("auth_token", token, getAuthCookieOptions());

            return res.status(200).json({
                message: "User created successfully!",
                userId: user._id,
                role: "user",
            });
        } catch (error: unknown) {
            if (
                typeof error === "object" &&
                error !== null &&
                "code" in error &&
                (error as { code?: number }).code === 11000
            ) {
                return res.status(400).json({
                    message: "User already exists",
                });
            }
            return res.status(500).json({ message: "Something went wrong" });
        }
    }
);

// Hotel Owner Registration (Requires Owner Personal Info + First Hotel Info)
router.post(
    "/register-owner",
    upload.array("imageFiles", 6),
    [
        body("firstName")
            .isString()
            .trim()
            .notEmpty()
            .withMessage("First name is required"),
        body("lastName")
            .isString()
            .trim()
            .notEmpty()
            .withMessage("Last name is required"),
        body("email")
            .isEmail()
            .normalizeEmail({ gmail_remove_dots: false })
            .withMessage("Valid email is required"),
        body("password")
            .isLength({ min: 6, max: 128 })
            .withMessage("Password must contain 6 or more characters"),
        body("hotelName")
            .isString()
            .trim()
            .notEmpty()
            .withMessage("Hotel name is required for owner registration"),
        body("addressLine1")
            .isString()
            .trim()
            .notEmpty()
            .withMessage("Hotel street address (Line 1) is required"),
        body("city")
            .isString()
            .trim()
            .notEmpty()
            .withMessage("Hotel city is required"),
        body("state")
            .isString()
            .trim()
            .notEmpty()
            .withMessage("Hotel state/province is required"),
        body("country")
            .isString()
            .trim()
            .notEmpty()
            .withMessage("Hotel country is required"),
        body("pinCode")
            .isString()
            .trim()
            .notEmpty()
            .withMessage("Hotel PIN / ZIP code is required"),
        body("description")
            .isString()
            .trim()
            .notEmpty()
            .withMessage("Hotel description is required"),
        body("type")
            .isString()
            .trim()
            .notEmpty()
            .withMessage("Hotel type is required"),
        body("pricePerNight")
            .notEmpty()
            .isFloat({ min: 1 })
            .withMessage("Price per night must be a positive number"),
        body("adultCount")
            .notEmpty()
            .isInt({ min: 1 })
            .withMessage("Hotel adult capacity limit must be at least 1"),
        body("childCount")
            .notEmpty()
            .isInt({ min: 0 })
            .withMessage("Hotel child capacity limit must be 0 or more"),
        body("facilities")
            .custom((value) => normalizeStringArray(value).length > 0)
            .withMessage("Select at least one hotel facility"),
    ],
    async (req: Request, res: Response) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message:
                    errors.array()[0]?.msg ||
                    "Owner and hotel registration validation failed",
                errors: errors.array(),
            });
        }

        try {
            const normalizedEmail = String(req.body.email).trim().toLowerCase();
            const existingUser = await User.findOne({ email: normalizedEmail });
            if (existingUser) {
                return res.status(400).json({
                    message: "User with this email already exists",
                });
            }

            const imageFiles = (req.files as Express.Multer.File[]) || [];
            const existingUrls = normalizeStringArray(req.body.imageUrls);

            if (imageFiles.length === 0 && existingUrls.length === 0) {
                return res.status(400).json({
                    message:
                        "At least one hotel image is required to register as a hotel owner",
                });
            }

            if (imageFiles.length + existingUrls.length > 6) {
                return res.status(400).json({
                    message: "Total number of hotel images cannot exceed 6",
                });
            }

            const uploadedUrls =
                imageFiles.length > 0
                    ? await uploadOwnerHotelImages(imageFiles)
                    : [];

            const ownerUser = new User({
                firstName: String(req.body.firstName).trim(),
                lastName: String(req.body.lastName).trim(),
                email: normalizedEmail,
                password: String(req.body.password),
                role: "owner",
                phone: req.body.phone ? String(req.body.phone).trim() : "",
                companyName: req.body.companyName
                    ? String(req.body.companyName).trim()
                    : "",
            });
            await ownerUser.save();

            try {
                const facilities = normalizeStringArray(req.body.facilities);
                const firstHotel = new Hotel({
                    userId: String(ownerUser._id),
                    name: String(req.body.hotelName).trim(),
                    addressLine1: String(req.body.addressLine1).trim(),
                    city: String(req.body.city).trim(),
                    state: String(req.body.state).trim(),
                    country: String(req.body.country).trim(),
                    pinCode: String(req.body.pinCode).trim(),
                    description: String(req.body.description).trim(),
                    type: String(req.body.type).trim(),
                    pricePerNight: Number(req.body.pricePerNight),
                    adultCount: Number(req.body.adultCount),
                    childCount: Number(req.body.childCount),
                    starRating: 0,
                    ratingCount: 0,
                    ratings: [],
                    facilities,
                    imageUrls: [...uploadedUrls, ...existingUrls],
                    isAvailable: true,
                    totalRooms: req.body.totalRooms
                        ? Math.max(1, Number(req.body.totalRooms))
                        : 1,
                    lastUpdated: new Date(),
                    bookings: [],
                });
                await firstHotel.save();

                const token = jwt.sign(
                    { userId: ownerUser.id, role: "owner" },
                    process.env.JWT_SECRET_KEY as string,
                    {
                        expiresIn: "1d",
                    }
                );

                res.cookie("auth_token", token, getAuthCookieOptions());

                return res.status(200).json({
                    message:
                        "Owner account and first hotel created successfully!",
                    userId: ownerUser._id,
                    role: "owner",
                    hotelId: firstHotel._id,
                });
            } catch (hotelErr) {
                // Rollback user creation if first hotel creation fails
                await User.deleteOne({ _id: ownerUser._id });
                throw hotelErr;
            }
        } catch (error) {
            console.error("Error in owner registration:", error);
            return res.status(500).json({
                message: "Error completing owner registration",
            });
        }
    }
);

export default router;
