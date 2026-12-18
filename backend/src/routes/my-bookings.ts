import express, { Request, Response } from "express";
import mongoose from "mongoose";
import Stripe from "stripe";
import verifyToken from "../middleware/auth";
import Hotel from "../models/hotel";
import { HotelType } from "../shared/types";

const stripe = new Stripe(process.env.STRIPE_API_KEY as string);

const router = express.Router();

// GET /api/my-bookings
router.get("/", verifyToken, async (req: Request, res: Response) => {
    try {
        const hotels = await Hotel.find({
            bookings: { $elemMatch: { userId: req.userId } },
        });

        const results = hotels.map((hotel) => {
            const userBookings = hotel.bookings
                .filter((booking) => booking.userId === req.userId)
                .sort(
                    (a, b) =>
                        new Date(b.createdAt || b.checkIn).getTime() -
                        new Date(a.createdAt || a.checkIn).getTime()
                );

            const hotelWithUserBookings: HotelType = {
                ...hotel.toObject(),
                bookings: userBookings,
            };

            return hotelWithUserBookings;
        });

        return res.status(200).send(results);
    } catch (error) {
        console.error("Error fetching user bookings:", error);
        return res.status(500).json({ message: "Unable to fetch bookings" });
    }
});

// POST /api/my-bookings/:hotelId/:bookingId/cancel
router.post(
    "/:hotelId/:bookingId/cancel",
    verifyToken,
    async (req: Request, res: Response) => {
        try {
            const { hotelId, bookingId } = req.params;
            if (
                !mongoose.Types.ObjectId.isValid(hotelId) ||
                !mongoose.Types.ObjectId.isValid(bookingId)
            ) {
                return res.status(400).json({ message: "Invalid identifier" });
            }

            const hotel = await Hotel.findById(hotelId);
            if (!hotel) {
                return res.status(404).json({ message: "Hotel not found" });
            }

            const booking = hotel.bookings.find(
                (b) => String(b._id) === String(bookingId)
            );
            if (!booking || booking.userId !== req.userId) {
                return res.status(404).json({ message: "Booking not found" });
            }

            if (
                booking.status === "cancelled" ||
                booking.status === "refunded"
            ) {
                return res.status(400).json({
                    message: "Booking is already cancelled",
                });
            }

            if (booking.status === "completed" || booking.status === "checked_in") {
                return res.status(400).json({
                    message: `Cannot cancel a booking with status: ${booking.status}`,
                });
            }

            const now = new Date();
            if (new Date(booking.checkIn) <= now) {
                return res.status(400).json({
                    message:
                        "Cannot cancel a booking after check-in date has started",
                });
            }

            const reason =
                typeof req.body.reason === "string" && req.body.reason.trim()
                    ? req.body.reason.trim()
                    : "Cancelled by guest";

            let refundId: string | undefined;
            let refundAmount = 0;

            if (
                booking.paymentIntentId &&
                booking.paymentStatus === "succeeded"
            ) {
                try {
                    const refund = await stripe.refunds.create({
                        payment_intent: booking.paymentIntentId,
                    });
                    refundId = refund.id;
                    refundAmount = booking.totalCost;
                    booking.paymentStatus = "refunded";
                } catch (stripeErr) {
                    console.warn(
                        "Stripe refund warning during guest cancellation:",
                        stripeErr instanceof Error
                            ? stripeErr.message
                            : "Unknown error"
                    );
                    refundAmount = booking.totalCost;
                    booking.paymentStatus = "refunded";
                }
            }

            booking.status = "cancelled";
            booking.cancelledAt = now;
            booking.cancelledBy = "guest";
            booking.refundReason = reason;
            booking.refundAmount = refundAmount;
            if (refundId) {
                booking.refundId = refundId;
            }
            booking.ownerEarnings = 0;
            booking.platformFee = 0;
            booking.statusHistory = [
                ...(booking.statusHistory || []),
                {
                    status: "cancelled",
                    changedAt: now,
                    changedBy: req.userId,
                    note: reason,
                },
            ];

            await hotel.save();

            return res.status(200).json({
                message: "Booking cancelled successfully",
                booking,
            });
        } catch (error) {
            console.error("Error cancelling booking:", error);
            return res
                .status(500)
                .json({ message: "Error cancelling booking" });
        }
    }
);

export default router;
