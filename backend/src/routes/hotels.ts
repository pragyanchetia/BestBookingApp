import express, { Request, Response } from "express";
import mongoose from "mongoose";
import Hotel from "../models/hotel";
import User from "../models/user";
import { BookingType, HotelSearchResponse, HotelType } from "../shared/types";
import { body, param, validationResult } from "express-validator";
import Stripe from "stripe";
import verifyToken from "../middleware/auth";
import { escapeRegex } from "../middleware/security";

const stripe = new Stripe(process.env.STRIPE_API_KEY as string);

const router = express.Router();

export const PLATFORM_FEE_RATE = 0.1; // 10% platform commission

export function computeRemainingCapacity(
    hotel: HotelType,
    checkIn?: Date,
    checkOut?: Date
): {
    availableAdults: number;
    availableChildren: number;
    bookedAdults: number;
    bookedChildren: number;
} {
    const now = new Date();
    const start =
        checkIn && !isNaN(checkIn.getTime()) ? checkIn.getTime() : now.getTime();
    const end =
        checkOut && !isNaN(checkOut.getTime()) && checkOut.getTime() > start
            ? checkOut.getTime()
            : start + 24 * 60 * 60 * 1000;

    let bookedAdults = 0;
    let bookedChildren = 0;

    for (const booking of hotel.bookings || []) {
        if (booking.status === "cancelled" || booking.status === "refunded") {
            continue;
        }
        const bStart = new Date(booking.checkIn).getTime();
        const bEnd = new Date(booking.checkOut).getTime();

        // Count active bookings that overlap with the target window
        if (bStart < end && bEnd > start) {
            bookedAdults += Number(booking.adultCount || 0);
            bookedChildren += Number(booking.childCount || 0);
        }
    }

    const availableAdults = Math.max(0, (hotel.adultCount || 0) - bookedAdults);
    const availableChildren = Math.max(
        0,
        (hotel.childCount || 0) - bookedChildren
    );

    return {
        availableAdults,
        availableChildren,
        bookedAdults,
        bookedChildren,
    };
}

function sanitizeHotelForPublic(
    hotelDoc: HotelType | mongoose.Document,
    checkIn?: Date,
    checkOut?: Date
): HotelType {
    const raw =
        typeof (hotelDoc as mongoose.Document).toObject === "function"
            ? (hotelDoc as mongoose.Document).toObject()
            : { ...hotelDoc };

    const capacity = computeRemainingCapacity(raw, checkIn, checkOut);

    // Redact guest PII from public hotel payloads while preserving date ranges & guest counts for availability
    const sanitizedBookings = Array.isArray(raw.bookings)
        ? raw.bookings
              .filter(
                  (b: BookingType) =>
                      b.status !== "cancelled" && b.status !== "refunded"
              )
              .map((b: BookingType) => ({
                  _id: b._id,
                  userId: "",
                  firstName: "",
                  lastName: "",
                  email: "",
                  adultCount: b.adultCount,
                  childCount: b.childCount,
                  checkIn: b.checkIn,
                  checkOut: b.checkOut,
                  totalCost: 0,
                  status: b.status || "confirmed",
              }))
        : [];

    return {
        ...raw,
        availableAdults: capacity.availableAdults,
        availableChildren: capacity.availableChildren,
        ratingCount: Array.isArray(raw.ratings)
            ? raw.ratings.length
            : raw.ratingCount || 0,
        bookings: sanitizedBookings,
    };
}

export function calculateNightsBetween(checkIn: Date, checkOut: Date): number {
    const diffMs = checkOut.getTime() - checkIn.getTime();
    if (diffMs <= 0) {
        return 0;
    }
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

// GET /api/hotels/search
router.get("/search", async (req: Request, res: Response) => {
    try {
        const query = constructSearchQuery(req.query);

        let sortOptions: Record<string, 1 | -1> = { lastUpdated: -1 };
        switch (req.query.sortOption) {
            case "starRating":
                sortOptions = { starRating: -1 };
                break;
            case "pricePerNightAsc":
                sortOptions = { pricePerNight: 1 };
                break;
            case "pricePerNightDesc":
                sortOptions = { pricePerNight: -1 };
                break;
        }

        const pageSize = 5;
        const parsedPage = parseInt(
            req.query.page ? req.query.page.toString() : "1",
            10
        );
        const pageNumber =
            !isNaN(parsedPage) && parsedPage > 0 ? parsedPage : 1;

        const checkInDate = req.query.checkIn
            ? new Date(String(req.query.checkIn))
            : undefined;
        const checkOutDate = req.query.checkOut
            ? new Date(String(req.query.checkOut))
            : undefined;

        const requestedAdults = req.query.adultCount
            ? Math.max(1, parseInt(String(req.query.adultCount), 10) || 1)
            : 1;
        const requestedChildren = req.query.childCount
            ? Math.max(0, parseInt(String(req.query.childCount), 10) || 0)
            : 0;

        const candidateHotels = await Hotel.find(query).sort(sortOptions);

        // Filter by remaining available guest capacity for the requested dates
        const availableHotels = candidateHotels
            .map((h) => sanitizeHotelForPublic(h, checkInDate, checkOutDate))
            .filter(
                (h) =>
                    (h.availableAdults ?? h.adultCount) >= requestedAdults &&
                    (h.availableChildren ?? h.childCount) >= requestedChildren
            );

        const total = availableHotels.length;
        const skip = (pageNumber - 1) * pageSize;
        const paginated = availableHotels.slice(skip, skip + pageSize);

        const response: HotelSearchResponse = {
            data: paginated,
            pagination: {
                total,
                page: pageNumber,
                pages: Math.ceil(total / pageSize),
            },
        };

        return res.json(response);
    } catch (error) {
        console.error("Error searching hotels:", error);
        return res.status(500).json({ message: "Something went wrong" });
    }
});

// GET /api/hotels
router.get("/", async (_req: Request, res: Response) => {
    try {
        const hotels = await Hotel.find({ isAvailable: { $ne: false } }).sort(
            "-lastUpdated"
        );
        return res.json(hotels.map((h) => sanitizeHotelForPublic(h)));
    } catch (error) {
        console.error("Error fetching hotels:", error);
        return res.status(500).json({ message: "Error fetching hotels" });
    }
});

export const constructSearchQuery = (queryParams: Record<string, unknown>) => {
    const constructedQuery: Record<string, unknown> = {
        isAvailable: { $ne: false },
    };

    if (
        typeof queryParams.destination === "string" &&
        queryParams.destination.trim() !== ""
    ) {
        const safePattern = escapeRegex(queryParams.destination.trim());
        const regex = new RegExp(safePattern, "i");
        constructedQuery.$or = [
            { city: regex },
            { state: regex },
            { country: regex },
            { name: regex },
            { addressLine1: regex },
            { pinCode: regex },
        ];
    }

    if (queryParams.adultCount !== undefined && queryParams.adultCount !== "") {
        const adultCount = parseInt(String(queryParams.adultCount), 10);
        if (!isNaN(adultCount) && adultCount > 0) {
            constructedQuery.adultCount = { $gte: adultCount };
        }
    }

    if (queryParams.childCount !== undefined && queryParams.childCount !== "") {
        const childCount = parseInt(String(queryParams.childCount), 10);
        if (!isNaN(childCount) && childCount >= 0) {
            constructedQuery.childCount = { $gte: childCount };
        }
    }

    if (queryParams.facilities) {
        const facilitiesList = (
            Array.isArray(queryParams.facilities)
                ? queryParams.facilities
                : [queryParams.facilities]
        )
            .map((f) => String(f).trim())
            .filter(Boolean);

        if (facilitiesList.length > 0) {
            constructedQuery.facilities = { $all: facilitiesList };
        }
    }

    if (queryParams.types) {
        const typesList = (
            Array.isArray(queryParams.types)
                ? queryParams.types
                : [queryParams.types]
        )
            .map((t) => String(t).trim())
            .filter(Boolean);

        if (typesList.length > 0) {
            constructedQuery.type = { $in: typesList };
        }
    }

    if (queryParams.stars) {
        const rawStars = Array.isArray(queryParams.stars)
            ? queryParams.stars
            : [queryParams.stars];
        const starRatings = rawStars
            .map((star) => parseInt(String(star), 10))
            .filter((n) => !isNaN(n) && n >= 1 && n <= 5);

        if (starRatings.length > 0) {
            // Support both exact integer star ratings and averaged user ratings (e.g., 4.5 matches 4 or 5 stars)
            const starConditions = starRatings.map((s) => ({
                starRating: { $gte: s - 0.5, $lte: s + 0.49 },
            }));
            constructedQuery.$and = [
                ...((constructedQuery.$and as unknown[]) || []),
                { $or: starConditions },
            ];
        }
    }

    if (queryParams.maxPrice !== undefined && queryParams.maxPrice !== "") {
        const maxPrice = Number(queryParams.maxPrice);
        if (!isNaN(maxPrice) && maxPrice > 0) {
            constructedQuery.pricePerNight = { $lte: maxPrice };
        }
    }

    return constructedQuery;
};

// GET /api/hotels/:id
router.get(
    "/:id",
    [param("id").notEmpty().withMessage("Hotel ID is required")],
    async (req: Request, res: Response) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: "Hotel ID is required",
                errors: errors.array(),
            });
        }

        const id = req.params.id.toString();
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid hotel ID" });
        }

        try {
            const hotel = await Hotel.findById(id);
            if (!hotel) {
                return res.status(404).json({ message: "Hotel not found" });
            }
            const checkIn = req.query.checkIn
                ? new Date(String(req.query.checkIn))
                : undefined;
            const checkOut = req.query.checkOut
                ? new Date(String(req.query.checkOut))
                : undefined;

            return res.json(sanitizeHotelForPublic(hotel, checkIn, checkOut));
        } catch (error) {
            console.error("Error fetching hotel:", error);
            return res.status(500).json({ message: "Error fetching hotel" });
        }
    }
);

// POST /api/hotels/:hotelId/ratings — Normal users rate a hotel (1..5 stars + optional comment)
router.post(
    "/:hotelId/ratings",
    verifyToken,
    [
        body("rating")
            .isFloat({ min: 1, max: 5 })
            .withMessage("Rating must be between 1 and 5 stars"),
        body("comment")
            .optional()
            .isString()
            .trim()
            .isLength({ max: 500 })
            .withMessage("Review comment cannot exceed 500 characters"),
    ],
    async (req: Request, res: Response) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: errors.array()[0]?.msg || "Invalid rating submission",
                errors: errors.array(),
            });
        }

        try {
            const { hotelId } = req.params;
            if (!mongoose.Types.ObjectId.isValid(hotelId)) {
                return res.status(400).json({ message: "Invalid hotel ID" });
            }

            const [hotel, user] = await Promise.all([
                Hotel.findById(hotelId),
                User.findById(req.userId).select("firstName lastName role"),
            ]);

            if (!hotel) {
                return res.status(404).json({ message: "Hotel not found" });
            }

            if (!user) {
                return res.status(404).json({ message: "User not found" });
            }

            if (hotel.userId === req.userId) {
                return res.status(403).json({
                    message: "Hotel owners cannot rate their own property",
                });
            }

            const numericRating = Math.round(Number(req.body.rating));
            const comment =
                typeof req.body.comment === "string"
                    ? req.body.comment.trim()
                    : "";

            const ratingsList = hotel.ratings || [];
            const existingIndex = ratingsList.findIndex(
                (r) => r.userId === req.userId
            );

            if (existingIndex >= 0) {
                ratingsList[existingIndex].rating = numericRating;
                ratingsList[existingIndex].comment = comment;
                ratingsList[existingIndex].firstName = user.firstName;
                ratingsList[existingIndex].lastName = user.lastName;
                ratingsList[existingIndex].createdAt = new Date();
            } else {
                ratingsList.push({
                    _id: new mongoose.Types.ObjectId().toString(),
                    userId: req.userId,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    rating: numericRating,
                    comment,
                    createdAt: new Date(),
                });
            }

            hotel.ratings = ratingsList;
            hotel.ratingCount = ratingsList.length;
            const totalScore = ratingsList.reduce(
                (sum, r) => sum + Number(r.rating || 0),
                0
            );
            hotel.starRating =
                ratingsList.length > 0
                    ? Number((totalScore / ratingsList.length).toFixed(1))
                    : 0;

            await hotel.save();

            return res.status(200).json({
                message: "Rating updated successfully!",
                starRating: hotel.starRating,
                ratingCount: hotel.ratingCount,
                hotel: sanitizeHotelForPublic(hotel),
            });
        } catch (error) {
            console.error("Error submitting hotel rating:", error);
            return res
                .status(500)
                .json({ message: "Error submitting rating" });
        }
    }
);

// POST /api/hotels/:hotelId/bookings/payment-intent
router.post(
    "/:hotelId/bookings/payment-intent",
    verifyToken,
    async (req: Request, res: Response) => {
        try {
            const { hotelId } = req.params;
            if (!mongoose.Types.ObjectId.isValid(hotelId)) {
                return res.status(400).json({ message: "Invalid hotel ID" });
            }

            const hotel = await Hotel.findById(hotelId);
            if (!hotel) {
                return res.status(404).json({ message: "Hotel not found" });
            }

            if (hotel.isAvailable === false) {
                return res.status(400).json({
                    message:
                        "This property is currently unavailable for new bookings",
                });
            }

            const {
                numberOfNights,
                checkIn,
                checkOut,
                adultCount,
                childCount,
            } = req.body;

            let nights = Number(numberOfNights);
            let checkInDate: Date | undefined;
            let checkOutDate: Date | undefined;

            if (checkIn && checkOut) {
                checkInDate = new Date(checkIn);
                checkOutDate = new Date(checkOut);
                if (
                    isNaN(checkInDate.getTime()) ||
                    isNaN(checkOutDate.getTime()) ||
                    checkOutDate <= checkInDate
                ) {
                    return res.status(400).json({
                        message: "Check-out date must be after check-in date",
                    });
                }

                const capacity = computeRemainingCapacity(
                    hotel,
                    checkInDate,
                    checkOutDate
                );

                const reqAdults = adultCount ? Number(adultCount) : 1;
                const reqChildren = childCount ? Number(childCount) : 0;

                if (capacity.availableAdults <= 0) {
                    return res.status(409).json({
                        message:
                            "Hotel has reached its maximum guest capacity for the selected dates",
                    });
                }

                if (
                    reqAdults > capacity.availableAdults ||
                    reqChildren > capacity.availableChildren
                ) {
                    return res.status(409).json({
                        message: `Insufficient remaining capacity for selected dates (${capacity.availableAdults} adult spots and ${capacity.availableChildren} child spots left)`,
                    });
                }

                nights = calculateNightsBetween(checkInDate, checkOutDate);
            }

            if (!Number.isFinite(nights) || nights < 1 || nights > 365) {
                return res.status(400).json({
                    message: "Number of nights must be between 1 and 365",
                });
            }

            nights = Math.ceil(nights);
            const totalCost = Number(
                (hotel.pricePerNight * nights).toFixed(2)
            );
            const amountInCents = Math.round(totalCost * 100);

            const paymentIntent = await stripe.paymentIntents.create({
                amount: amountInCents,
                currency: "usd",
                description: `Hotel booking for ${hotel.name} (${nights} night${nights > 1 ? "s" : ""})`,
                metadata: {
                    hotelId: String(hotel._id),
                    userId: String(req.userId),
                    numberOfNights: String(nights),
                    pricePerNight: String(hotel.pricePerNight),
                    ...(checkInDate
                        ? { checkIn: checkInDate.toISOString() }
                        : {}),
                    ...(checkOutDate
                        ? { checkOut: checkOutDate.toISOString() }
                        : {}),
                },
            });

            if (!paymentIntent.client_secret) {
                return res
                    .status(500)
                    .json({ message: "Error creating payment intent" });
            }

            const response = {
                paymentIntentId: paymentIntent.id,
                clientSecret: paymentIntent.client_secret.toString(),
                totalCost,
                numberOfNights: nights,
                pricePerNight: hotel.pricePerNight,
                currency: "usd",
            };

            return res.status(200).send(response);
        } catch (error) {
            console.error("Error creating payment intent:", error);
            return res
                .status(500)
                .json({ message: "Error creating payment intent" });
        }
    }
);

// POST /api/hotels/:hotelId/bookings
router.post(
    "/:hotelId/bookings",
    verifyToken,
    [
        body("paymentIntentId")
            .isString()
            .trim()
            .notEmpty()
            .withMessage("Payment Intent ID is required"),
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
        body("email").isEmail().withMessage("Valid email is required"),
        body("checkIn").notEmpty().withMessage("Check-in date is required"),
        body("checkOut").notEmpty().withMessage("Check-out date is required"),
        body("adultCount")
            .isInt({ min: 1 })
            .withMessage("At least 1 adult is required"),
        body("childCount")
            .isInt({ min: 0 })
            .withMessage("Child count cannot be negative"),
    ],
    async (req: Request, res: Response) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: errors.array()[0]?.msg || "Invalid booking details",
                errors: errors.array(),
            });
        }

        try {
            const { hotelId } = req.params;
            if (!mongoose.Types.ObjectId.isValid(hotelId)) {
                return res.status(400).json({ message: "Invalid hotel ID" });
            }

            const paymentIntentId = String(req.body.paymentIntentId).trim();
            const checkInDate = new Date(req.body.checkIn);
            const checkOutDate = new Date(req.body.checkOut);
            const adultCount = Number(req.body.adultCount);
            const childCount = Number(req.body.childCount);

            if (
                isNaN(checkInDate.getTime()) ||
                isNaN(checkOutDate.getTime()) ||
                checkOutDate <= checkInDate
            ) {
                return res.status(400).json({
                    message: "Check-out date must be after check-in date",
                });
            }

            const nights = calculateNightsBetween(checkInDate, checkOutDate);
            if (nights < 1 || nights > 365) {
                return res.status(400).json({
                    message: "Booking duration must be between 1 and 365 nights",
                });
            }

            // 1. Prevent duplicate payment processing across any hotel
            const existingPaymentHotel = await Hotel.findOne({
                "bookings.paymentIntentId": paymentIntentId,
            });
            if (existingPaymentHotel) {
                return res.status(409).json({
                    message:
                        "Duplicate booking: this payment has already been processed",
                });
            }

            // 2. Fetch hotel and check remaining guest capacity limit
            const hotel = await Hotel.findById(hotelId);
            if (!hotel) {
                return res.status(404).json({ message: "Hotel not found" });
            }

            if (hotel.isAvailable === false) {
                return res.status(400).json({
                    message: "This hotel is currently unavailable for booking",
                });
            }

            const capacity = computeRemainingCapacity(
                hotel,
                checkInDate,
                checkOutDate
            );

            if (
                adultCount > capacity.availableAdults ||
                childCount > capacity.availableChildren
            ) {
                return res.status(400).json({
                    message: `Guest count exceeds remaining hotel capacity (${capacity.availableAdults} adults, ${capacity.availableChildren} children available for these dates)`,
                });
            }

            // 3. Retrieve and verify PaymentIntent from Stripe
            const paymentIntent = await stripe.paymentIntents.retrieve(
                paymentIntentId
            );

            if (!paymentIntent) {
                return res
                    .status(400)
                    .json({ message: "Payment intent not found" });
            }

            if (
                paymentIntent.metadata.hotelId !== req.params.hotelId ||
                paymentIntent.metadata.userId !== req.userId
            ) {
                return res
                    .status(400)
                    .json({ message: "Payment intent mismatch" });
            }

            if (paymentIntent.status !== "succeeded") {
                return res.status(400).json({
                    message: `Payment intent not succeeded. Status: ${paymentIntent.status}`,
                });
            }

            if (paymentIntent.currency.toLowerCase() !== "usd") {
                return res.status(400).json({
                    message: `Payment currency mismatch. Expected USD, got ${paymentIntent.currency}`,
                });
            }

            const expectedTotalCost = Number(
                (hotel.pricePerNight * nights).toFixed(2)
            );
            const expectedAmountCents = Math.round(expectedTotalCost * 100);

            if (paymentIntent.amount !== expectedAmountCents) {
                return res.status(400).json({
                    message:
                        "Payment amount does not match calculated booking cost",
                });
            }

            const platformFee = Number(
                (expectedTotalCost * PLATFORM_FEE_RATE).toFixed(2)
            );
            const ownerEarnings = Number(
                (expectedTotalCost - platformFee).toFixed(2)
            );

            // Check if this booking completely fills the hotel's adult capacity right now
            const remainingAdultsAfterBooking = Math.max(
                0,
                capacity.availableAdults - adultCount
            );

            const newBooking: BookingType = {
                _id: new mongoose.Types.ObjectId().toString(),
                userId: req.userId,
                firstName: String(req.body.firstName).trim(),
                lastName: String(req.body.lastName).trim(),
                email: String(req.body.email).trim().toLowerCase(),
                phone: req.body.phone ? String(req.body.phone).trim() : "",
                adultCount,
                childCount,
                checkIn: checkInDate,
                checkOut: checkOutDate,
                numberOfNights: nights,
                totalCost: expectedTotalCost,
                paymentIntentId: paymentIntent.id,
                paymentStatus: "succeeded",
                status: "confirmed",
                currency: paymentIntent.currency.toLowerCase(),
                platformFee,
                ownerEarnings,
                refundAmount: 0,
                statusHistory: [
                    {
                        status: "confirmed",
                        changedAt: new Date(),
                        changedBy: req.userId,
                        note: "Booking created and payment verified",
                    },
                ],
                createdAt: new Date(),
            };

            const updatedHotel = await Hotel.findOneAndUpdate(
                {
                    _id: req.params.hotelId,
                    "bookings.paymentIntentId": { $ne: paymentIntent.id },
                },
                {
                    $push: { bookings: newBooking },
                },
                { new: true }
            );

            if (!updatedHotel) {
                return res.status(409).json({
                    message:
                        "Booking could not be saved or payment was already used",
                });
            }

            return res.status(200).json({
                message: "Booking confirmed",
                booking: newBooking,
                remainingAdults: remainingAdultsAfterBooking,
            });
        } catch (error) {
            console.error("Error creating booking:", error);
            return res.status(500).json({ message: "Something went wrong" });
        }
    }
);

export default router;
