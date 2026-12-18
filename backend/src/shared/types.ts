export type UserRole = "user" | "owner";

export type UserType = {
    _id: string;
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role?: UserRole;
    phone?: string;
    companyName?: string;
    stripeConnectAccountId?: string;
    payoutStatus?: "not_connected" | "pending" | "connected";
    createdAt?: Date;
    updatedAt?: Date;
};

export type BookingStatus =
    | "confirmed"
    | "checked_in"
    | "completed"
    | "cancelled"
    | "refunded";

export type PaymentStatus =
    | "succeeded"
    | "pending"
    | "failed"
    | "refunded"
    | "partially_refunded";

export type BookingStatusHistoryEntry = {
    status: BookingStatus;
    changedAt: Date;
    changedBy: string;
    note?: string;
};

export type BookingType = {
    _id: string;
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    adultCount: number;
    childCount: number;
    checkIn: Date;
    checkOut: Date;
    totalCost: number;
    numberOfNights?: number;
    paymentIntentId?: string;
    paymentStatus?: PaymentStatus;
    status?: BookingStatus;
    currency?: string;
    platformFee?: number;
    ownerEarnings?: number;
    refundAmount?: number;
    refundId?: string;
    refundReason?: string;
    cancelledAt?: Date;
    cancelledBy?: "guest" | "owner";
    statusHistory?: BookingStatusHistoryEntry[];
    createdAt?: Date;
};

export type HotelRatingType = {
    _id: string;
    userId: string;
    firstName: string;
    lastName: string;
    rating: number;
    comment?: string;
    createdAt: Date;
};

export type HotelType = {
    _id: string;
    userId: string;
    name: string;
    addressLine1?: string;
    city: string;
    state?: string;
    country: string;
    pinCode?: string;
    description: string;
    type: string;
    adultCount: number;
    childCount: number;
    availableAdults?: number;
    availableChildren?: number;
    facilities: string[];
    pricePerNight: number;
    starRating: number;
    ratingCount?: number;
    ratings?: HotelRatingType[];
    imageUrls: string[];
    lastUpdated: Date;
    isAvailable?: boolean;
    totalRooms?: number;
    bookings: BookingType[];
};

export type HotelSearchResponse = {
    data: HotelType[];
    pagination: {
        total: number;
        page: number;
        pages: number;
    };
};

export type PaymentIntentResponse = {
    paymentIntentId: string;
    clientSecret: string;
    totalCost: number;
    numberOfNights?: number;
    pricePerNight?: number;
    currency?: string;
};

export type OwnerFinancialSummary = {
    grossBookingValue: number;
    customerPaymentsTotal: number;
    successfulPaymentsCount: number;
    refundTotals: number;
    refundCount: number;
    platformFeeRate: number;
    platformFeesTotal: number;
    ownerEarningsTotal: number;
    actualStripePayoutsTotal: number;
    pendingOwnerBalance: number;
    stripeConnectStatus: "not_connected" | "pending" | "connected";
    stripeConnectAccountId?: string;
    payoutLimitationNotice: string;
};

export type OwnerPropertyPerformance = {
    hotelId: string;
    name: string;
    addressLine1?: string;
    city: string;
    state?: string;
    country: string;
    pinCode?: string;
    type: string;
    starRating: number;
    ratingCount: number;
    pricePerNight: number;
    adultCount: number;
    childCount: number;
    availableAdults: number;
    availableChildren: number;
    isAvailable: boolean;
    totalRooms: number;
    imageUrl?: string;
    totalBookings: number;
    activeBookings: number;
    completedBookings: number;
    cancelledBookings: number;
    upcomingCheckIns: number;
    totalNightsBooked: number;
    occupancyRate: number;
    grossBookingValue: number;
    customerPayments: number;
    refunds: number;
    platformFees: number;
    ownerEarnings: number;
};

export type OwnerMonthlyTrend = {
    monthKey: string;
    label: string;
    year: number;
    month: number;
    bookingsCount: number;
    cancelledCount: number;
    grossBookingValue: number;
    customerPayments: number;
    refunds: number;
    platformFees: number;
    ownerEarnings: number;
};

export type OwnerBookingItem = BookingType & {
    hotelId: string;
    hotelName: string;
    hotelCity: string;
    hotelCountry: string;
    hotelPricePerNight: number;
    hotelImageUrl?: string;
};

export type OwnerDashboardOverviewResponse = {
    totalProperties: number;
    activeProperties: number;
    unavailableProperties: number;
    totalBookings: number;
    upcomingCheckInsCount: number;
    upcomingCheckOutsCount: number;
    upcomingCheckIns: OwnerBookingItem[];
    upcomingCheckOuts: OwnerBookingItem[];
    bookingStatusBreakdown: {
        confirmed: number;
        checked_in: number;
        completed: number;
        cancelled: number;
        refunded: number;
        active: number;
    };
    financials: OwnerFinancialSummary;
    monthlyTrends: OwnerMonthlyTrend[];
    propertyPerformance: OwnerPropertyPerformance[];
};

export type OwnerBookingsResponse = {
    data: OwnerBookingItem[];
    pagination: {
        total: number;
        page: number;
        pages: number;
        limit: number;
    };
};

export type OwnerAnalyticsTimeSeriesPoint = {
    periodKey: string;
    label: string;
    bookingsCount: number;
    grossBookingValue: number;
    customerPayments: number;
    refunds: number;
    platformFees: number;
    ownerEarnings: number;
};

export type OwnerAnalyticsResponse = {
    period: "daily" | "weekly" | "monthly";
    financials: OwnerFinancialSummary;
    timeSeries: OwnerAnalyticsTimeSeriesPoint[];
    revenueByProperty: OwnerPropertyPerformance[];
};

export type OwnerTransactionItem = {
    bookingId: string;
    hotelId: string;
    hotelName: string;
    guestName: string;
    guestEmail: string;
    checkIn: Date;
    checkOut: Date;
    createdAt: Date;
    paymentIntentId: string;
    paymentStatus: PaymentStatus;
    bookingStatus: BookingStatus;
    currency: string;
    grossAmount: number;
    customerPaymentAmount: number;
    refundAmount: number;
    refundId?: string;
    platformFee: number;
    ownerEarnings: number;
    payoutStatus: "held_by_platform" | "transferred" | "refunded" | "not_applicable";
};

export type OwnerTransactionsResponse = {
    data: OwnerTransactionItem[];
    summary: OwnerFinancialSummary;
    pagination: {
        total: number;
        page: number;
        pages: number;
        limit: number;
    };
};
