import mongoose from "mongoose";
import {
    BookingStatusHistoryEntry,
    BookingType,
    HotelRatingType,
    HotelType,
} from "../shared/types";

const statusHistorySchema = new mongoose.Schema<BookingStatusHistoryEntry>(
    {
        status: {
            type: String,
            enum: [
                "confirmed",
                "checked_in",
                "completed",
                "cancelled",
                "refunded",
            ],
            required: true,
        },
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: String, required: true },
        note: { type: String, trim: true },
    },
    { _id: false }
);

const bookingSchema = new mongoose.Schema<BookingType>({
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    adultCount: { type: Number, required: true, min: 1 },
    childCount: { type: Number, required: true, min: 0 },
    checkIn: { type: Date, required: true },
    checkOut: { type: Date, required: true },
    userId: { type: String, required: true },
    totalCost: { type: Number, required: true, min: 0 },
    numberOfNights: { type: Number, min: 1, default: 1 },
    paymentIntentId: { type: String, trim: true },
    paymentStatus: {
        type: String,
        enum: [
            "succeeded",
            "pending",
            "failed",
            "refunded",
            "partially_refunded",
        ],
        default: "succeeded",
    },
    status: {
        type: String,
        enum: [
            "confirmed",
            "checked_in",
            "completed",
            "cancelled",
            "refunded",
        ],
        default: "confirmed",
    },
    currency: { type: String, default: "usd", lowercase: true },
    platformFee: { type: Number, default: 0, min: 0 },
    ownerEarnings: { type: Number, default: 0, min: 0 },
    refundAmount: { type: Number, default: 0, min: 0 },
    refundId: { type: String, trim: true },
    refundReason: { type: String, trim: true },
    cancelledAt: { type: Date },
    cancelledBy: { type: String, enum: ["guest", "owner"] },
    statusHistory: { type: [statusHistorySchema], default: [] },
    createdAt: { type: Date, default: Date.now },
});

const ratingSchema = new mongoose.Schema<HotelRatingType>({
    userId: { type: String, required: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, default: "" },
    createdAt: { type: Date, default: Date.now },
});

const hotelSchema = new mongoose.Schema<HotelType>({
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    addressLine1: { type: String, trim: true, default: "" },
    city: { type: String, required: true, trim: true },
    state: { type: String, trim: true, default: "" },
    country: { type: String, required: true, trim: true },
    pinCode: { type: String, trim: true, default: "" },
    description: { type: String, required: true, trim: true },
    type: { type: String, required: true, trim: true },
    adultCount: { type: Number, required: true, min: 1 },
    childCount: { type: Number, required: true, min: 0 },
    facilities: [{ type: String, required: true, trim: true }],
    pricePerNight: { type: Number, required: true, min: 1 },
    starRating: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    ratings: { type: [ratingSchema], default: [] },
    imageUrls: [{ type: String, required: true }],
    lastUpdated: { type: Date, required: true, default: Date.now },
    isAvailable: { type: Boolean, default: true },
    totalRooms: { type: Number, default: 1, min: 1 },
    bookings: [bookingSchema],
});

// Indexes for search, ownership queries, booking lookups, and duplicate payment prevention
hotelSchema.index({ userId: 1, lastUpdated: -1 });
hotelSchema.index({ city: 1, state: 1, country: 1 });
hotelSchema.index({ pricePerNight: 1, starRating: -1 });
hotelSchema.index({ type: 1, starRating: -1 });
hotelSchema.index({ lastUpdated: -1 });
hotelSchema.index({ "bookings.userId": 1 });
hotelSchema.index({ "bookings.paymentIntentId": 1 }, { sparse: true });
hotelSchema.index({ "bookings.checkIn": 1, "bookings.checkOut": 1 });

const Hotel = mongoose.model<HotelType>("Hotel", hotelSchema);
export default Hotel;
