import express, { Request, Response } from "express";
import mongoose from "mongoose";
import Stripe from "stripe";
import verifyToken from "../middleware/auth";
import Hotel from "../models/hotel";
import User from "../models/user";
import {
    BookingStatus,
    BookingType,
    HotelType,
    OwnerAnalyticsResponse,
    OwnerAnalyticsTimeSeriesPoint,
    OwnerBookingItem,
    OwnerBookingsResponse,
    OwnerDashboardOverviewResponse,
    OwnerFinancialSummary,
    OwnerMonthlyTrend,
    OwnerPropertyPerformance,
    OwnerTransactionItem,
    OwnerTransactionsResponse,
    PaymentStatus,
} from "../shared/types";
import {
    calculateNightsBetween,
    computeRemainingCapacity,
    PLATFORM_FEE_RATE,
} from "./hotels";

const stripe = new Stripe(process.env.STRIPE_API_KEY as string);

const router = express.Router();

const PAYOUT_LIMITATION_NOTICE =
    "Customer payments are processed into the platform Stripe account. Automated hotel-owner bank payouts require Stripe Connect onboarding (connected accounts & transfers), which is not yet active on this account. Net owner earnings shown below represent accrued platform balance owed to the property owner, not completed bank transfers.";

function computeBookingFinancials(booking: BookingType) {
    const gross = Number(booking.totalCost || 0);
    const status = booking.status || "confirmed";
    const paymentStatus: PaymentStatus =
        booking.paymentStatus ||
        (status === "cancelled" || status === "refunded"
            ? "refunded"
            : "succeeded");

    const isPaymentCollected =
        paymentStatus === "succeeded" ||
        paymentStatus === "refunded" ||
        paymentStatus === "partially_refunded";

    const customerPayment = isPaymentCollected ? gross : 0;

    let refundAmount = Number(booking.refundAmount || 0);
    if (
        (status === "cancelled" ||
            status === "refunded" ||
            paymentStatus === "refunded") &&
        refundAmount === 0 &&
        isPaymentCollected
    ) {
        refundAmount = gross;
    }

    const netRetained = Math.max(0, customerPayment - refundAmount);
    const platformFee =
        netRetained > 0
            ? Number((netRetained * PLATFORM_FEE_RATE).toFixed(2))
            : 0;
    const ownerEarnings = Number(
        Math.max(0, netRetained - platformFee).toFixed(2)
    );

    return {
        gross,
        customerPayment,
        refundAmount,
        platformFee,
        ownerEarnings,
        status,
        paymentStatus,
    };
}

function buildFinancialSummary(
    bookings: BookingType[],
    stripeConnectStatus: "not_connected" | "pending" | "connected" = "not_connected",
    stripeConnectAccountId?: string
): OwnerFinancialSummary {
    let grossBookingValue = 0;
    let customerPaymentsTotal = 0;
    let successfulPaymentsCount = 0;
    let refundTotals = 0;
    let refundCount = 0;
    let platformFeesTotal = 0;
    let ownerEarningsTotal = 0;

    for (const booking of bookings) {
        const fin = computeBookingFinancials(booking);
        grossBookingValue += fin.gross;
        if (fin.customerPayment > 0) {
            customerPaymentsTotal += fin.customerPayment;
            successfulPaymentsCount += 1;
        }
        if (fin.refundAmount > 0) {
            refundTotals += fin.refundAmount;
            refundCount += 1;
        }
        platformFeesTotal += fin.platformFee;
        ownerEarningsTotal += fin.ownerEarnings;
    }

    grossBookingValue = Number(grossBookingValue.toFixed(2));
    customerPaymentsTotal = Number(customerPaymentsTotal.toFixed(2));
    refundTotals = Number(refundTotals.toFixed(2));
    platformFeesTotal = Number(platformFeesTotal.toFixed(2));
    ownerEarningsTotal = Number(ownerEarningsTotal.toFixed(2));

    return {
        grossBookingValue,
        customerPaymentsTotal,
        successfulPaymentsCount,
        refundTotals,
        refundCount,
        platformFeeRate: PLATFORM_FEE_RATE,
        platformFeesTotal,
        ownerEarningsTotal,
        actualStripePayoutsTotal: 0,
        pendingOwnerBalance: ownerEarningsTotal,
        stripeConnectStatus,
        stripeConnectAccountId: stripeConnectAccountId || undefined,
        payoutLimitationNotice: PAYOUT_LIMITATION_NOTICE,
    };
}

function buildPropertyPerformance(hotels: HotelType[]): OwnerPropertyPerformance[] {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    return hotels.map((hotel) => {
        const bookings = hotel.bookings || [];
        let activeBookings = 0;
        let completedBookings = 0;
        let cancelledBookings = 0;
        let upcomingCheckIns = 0;
        let totalNightsBooked = 0;
        let recentNightsBooked = 0;
        let grossBookingValue = 0;
        let customerPayments = 0;
        let refunds = 0;
        let platformFees = 0;
        let ownerEarnings = 0;

        for (const booking of bookings) {
            const fin = computeBookingFinancials(booking);
            const checkIn = new Date(booking.checkIn);
            const checkOut = new Date(booking.checkOut);
            const nights =
                booking.numberOfNights ||
                Math.max(1, calculateNightsBetween(checkIn, checkOut));

            grossBookingValue += fin.gross;
            customerPayments += fin.customerPayment;
            refunds += fin.refundAmount;
            platformFees += fin.platformFee;
            ownerEarnings += fin.ownerEarnings;

            if (fin.status === "cancelled" || fin.status === "refunded") {
                cancelledBookings += 1;
            } else if (fin.status === "completed" || checkOut < now) {
                completedBookings += 1;
                totalNightsBooked += nights;
            } else {
                activeBookings += 1;
                totalNightsBooked += nights;
                if (checkIn >= now) {
                    upcomingCheckIns += 1;
                }
            }

            if (
                fin.status !== "cancelled" &&
                fin.status !== "refunded" &&
                checkOut >= thirtyDaysAgo &&
                checkIn <= now
            ) {
                recentNightsBooked += nights;
            }
        }

        const totalRooms = Math.max(1, hotel.totalRooms || 1);
        const capacity = computeRemainingCapacity(hotel);
        const maxGuestCapacity = Math.max(1, hotel.adultCount || 1);
        const bookedRatio =
            ((maxGuestCapacity - capacity.availableAdults) / maxGuestCapacity) *
            100;
        const availableRoomNights30d = totalRooms * 30;
        const occupancyRate = Math.min(
            100,
            Number(
                Math.max(
                    bookedRatio,
                    (recentNightsBooked / availableRoomNights30d) * 100
                ).toFixed(1)
            )
        );

        return {
            hotelId: String(hotel._id),
            name: hotel.name,
            addressLine1: hotel.addressLine1 || "",
            city: hotel.city,
            state: hotel.state || "",
            country: hotel.country,
            pinCode: hotel.pinCode || "",
            type: hotel.type,
            starRating: hotel.starRating || 0,
            ratingCount: Array.isArray(hotel.ratings)
                ? hotel.ratings.length
                : hotel.ratingCount || 0,
            pricePerNight: hotel.pricePerNight,
            adultCount: hotel.adultCount,
            childCount: hotel.childCount,
            availableAdults: capacity.availableAdults,
            availableChildren: capacity.availableChildren,
            isAvailable:
                hotel.isAvailable !== false && capacity.availableAdults > 0,
            totalRooms,
            imageUrl: hotel.imageUrls?.[0],
            totalBookings: bookings.length,
            activeBookings,
            completedBookings,
            cancelledBookings,
            upcomingCheckIns,
            totalNightsBooked,
            occupancyRate,
            grossBookingValue: Number(grossBookingValue.toFixed(2)),
            customerPayments: Number(customerPayments.toFixed(2)),
            refunds: Number(refunds.toFixed(2)),
            platformFees: Number(platformFees.toFixed(2)),
            ownerEarnings: Number(ownerEarnings.toFixed(2)),
        };
    });
}

function buildMonthlyTrends(hotels: HotelType[]): OwnerMonthlyTrend[] {
    const now = new Date();
    const monthsMap = new Map<string, OwnerMonthlyTrend>();

    const monthNames = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
    ];

    for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const year = d.getFullYear();
        const month = d.getMonth() + 1;
        const monthKey = `${year}-${String(month).padStart(2, "0")}`;
        monthsMap.set(monthKey, {
            monthKey,
            label: `${monthNames[d.getMonth()]} ${year}`,
            year,
            month,
            bookingsCount: 0,
            cancelledCount: 0,
            grossBookingValue: 0,
            customerPayments: 0,
            refunds: 0,
            platformFees: 0,
            ownerEarnings: 0,
        });
    }

    for (const hotel of hotels) {
        for (const booking of hotel.bookings || []) {
            const refDate = new Date(booking.createdAt || booking.checkIn);
            if (isNaN(refDate.getTime())) continue;
            const year = refDate.getFullYear();
            const month = refDate.getMonth() + 1;
            const monthKey = `${year}-${String(month).padStart(2, "0")}`;

            const trend = monthsMap.get(monthKey);
            if (!trend) continue;

            const fin = computeBookingFinancials(booking);
            trend.bookingsCount += 1;
            if (fin.status === "cancelled" || fin.status === "refunded") {
                trend.cancelledCount += 1;
            }
            trend.grossBookingValue = Number(
                (trend.grossBookingValue + fin.gross).toFixed(2)
            );
            trend.customerPayments = Number(
                (trend.customerPayments + fin.customerPayment).toFixed(2)
            );
            trend.refunds = Number(
                (trend.refunds + fin.refundAmount).toFixed(2)
            );
            trend.platformFees = Number(
                (trend.platformFees + fin.platformFee).toFixed(2)
            );
            trend.ownerEarnings = Number(
                (trend.ownerEarnings + fin.ownerEarnings).toFixed(2)
            );
        }
    }

    return Array.from(monthsMap.values());
}

function toOwnerBookingItem(
    hotel: HotelType,
    booking: BookingType
): OwnerBookingItem {
    const fin = computeBookingFinancials(booking);
    const bookingObj =
        typeof (booking as unknown as mongoose.Document).toObject === "function"
            ? (booking as unknown as mongoose.Document).toObject()
            : { ...booking };

    return {
        ...bookingObj,
        status: fin.status,
        paymentStatus: fin.paymentStatus,
        platformFee: fin.platformFee,
        ownerEarnings: fin.ownerEarnings,
        refundAmount: fin.refundAmount,
        numberOfNights:
            booking.numberOfNights ||
            Math.max(
                1,
                calculateNightsBetween(
                    new Date(booking.checkIn),
                    new Date(booking.checkOut)
                )
            ),
        hotelId: String(hotel._id),
        hotelName: hotel.name,
        hotelCity: hotel.city,
        hotelCountry: hotel.country,
        hotelPricePerNight: hotel.pricePerNight,
        hotelImageUrl: hotel.imageUrls?.[0],
    };
}

// GET /api/owner/overview
router.get("/overview", verifyToken, async (req: Request, res: Response) => {
    try {
        const [hotels, ownerUser] = await Promise.all([
            Hotel.find({ userId: req.userId }).sort({ lastUpdated: -1 }),
            User.findById(req.userId).select(
                "payoutStatus stripeConnectAccountId"
            ),
        ]);

        const totalProperties = hotels.length;
        const activeProperties = hotels.filter(
            (h) => h.isAvailable !== false
        ).length;
        const unavailableProperties = totalProperties - activeProperties;

        const allBookings: BookingType[] = [];
        const allOwnerBookingItems: OwnerBookingItem[] = [];

        for (const hotel of hotels) {
            for (const booking of hotel.bookings || []) {
                allBookings.push(booking);
                allOwnerBookingItems.push(toOwnerBookingItem(hotel, booking));
            }
        }

        const now = new Date();
        const startOfToday = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        );

        let confirmed = 0;
        let checked_in = 0;
        let completed = 0;
        let cancelled = 0;
        let refunded = 0;

        for (const item of allOwnerBookingItems) {
            const st = item.status || "confirmed";
            if (st === "cancelled") {
                cancelled += 1;
            } else if (st === "refunded") {
                refunded += 1;
            } else if (st === "checked_in") {
                checked_in += 1;
            } else if (
                st === "completed" ||
                new Date(item.checkOut) < startOfToday
            ) {
                completed += 1;
            } else {
                confirmed += 1;
            }
        }

        const upcomingCheckInsList = allOwnerBookingItems
            .filter(
                (b) =>
                    b.status !== "cancelled" &&
                    b.status !== "refunded" &&
                    b.status !== "completed" &&
                    new Date(b.checkIn) >= startOfToday
            )
            .sort(
                (a, b) =>
                    new Date(a.checkIn).getTime() -
                    new Date(b.checkIn).getTime()
            );

        const upcomingCheckOutsList = allOwnerBookingItems
            .filter(
                (b) =>
                    b.status !== "cancelled" &&
                    b.status !== "refunded" &&
                    b.status !== "completed" &&
                    new Date(b.checkOut) >= startOfToday
            )
            .sort(
                (a, b) =>
                    new Date(a.checkOut).getTime() -
                    new Date(b.checkOut).getTime()
            );

        const financials = buildFinancialSummary(
            allBookings,
            ownerUser?.payoutStatus || "not_connected",
            ownerUser?.stripeConnectAccountId
        );

        const monthlyTrends = buildMonthlyTrends(hotels);
        const propertyPerformance = buildPropertyPerformance(hotels);

        const response: OwnerDashboardOverviewResponse = {
            totalProperties,
            activeProperties,
            unavailableProperties,
            totalBookings: allOwnerBookingItems.length,
            upcomingCheckInsCount: upcomingCheckInsList.length,
            upcomingCheckOutsCount: upcomingCheckOutsList.length,
            upcomingCheckIns: upcomingCheckInsList.slice(0, 8),
            upcomingCheckOuts: upcomingCheckOutsList.slice(0, 8),
            bookingStatusBreakdown: {
                confirmed,
                checked_in,
                completed,
                cancelled,
                refunded,
                active: confirmed + checked_in,
            },
            financials,
            monthlyTrends,
            propertyPerformance,
        };

        return res.status(200).json(response);
    } catch (error) {
        console.error("Error fetching owner overview:", error);
        return res
            .status(500)
            .json({ message: "Error fetching owner dashboard overview" });
    }
});

// GET /api/owner/bookings
router.get("/bookings", verifyToken, async (req: Request, res: Response) => {
    try {
        const {
            hotelId,
            status,
            paymentStatus,
            startDate,
            endDate,
            search,
            sortBy = "createdAtDesc",
            page = "1",
            limit = "10",
        } = req.query;

        if (hotelId && typeof hotelId === "string" && hotelId.trim() !== "") {
            if (!mongoose.Types.ObjectId.isValid(hotelId)) {
                return res.status(400).json({ message: "Invalid hotel ID" });
            }
            const ownedCheck = await Hotel.findById(hotelId).select("userId");
            if (!ownedCheck) {
                return res.status(404).json({ message: "Hotel not found" });
            }
            if (ownedCheck.userId !== req.userId) {
                return res.status(403).json({
                    message:
                        "Forbidden: You do not have permission to view bookings for this property",
                });
            }
        }

        const hotelFilter: Record<string, unknown> = { userId: req.userId };
        if (hotelId && typeof hotelId === "string" && hotelId.trim() !== "") {
            hotelFilter._id = hotelId.trim();
        }

        const hotels = await Hotel.find(hotelFilter);

        let items: OwnerBookingItem[] = [];
        for (const hotel of hotels) {
            for (const booking of hotel.bookings || []) {
                items.push(toOwnerBookingItem(hotel, booking));
            }
        }

        if (status && typeof status === "string" && status.trim() !== "") {
            const statusFilter = status.trim();
            items = items.filter((b) => (b.status || "confirmed") === statusFilter);
        }

        if (
            paymentStatus &&
            typeof paymentStatus === "string" &&
            paymentStatus.trim() !== ""
        ) {
            const payFilter = paymentStatus.trim();
            items = items.filter(
                (b) => (b.paymentStatus || "succeeded") === payFilter
            );
        }

        if (startDate && typeof startDate === "string") {
            const start = new Date(startDate);
            if (!isNaN(start.getTime())) {
                items = items.filter((b) => new Date(b.checkOut) >= start);
            }
        }

        if (endDate && typeof endDate === "string") {
            const end = new Date(endDate);
            if (!isNaN(end.getTime())) {
                items = items.filter((b) => new Date(b.checkIn) <= end);
            }
        }

        if (search && typeof search === "string" && search.trim() !== "") {
            const q = search.trim().toLowerCase();
            items = items.filter((b) => {
                const fullName = `${b.firstName} ${b.lastName}`.toLowerCase();
                return (
                    fullName.includes(q) ||
                    (b.email || "").toLowerCase().includes(q) ||
                    (b.hotelName || "").toLowerCase().includes(q) ||
                    (b.paymentIntentId || "").toLowerCase().includes(q) ||
                    String(b._id).toLowerCase().includes(q)
                );
            });
        }

        items.sort((a, b) => {
            switch (sortBy) {
                case "checkInAsc":
                    return (
                        new Date(a.checkIn).getTime() -
                        new Date(b.checkIn).getTime()
                    );
                case "checkInDesc":
                    return (
                        new Date(b.checkIn).getTime() -
                        new Date(a.checkIn).getTime()
                    );
                case "totalCostDesc":
                    return (b.totalCost || 0) - (a.totalCost || 0);
                case "createdAtDesc":
                default:
                    return (
                        new Date(b.createdAt || b.checkIn).getTime() -
                        new Date(a.createdAt || a.checkIn).getTime()
                    );
            }
        });

        const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
        const limitNum = Math.min(
            100,
            Math.max(1, parseInt(String(limit), 10) || 10)
        );
        const total = items.length;
        const pages = Math.max(1, Math.ceil(total / limitNum));
        const paginated = items.slice(
            (pageNum - 1) * limitNum,
            pageNum * limitNum
        );

        const response: OwnerBookingsResponse = {
            data: paginated,
            pagination: {
                total,
                page: pageNum,
                pages,
                limit: limitNum,
            },
        };

        return res.status(200).json(response);
    } catch (error) {
        console.error("Error fetching owner bookings:", error);
        return res
            .status(500)
            .json({ message: "Error fetching owner bookings" });
    }
});

// GET /api/owner/bookings/:hotelId/:bookingId
router.get(
    "/bookings/:hotelId/:bookingId",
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

            if (hotel.userId !== req.userId) {
                return res.status(403).json({
                    message:
                        "Forbidden: You do not own the property associated with this booking",
                });
            }

            const booking = (hotel.bookings || []).find(
                (b) => String(b._id) === String(bookingId)
            );
            if (!booking) {
                return res.status(404).json({ message: "Booking not found" });
            }

            const item = toOwnerBookingItem(hotel, booking);

            return res.status(200).json(item);
        } catch (error) {
            console.error("Error fetching booking detail:", error);
            return res
                .status(500)
                .json({ message: "Error fetching booking details" });
        }
    }
);

// PATCH /api/owner/bookings/:hotelId/:bookingId/status
router.patch(
    "/bookings/:hotelId/:bookingId/status",
    verifyToken,
    async (req: Request, res: Response) => {
        try {
            const { hotelId, bookingId } = req.params;
            const { status, note } = req.body;

            if (
                !mongoose.Types.ObjectId.isValid(hotelId) ||
                !mongoose.Types.ObjectId.isValid(bookingId)
            ) {
                return res.status(400).json({ message: "Invalid identifier" });
            }

            const allowedStatuses: BookingStatus[] = [
                "confirmed",
                "checked_in",
                "completed",
            ];
            if (!status || !allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message:
                        "Invalid status. Permitted status updates: confirmed, checked_in, completed (use the cancel endpoint for cancellations)",
                });
            }

            const hotel = await Hotel.findById(hotelId);
            if (!hotel) {
                return res.status(404).json({ message: "Hotel not found" });
            }

            if (hotel.userId !== req.userId) {
                return res.status(403).json({
                    message:
                        "Forbidden: You cannot modify bookings for a hotel you do not own",
                });
            }

            const booking = (hotel.bookings || []).find(
                (b) => String(b._id) === String(bookingId)
            );
            if (!booking) {
                return res.status(404).json({ message: "Booking not found" });
            }

            const currentStatus = booking.status || "confirmed";
            if (
                currentStatus === "cancelled" ||
                currentStatus === "refunded"
            ) {
                return res.status(400).json({
                    message:
                        "Cannot change the status of a cancelled or refunded booking",
                });
            }

            booking.status = status;
            booking.statusHistory = [
                ...(booking.statusHistory || []),
                {
                    status,
                    changedAt: new Date(),
                    changedBy: req.userId,
                    note:
                        typeof note === "string" && note.trim()
                            ? note.trim()
                            : `Status updated to ${status} by property owner`,
                },
            ];

            await hotel.save();

            return res.status(200).json({
                message: `Booking status updated to ${status}`,
                booking: toOwnerBookingItem(hotel, booking),
            });
        } catch (error) {
            console.error("Error updating booking status:", error);
            return res
                .status(500)
                .json({ message: "Error updating booking status" });
        }
    }
);

// POST /api/owner/bookings/:hotelId/:bookingId/cancel
router.post(
    "/bookings/:hotelId/:bookingId/cancel",
    verifyToken,
    async (req: Request, res: Response) => {
        try {
            const { hotelId, bookingId } = req.params;
            const { reason, processRefund = true } = req.body;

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

            if (hotel.userId !== req.userId) {
                return res.status(403).json({
                    message:
                        "Forbidden: You cannot cancel bookings for a hotel you do not own",
                });
            }

            const booking = (hotel.bookings || []).find(
                (b) => String(b._id) === String(bookingId)
            );
            if (!booking) {
                return res.status(404).json({ message: "Booking not found" });
            }

            const currentStatus = booking.status || "confirmed";
            if (
                currentStatus === "cancelled" ||
                currentStatus === "refunded"
            ) {
                return res.status(400).json({
                    message: "Booking is already cancelled",
                });
            }

            if (currentStatus === "completed") {
                return res.status(400).json({
                    message: "Completed bookings cannot be cancelled",
                });
            }

            const cancelReason =
                typeof reason === "string" && reason.trim()
                    ? reason.trim()
                    : "Cancelled by property owner";

            const now = new Date();
            let refundId: string | undefined;
            let refundAmount = 0;

            if (processRefund && booking.totalCost > 0) {
                refundAmount = booking.totalCost;

                if (booking.paymentIntentId) {
                    try {
                        const refund = await stripe.refunds.create({
                            payment_intent: booking.paymentIntentId,
                        });
                        refundId = refund.id;
                    } catch (stripeErr) {
                        console.warn(
                            "Stripe refund notice (recording refund in database):",
                            stripeErr instanceof Error
                                ? stripeErr.message
                                : "Stripe call skipped"
                        );
                    }
                }
                booking.paymentStatus = "refunded";
            }

            booking.status = "cancelled";
            booking.cancelledAt = now;
            booking.cancelledBy = "owner";
            booking.refundReason = cancelReason;
            booking.refundAmount = refundAmount;
            if (refundId) {
                booking.refundId = refundId;
            }
            booking.platformFee = 0;
            booking.ownerEarnings = 0;
            booking.statusHistory = [
                ...(booking.statusHistory || []),
                {
                    status: "cancelled",
                    changedAt: now,
                    changedBy: req.userId,
                    note: `${cancelReason}${refundAmount > 0 ? ` (Refunded $${refundAmount.toFixed(2)})` : ""}`,
                },
            ];

            await hotel.save();

            return res.status(200).json({
                message: "Booking cancelled successfully",
                booking: toOwnerBookingItem(hotel, booking),
            });
        } catch (error) {
            console.error("Error cancelling booking:", error);
            return res
                .status(500)
                .json({ message: "Error cancelling booking" });
        }
    }
);

// GET /api/owner/analytics
router.get("/analytics", verifyToken, async (req: Request, res: Response) => {
    try {
        const {
            period = "monthly",
            hotelId,
        } = req.query;

        const validPeriod: "daily" | "weekly" | "monthly" =
            period === "daily" || period === "weekly" || period === "monthly"
                ? period
                : "monthly";

        if (hotelId && typeof hotelId === "string" && hotelId.trim() !== "") {
            if (!mongoose.Types.ObjectId.isValid(hotelId)) {
                return res.status(400).json({ message: "Invalid hotel ID" });
            }
            const ownedCheck = await Hotel.findById(hotelId).select("userId");
            if (!ownedCheck) {
                return res.status(404).json({ message: "Hotel not found" });
            }
            if (ownedCheck.userId !== req.userId) {
                return res.status(403).json({
                    message:
                        "Forbidden: You do not own this property",
                });
            }
        }

        const filter: Record<string, unknown> = { userId: req.userId };
        if (hotelId && typeof hotelId === "string" && hotelId.trim() !== "") {
            filter._id = hotelId.trim();
        }

        const [hotels, ownerUser] = await Promise.all([
            Hotel.find(filter),
            User.findById(req.userId).select(
                "payoutStatus stripeConnectAccountId"
            ),
        ]);

        const allBookings: BookingType[] = [];
        for (const h of hotels) {
            for (const b of h.bookings || []) {
                allBookings.push(b);
            }
        }

        const financials = buildFinancialSummary(
            allBookings,
            ownerUser?.payoutStatus || "not_connected",
            ownerUser?.stripeConnectAccountId
        );

        const revenueByProperty = buildPropertyPerformance(hotels);
        const timeSeries: OwnerAnalyticsTimeSeriesPoint[] = [];
        const now = new Date();

        if (validPeriod === "monthly") {
            const monthly = buildMonthlyTrends(hotels);
            for (const m of monthly) {
                timeSeries.push({
                    periodKey: m.monthKey,
                    label: m.label,
                    bookingsCount: m.bookingsCount,
                    grossBookingValue: m.grossBookingValue,
                    customerPayments: m.customerPayments,
                    refunds: m.refunds,
                    platformFees: m.platformFees,
                    ownerEarnings: m.ownerEarnings,
                });
            }
        } else if (validPeriod === "daily") {
            const dayMap = new Map<string, OwnerAnalyticsTimeSeriesPoint>();
            for (let i = 29; i >= 0; i--) {
                const d = new Date(
                    now.getFullYear(),
                    now.getMonth(),
                    now.getDate() - i
                );
                const key = d.toISOString().split("T")[0];
                const label = d.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                });
                dayMap.set(key, {
                    periodKey: key,
                    label,
                    bookingsCount: 0,
                    grossBookingValue: 0,
                    customerPayments: 0,
                    refunds: 0,
                    platformFees: 0,
                    ownerEarnings: 0,
                });
            }

            for (const b of allBookings) {
                const d = new Date(b.createdAt || b.checkIn);
                if (isNaN(d.getTime())) continue;
                const key = d.toISOString().split("T")[0];
                const pt = dayMap.get(key);
                if (!pt) continue;
                const fin = computeBookingFinancials(b);
                pt.bookingsCount += 1;
                pt.grossBookingValue = Number(
                    (pt.grossBookingValue + fin.gross).toFixed(2)
                );
                pt.customerPayments = Number(
                    (pt.customerPayments + fin.customerPayment).toFixed(2)
                );
                pt.refunds = Number((pt.refunds + fin.refundAmount).toFixed(2));
                pt.platformFees = Number(
                    (pt.platformFees + fin.platformFee).toFixed(2)
                );
                pt.ownerEarnings = Number(
                    (pt.ownerEarnings + fin.ownerEarnings).toFixed(2)
                );
            }
            timeSeries.push(...Array.from(dayMap.values()));
        } else {
            // weekly (last 12 weeks)
            const weeks: Array<{
                start: Date;
                end: Date;
                point: OwnerAnalyticsTimeSeriesPoint;
            }> = [];

            for (let i = 11; i >= 0; i--) {
                const end = new Date(
                    now.getFullYear(),
                    now.getMonth(),
                    now.getDate() - i * 7
                );
                const start = new Date(
                    end.getFullYear(),
                    end.getMonth(),
                    end.getDate() - 6
                );
                const key = start.toISOString().split("T")[0];
                const label = `${start.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                })}`;
                weeks.push({
                    start,
                    end: new Date(
                        end.getFullYear(),
                        end.getMonth(),
                        end.getDate(),
                        23,
                        59,
                        59,
                        999
                    ),
                    point: {
                        periodKey: key,
                        label,
                        bookingsCount: 0,
                        grossBookingValue: 0,
                        customerPayments: 0,
                        refunds: 0,
                        platformFees: 0,
                        ownerEarnings: 0,
                    },
                });
            }

            for (const b of allBookings) {
                const d = new Date(b.createdAt || b.checkIn);
                if (isNaN(d.getTime())) continue;
                const bucket = weeks.find(
                    (w) => d >= w.start && d <= w.end
                );
                if (!bucket) continue;
                const fin = computeBookingFinancials(b);
                bucket.point.bookingsCount += 1;
                bucket.point.grossBookingValue = Number(
                    (bucket.point.grossBookingValue + fin.gross).toFixed(2)
                );
                bucket.point.customerPayments = Number(
                    (bucket.point.customerPayments + fin.customerPayment).toFixed(2)
                );
                bucket.point.refunds = Number(
                    (bucket.point.refunds + fin.refundAmount).toFixed(2)
                );
                bucket.point.platformFees = Number(
                    (bucket.point.platformFees + fin.platformFee).toFixed(2)
                );
                bucket.point.ownerEarnings = Number(
                    (bucket.point.ownerEarnings + fin.ownerEarnings).toFixed(2)
                );
            }
            timeSeries.push(...weeks.map((w) => w.point));
        }

        const response: OwnerAnalyticsResponse = {
            period: validPeriod,
            financials,
            timeSeries,
            revenueByProperty,
        };

        return res.status(200).json(response);
    } catch (error) {
        console.error("Error fetching owner analytics:", error);
        return res
            .status(500)
            .json({ message: "Error fetching financial analytics" });
    }
});

// GET /api/owner/transactions
router.get(
    "/transactions",
    verifyToken,
    async (req: Request, res: Response) => {
        try {
            const {
                hotelId,
                paymentStatus,
                page = "1",
                limit = "15",
            } = req.query;

            if (
                hotelId &&
                typeof hotelId === "string" &&
                hotelId.trim() !== ""
            ) {
                if (!mongoose.Types.ObjectId.isValid(hotelId)) {
                    return res
                        .status(400)
                        .json({ message: "Invalid hotel ID" });
                }
                const ownedCheck = await Hotel.findById(hotelId).select(
                    "userId"
                );
                if (!ownedCheck) {
                    return res.status(404).json({ message: "Hotel not found" });
                }
                if (ownedCheck.userId !== req.userId) {
                    return res.status(403).json({
                        message: "Forbidden: You do not own this property",
                    });
                }
            }

            const filter: Record<string, unknown> = { userId: req.userId };
            if (
                hotelId &&
                typeof hotelId === "string" &&
                hotelId.trim() !== ""
            ) {
                filter._id = hotelId.trim();
            }

            const [hotels, ownerUser] = await Promise.all([
                Hotel.find(filter),
                User.findById(req.userId).select(
                    "payoutStatus stripeConnectAccountId"
                ),
            ]);

            const allBookings: BookingType[] = [];
            let transactions: OwnerTransactionItem[] = [];

            for (const hotel of hotels) {
                for (const booking of hotel.bookings || []) {
                    allBookings.push(booking);
                    const fin = computeBookingFinancials(booking);

                    let payoutStatus: OwnerTransactionItem["payoutStatus"] =
                        "held_by_platform";
                    if (fin.refundAmount >= fin.gross && fin.gross > 0) {
                        payoutStatus = "refunded";
                    } else if (fin.ownerEarnings === 0) {
                        payoutStatus = "not_applicable";
                    }

                    transactions.push({
                        bookingId: String(booking._id),
                        hotelId: String(hotel._id),
                        hotelName: hotel.name,
                        guestName: `${booking.firstName} ${booking.lastName}`.trim(),
                        guestEmail: booking.email,
                        checkIn: booking.checkIn,
                        checkOut: booking.checkOut,
                        createdAt: booking.createdAt || booking.checkIn,
                        paymentIntentId:
                            booking.paymentIntentId || "legacy_booking",
                        paymentStatus: fin.paymentStatus,
                        bookingStatus: fin.status,
                        currency: (booking.currency || "usd").toUpperCase(),
                        grossAmount: fin.gross,
                        customerPaymentAmount: fin.customerPayment,
                        refundAmount: fin.refundAmount,
                        refundId: booking.refundId,
                        platformFee: fin.platformFee,
                        ownerEarnings: fin.ownerEarnings,
                        payoutStatus,
                    });
                }
            }

            if (
                paymentStatus &&
                typeof paymentStatus === "string" &&
                paymentStatus.trim() !== ""
            ) {
                const statusFilter = paymentStatus.trim();
                transactions = transactions.filter(
                    (t) => t.paymentStatus === statusFilter
                );
            }

            transactions.sort(
                (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime()
            );

            const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
            const limitNum = Math.min(
                100,
                Math.max(1, parseInt(String(limit), 10) || 15)
            );
            const total = transactions.length;
            const pages = Math.max(1, Math.ceil(total / limitNum));
            const paginated = transactions.slice(
                (pageNum - 1) * limitNum,
                pageNum * limitNum
            );

            const summary = buildFinancialSummary(
                allBookings,
                ownerUser?.payoutStatus || "not_connected",
                ownerUser?.stripeConnectAccountId
            );

            const response: OwnerTransactionsResponse = {
                data: paginated,
                summary,
                pagination: {
                    total,
                    page: pageNum,
                    pages,
                    limit: limitNum,
                },
            };

            return res.status(200).json(response);
        } catch (error) {
            console.error("Error fetching owner transactions:", error);
            return res
                .status(500)
                .json({ message: "Error fetching transaction history" });
        }
    }
);

function escapeCsvCell(value: unknown): string {
    const raw = value === null || value === undefined ? "" : String(value);
    // Prevent CSV formula injection (=, +, -, @)
    const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
    if (safe.includes(",") || safe.includes('"') || safe.includes("\n")) {
        return `"${safe.replace(/"/g, '""')}"`;
    }
    return safe;
}

// GET /api/owner/reports/csv
router.get("/reports/csv", verifyToken, async (req: Request, res: Response) => {
    try {
        const { hotelId, status, startDate, endDate } = req.query;

        if (hotelId && typeof hotelId === "string" && hotelId.trim() !== "") {
            if (!mongoose.Types.ObjectId.isValid(hotelId)) {
                return res.status(400).json({ message: "Invalid hotel ID" });
            }
            const ownedCheck = await Hotel.findById(hotelId).select("userId");
            if (!ownedCheck) {
                return res.status(404).json({ message: "Hotel not found" });
            }
            if (ownedCheck.userId !== req.userId) {
                return res.status(403).json({
                    message: "Forbidden: You do not own this property",
                });
            }
        }

        const filter: Record<string, unknown> = { userId: req.userId };
        if (hotelId && typeof hotelId === "string" && hotelId.trim() !== "") {
            filter._id = hotelId.trim();
        }

        const hotels = await Hotel.find(filter);

        let items: OwnerBookingItem[] = [];
        for (const hotel of hotels) {
            for (const booking of hotel.bookings || []) {
                items.push(toOwnerBookingItem(hotel, booking));
            }
        }

        if (status && typeof status === "string" && status.trim() !== "") {
            items = items.filter((b) => (b.status || "confirmed") === status.trim());
        }

        if (startDate && typeof startDate === "string") {
            const s = new Date(startDate);
            if (!isNaN(s.getTime())) {
                items = items.filter((b) => new Date(b.checkOut) >= s);
            }
        }

        if (endDate && typeof endDate === "string") {
            const e = new Date(endDate);
            if (!isNaN(e.getTime())) {
                items = items.filter((b) => new Date(b.checkIn) <= e);
            }
        }

        items.sort(
            (a, b) =>
                new Date(b.createdAt || b.checkIn).getTime() -
                new Date(a.createdAt || a.checkIn).getTime()
        );

        const headers = [
            "Booking ID",
            "Created Date",
            "Property ID",
            "Property Name",
            "City",
            "Country",
            "Guest Name",
            "Guest Email",
            "Check-In Date",
            "Check-Out Date",
            "Nights",
            "Adults",
            "Children",
            "Booking Status",
            "Payment Status",
            "Stripe PaymentIntent ID",
            "Currency",
            "Gross Booking Value",
            "Customer Payment Collected",
            "Refund Amount",
            "Platform Fee (10%)",
            "Net Owner Earnings",
            "Stripe Payout Status",
        ];

        const rows = items.map((item) => {
            const fin = computeBookingFinancials(item);
            const payoutStatus =
                fin.refundAmount >= fin.gross && fin.gross > 0
                    ? "Refunded to Guest"
                    : fin.ownerEarnings > 0
                      ? "Held in Platform Balance (Stripe Connect Required)"
                      : "N/A";

            return [
                item._id,
                new Date(item.createdAt || item.checkIn)
                    .toISOString()
                    .split("T")[0],
                item.hotelId,
                item.hotelName,
                item.hotelCity,
                item.hotelCountry,
                `${item.firstName} ${item.lastName}`.trim(),
                item.email,
                new Date(item.checkIn).toISOString().split("T")[0],
                new Date(item.checkOut).toISOString().split("T")[0],
                item.numberOfNights || 1,
                item.adultCount,
                item.childCount,
                fin.status,
                fin.paymentStatus,
                item.paymentIntentId || "N/A",
                (item.currency || "usd").toUpperCase(),
                fin.gross.toFixed(2),
                fin.customerPayment.toFixed(2),
                fin.refundAmount.toFixed(2),
                fin.platformFee.toFixed(2),
                fin.ownerEarnings.toFixed(2),
                payoutStatus,
            ]
                .map(escapeCsvCell)
                .join(",");
        });

        const csvContent = [headers.join(","), ...rows].join("\n");
        const dateStamp = new Date().toISOString().split("T")[0];

        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="owner-financial-report-${dateStamp}.csv"`
        );

        return res.status(200).send(csvContent);
    } catch (error) {
        console.error("Error generating CSV report:", error);
        return res
            .status(500)
            .json({ message: "Error generating financial CSV report" });
    }
});

export default router;

