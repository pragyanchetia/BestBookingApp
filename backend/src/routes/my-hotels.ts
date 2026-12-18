import express, { Request, Response } from "express";
import multer from "multer";
import cloudinary from "cloudinary";
import mongoose from "mongoose";
import Hotel from "../models/hotel";
import User from "../models/user";
import verifyToken from "../middleware/auth";
import { body, validationResult } from "express-validator";

const router = express.Router();

const ALLOWED_IMAGE_MIME_TYPES = new Set([
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/avif",
]);

const storage = multer.memoryStorage();

const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB per file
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

export function normalizeStringArray(input: unknown): string[] {
    if (!input) return [];
    if (Array.isArray(input)) {
        return input
            .map((item) => (typeof item === "string" ? item.trim() : ""))
            .filter((item) => item.length > 0);
    }
    if (typeof input === "string") {
        const trimmed = input.trim();
        return trimmed ? [trimmed] : [];
    }
    return [];
}

const hotelValidationRules = [
    body("name").isString().trim().notEmpty().withMessage("Name is required"),
    body("addressLine1")
        .optional()
        .isString()
        .trim(),
    body("city").isString().trim().notEmpty().withMessage("City is required"),
    body("state").optional().isString().trim(),
    body("country")
        .isString()
        .trim()
        .notEmpty()
        .withMessage("Country is required"),
    body("pinCode").optional().isString().trim(),
    body("description")
        .isString()
        .trim()
        .notEmpty()
        .withMessage("Description is required"),
    body("type")
        .isString()
        .trim()
        .notEmpty()
        .withMessage("Hotel Type is required"),
    body("pricePerNight")
        .notEmpty()
        .isFloat({ min: 1 })
        .withMessage("Price per night must be a positive number"),
    body("adultCount")
        .notEmpty()
        .isInt({ min: 1 })
        .withMessage("Maximum adult capacity limit must be at least 1"),
    body("childCount")
        .notEmpty()
        .isInt({ min: 0 })
        .withMessage("Maximum child capacity limit must be 0 or more"),
    body("facilities")
        .custom((value) => {
            const arr = normalizeStringArray(value);
            return arr.length > 0;
        })
        .withMessage("At least one facility is required"),
];

// POST /api/my-hotels
router.post(
    "/",
    verifyToken,
    upload.array("imageFiles", 6),
    hotelValidationRules,
    async (req: Request, res: Response) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: errors.array()[0]?.msg || "Validation failed",
                errors: errors.array(),
            });
        }

        try {
            const imageFiles = (req.files as Express.Multer.File[]) || [];
            const existingUrls = normalizeStringArray(req.body.imageUrls);

            if (imageFiles.length === 0 && existingUrls.length === 0) {
                return res.status(400).json({
                    message: "At least one hotel image is required",
                });
            }

            if (imageFiles.length + existingUrls.length > 6) {
                return res.status(400).json({
                    message: "Total number of images cannot exceed 6",
                });
            }

            const uploadedUrls =
                imageFiles.length > 0 ? await uploadImages(imageFiles) : [];
            const facilities = normalizeStringArray(req.body.facilities);

            const hotel = new Hotel({
                userId: req.userId,
                name: String(req.body.name).trim(),
                addressLine1: req.body.addressLine1
                    ? String(req.body.addressLine1).trim()
                    : "",
                city: String(req.body.city).trim(),
                state: req.body.state ? String(req.body.state).trim() : "",
                country: String(req.body.country).trim(),
                pinCode: req.body.pinCode
                    ? String(req.body.pinCode).trim()
                    : "",
                description: String(req.body.description).trim(),
                type: String(req.body.type).trim(),
                pricePerNight: Number(req.body.pricePerNight),
                starRating: 0,
                ratingCount: 0,
                ratings: [],
                adultCount: Number(req.body.adultCount),
                childCount: Number(req.body.childCount),
                facilities,
                imageUrls: [...uploadedUrls, ...existingUrls],
                isAvailable:
                    req.body.isAvailable !== undefined
                        ? String(req.body.isAvailable) !== "false"
                        : true,
                totalRooms: req.body.totalRooms
                    ? Math.max(1, Number(req.body.totalRooms))
                    : 1,
                lastUpdated: new Date(),
                bookings: [],
            });

            await hotel.save();
            await User.updateOne(
                { _id: req.userId },
                { $set: { role: "owner" } }
            );

            return res.status(201).send(hotel);
        } catch (error) {
            console.error("Error creating hotel:", error);
            return res
                .status(500)
                .send({ message: "Something went wrong. Server Error" });
        }
    }
);

// GET /api/my-hotels
router.get("/", verifyToken, async (req: Request, res: Response) => {
    try {
        const hotels = await Hotel.find({ userId: req.userId }).sort({
            lastUpdated: -1,
        });
        return res.json(hotels);
    } catch (_error) {
        return res.status(500).json({ message: "Error fetching hotels" });
    }
});

// GET /api/my-hotels/:id
router.get("/:id", verifyToken, async (req: Request, res: Response) => {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: "Invalid hotel ID" });
    }

    try {
        const hotel = await Hotel.findOne({
            _id: id,
            userId: req.userId,
        });
        if (!hotel) {
            return res.status(404).json({ message: "Hotel not found" });
        }
        return res.json(hotel);
    } catch (_error) {
        return res.status(500).json({ message: "Error fetching hotel" });
    }
});

// PUT /api/my-hotels/:hotelId
router.put(
    "/:hotelId",
    verifyToken,
    upload.array("imageFiles", 6),
    hotelValidationRules,
    async (req: Request, res: Response) => {
        const { hotelId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(hotelId)) {
            return res.status(400).json({ message: "Invalid hotel ID" });
        }

        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: errors.array()[0]?.msg || "Validation failed",
                errors: errors.array(),
            });
        }

        try {
            const hotel = await Hotel.findOne({
                _id: hotelId,
                userId: req.userId,
            });

            if (!hotel) {
                return res.status(404).json({ message: "Hotel not found" });
            }

            const files = (req.files as Express.Multer.File[]) || [];
            const retainedImageUrls = normalizeStringArray(req.body.imageUrls);

            if (files.length === 0 && retainedImageUrls.length === 0) {
                return res.status(400).json({
                    message: "At least one hotel image is required",
                });
            }

            if (files.length + retainedImageUrls.length > 6) {
                return res.status(400).json({
                    message: "Total number of images cannot exceed 6",
                });
            }

            const uploadedImageUrls =
                files.length > 0 ? await uploadImages(files) : [];

            hotel.name = String(req.body.name).trim();
            if (req.body.addressLine1 !== undefined) {
                hotel.addressLine1 = String(req.body.addressLine1).trim();
            }
            hotel.city = String(req.body.city).trim();
            if (req.body.state !== undefined) {
                hotel.state = String(req.body.state).trim();
            }
            hotel.country = String(req.body.country).trim();
            if (req.body.pinCode !== undefined) {
                hotel.pinCode = String(req.body.pinCode).trim();
            }
            hotel.description = String(req.body.description).trim();
            hotel.type = String(req.body.type).trim();
            hotel.pricePerNight = Number(req.body.pricePerNight);
            hotel.adultCount = Number(req.body.adultCount);
            hotel.childCount = Number(req.body.childCount);
            hotel.facilities = normalizeStringArray(req.body.facilities);
            hotel.imageUrls = [...uploadedImageUrls, ...retainedImageUrls];
            if (req.body.isAvailable !== undefined) {
                hotel.isAvailable = String(req.body.isAvailable) !== "false";
            }
            if (req.body.totalRooms !== undefined) {
                hotel.totalRooms = Math.max(1, Number(req.body.totalRooms));
            }
            hotel.lastUpdated = new Date();

            await hotel.save();
            return res.status(201).json(hotel);
        } catch (_error) {
            return res.status(500).json({ message: "Something went wrong" });
        }
    }
);

// PATCH /api/my-hotels/:hotelId/availability
router.patch(
    "/:hotelId/availability",
    verifyToken,
    async (req: Request, res: Response) => {
        const { hotelId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(hotelId)) {
            return res.status(400).json({ message: "Invalid hotel ID" });
        }

        try {
            const hotel = await Hotel.findOne({
                _id: hotelId,
                userId: req.userId,
            });

            if (!hotel) {
                return res.status(404).json({ message: "Hotel not found" });
            }

            if (typeof req.body.isAvailable === "boolean") {
                hotel.isAvailable = req.body.isAvailable;
            }
            if (
                req.body.pricePerNight !== undefined &&
                !isNaN(Number(req.body.pricePerNight)) &&
                Number(req.body.pricePerNight) >= 1
            ) {
                hotel.pricePerNight = Number(req.body.pricePerNight);
            }
            if (
                req.body.totalRooms !== undefined &&
                !isNaN(Number(req.body.totalRooms)) &&
                Number(req.body.totalRooms) >= 1
            ) {
                hotel.totalRooms = Math.floor(Number(req.body.totalRooms));
            }
            hotel.lastUpdated = new Date();

            await hotel.save();
            return res.status(200).json(hotel);
        } catch (_error) {
            return res
                .status(500)
                .json({ message: "Error updating property availability" });
        }
    }
);

// DELETE /api/my-hotels/:hotelId
router.delete(
    "/:hotelId",
    verifyToken,
    async (req: Request, res: Response) => {
        const { hotelId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(hotelId)) {
            return res.status(400).json({ message: "Invalid hotel ID" });
        }

        try {
            const hotel = await Hotel.findOne({
                _id: hotelId,
                userId: req.userId,
            });

            if (!hotel) {
                return res.status(404).json({ message: "Hotel not found" });
            }

            const now = new Date();
            const hasActiveUpcomingBookings = (hotel.bookings || []).some(
                (booking) =>
                    (booking.status === "confirmed" ||
                        booking.status === "checked_in" ||
                        !booking.status) &&
                    new Date(booking.checkOut) > now
            );

            if (hasActiveUpcomingBookings) {
                return res.status(400).json({
                    message:
                        "Cannot delete a hotel with active or upcoming bookings. Please cancel or complete active bookings first.",
                });
            }

            await Hotel.deleteOne({ _id: hotelId, userId: req.userId });
            return res.status(200).json({
                message: "Hotel deleted successfully",
                hotelId,
            });
        } catch (_error) {
            return res.status(500).json({ message: "Error deleting hotel" });
        }
    }
);

async function uploadImages(imageFiles: Express.Multer.File[]) {
    const uploadPromises = imageFiles.map(async (image) => {
        const b64 = Buffer.from(image.buffer).toString("base64");
        const dataURI = "data:" + image.mimetype + ";base64," + b64;
        const res = await cloudinary.v2.uploader.upload(dataURI);
        return res.secure_url || res.url;
    });

    const imageUrls = await Promise.all(uploadPromises);
    return imageUrls;
}

export default router;
