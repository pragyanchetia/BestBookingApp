import { RegisterFormData } from "./pages/Register";
import { SignInFormData } from "./pages/SignIn";
import {
    BookingStatus,
    HotelSearchResponse,
    HotelType,
    OwnerAnalyticsResponse,
    OwnerBookingItem,
    OwnerBookingsResponse,
    OwnerDashboardOverviewResponse,
    OwnerTransactionsResponse,
    PaymentIntentResponse,
    UserRole,
    UserType,
} from "../../backend/src/shared/types";
import { BookingFormData } from "./forms/BookingForm/BookingForm";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

async function parseErrorMessage(
    response: Response,
    fallbackMessage: string
): Promise<string> {
    try {
        const body = await response.json();
        if (body && typeof body.message === "string") {
            return body.message;
        }
        if (Array.isArray(body?.message) && body.message[0]?.msg) {
            return body.message[0].msg;
        }
        if (Array.isArray(body?.errors) && body.errors[0]?.msg) {
            return body.errors[0].msg;
        }
    } catch (_err) {
        // Response was not JSON
    }
    return fallbackMessage;
}

export const fetchCurrentUser = async (): Promise<UserType> => {
    const response = await fetch(`${API_BASE_URL}/api/users/me`, {
        credentials: "include",
    });
    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Error fetching user")
        );
    }
    return response.json();
};

export type UpdateProfilePayload = {
    firstName?: string;
    lastName?: string;
    phone?: string;
    companyName?: string;
    currentPassword?: string;
    newPassword?: string;
};

export const updateCurrentUserProfile = async (
    payload: UpdateProfilePayload
): Promise<UserType> => {
    const response = await fetch(`${API_BASE_URL}/api/users/me`, {
        method: "PUT",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Error updating user profile")
        );
    }

    return response.json();
};

export const register = async (formData: RegisterFormData) => {
    const response = await fetch(`${API_BASE_URL}/api/users/register`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Registration failed")
        );
    }

    return response.json();
};

export const registerOwner = async (ownerFormData: FormData) => {
    const response = await fetch(`${API_BASE_URL}/api/users/register-owner`, {
        method: "POST",
        credentials: "include",
        body: ownerFormData,
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Owner registration failed")
        );
    }

    return response.json();
};

export const signIn = async (
    formData: SignInFormData
): Promise<{ userId: string; role: UserRole }> => {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
    });

    if (!response.ok) {
        throw new Error(await parseErrorMessage(response, "Sign in failed"));
    }

    return response.json();
};

export const validateToken = async (): Promise<{
    userId: string;
    role: UserRole;
}> => {
    const response = await fetch(`${API_BASE_URL}/api/auth/validate-token`, {
        credentials: "include",
    });

    if (!response.ok) {
        throw new Error("Token invalid");
    }

    return response.json();
};

export const signOut = async () => {
    const response = await fetch(`${API_BASE_URL}/api/auth/logout`, {
        credentials: "include",
        method: "POST",
    });

    if (!response.ok) {
        throw new Error("Error during sign out!");
    }
};

export const addMyHotel = async (
    hotelFormData: FormData
): Promise<HotelType> => {
    const response = await fetch(`${API_BASE_URL}/api/my-hotels`, {
        method: "POST",
        credentials: "include",
        body: hotelFormData,
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Failed to add hotel")
        );
    }

    return response.json();
};

export const fetchMyHotels = async (): Promise<HotelType[]> => {
    const response = await fetch(`${API_BASE_URL}/api/my-hotels`, {
        credentials: "include",
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Error fetching hotels")
        );
    }

    return response.json();
};

export const fetchMyHotelById = async (hotelId: string): Promise<HotelType> => {
    const response = await fetch(`${API_BASE_URL}/api/my-hotels/${hotelId}`, {
        credentials: "include",
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Error fetching Hotel")
        );
    }

    return response.json();
};

export const updateMyHotelById = async (
    hotelFormData: FormData
): Promise<HotelType> => {
    const response = await fetch(
        `${API_BASE_URL}/api/my-hotels/${hotelFormData.get("hotelId")}`,
        {
            method: "PUT",
            body: hotelFormData,
            credentials: "include",
        }
    );

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Failed to update Hotel")
        );
    }

    return response.json();
};

export const updateMyHotelAvailability = async (
    hotelId: string,
    payload: {
        isAvailable?: boolean;
        pricePerNight?: number;
        totalRooms?: number;
    }
): Promise<HotelType> => {
    const response = await fetch(
        `${API_BASE_URL}/api/my-hotels/${hotelId}/availability`,
        {
            method: "PATCH",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        }
    );

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(
                response,
                "Failed to update property availability"
            )
        );
    }

    return response.json();
};

export const deleteMyHotelById = async (
    hotelId: string
): Promise<{ message: string; hotelId: string }> => {
    const response = await fetch(`${API_BASE_URL}/api/my-hotels/${hotelId}`, {
        method: "DELETE",
        credentials: "include",
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Failed to delete hotel")
        );
    }

    return response.json();
};

export type SearchParams = {
    destination?: string;
    checkIn?: string;
    checkOut?: string;
    adultCount?: string;
    childCount?: string;
    page?: string;
    facilities?: string[];
    types?: string[];
    stars?: string[];
    maxPrice?: string;
    sortOption?: string;
};

export const searchHotels = async (
    searchParams: SearchParams
): Promise<HotelSearchResponse> => {
    const queryParams = new URLSearchParams();

    queryParams.append("destination", searchParams.destination || "");
    queryParams.append("checkIn", searchParams.checkIn || "");
    queryParams.append("checkOut", searchParams.checkOut || "");
    queryParams.append("adultCount", searchParams.adultCount || "");
    queryParams.append("childCount", searchParams.childCount || "");
    queryParams.append("page", searchParams.page || "");

    if (searchParams.maxPrice) {
        queryParams.append("maxPrice", searchParams.maxPrice);
    }
    if (searchParams.sortOption) {
        queryParams.append("sortOption", searchParams.sortOption);
    }

    searchParams.facilities?.forEach((facility) =>
        queryParams.append("facilities", facility)
    );

    searchParams.types?.forEach((type) => queryParams.append("types", type));
    searchParams.stars?.forEach((star) => queryParams.append("stars", star));

    const response = await fetch(
        `${API_BASE_URL}/api/hotels/search?${queryParams}`
    );

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Error fetching hotels")
        );
    }

    return response.json();
};

export const fetchHotels = async (): Promise<HotelType[]> => {
    const response = await fetch(`${API_BASE_URL}/api/hotels`);
    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Error fetching hotels")
        );
    }
    return response.json();
};

export const viewMyHotelById = async (
    hotelId: string,
    checkIn?: string,
    checkOut?: string
): Promise<HotelType> => {
    const query = new URLSearchParams();
    if (checkIn) query.append("checkIn", checkIn);
    if (checkOut) query.append("checkOut", checkOut);
    const qs = query.toString() ? `?${query.toString()}` : "";

    const response = await fetch(`${API_BASE_URL}/api/hotels/${hotelId}${qs}`);

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Error fetching hotel")
        );
    }

    return response.json();
};

export const submitHotelRating = async (
    hotelIdOrPayload:
        | string
        | {
              hotelId: string;
              rating: number;
              comment?: string;
          },
    ratingArg?: number,
    commentArg?: string
): Promise<{
    message: string;
    starRating: number;
    ratingCount: number;
    hotel: HotelType;
}> => {
    const hotelId =
        typeof hotelIdOrPayload === "string"
            ? hotelIdOrPayload
            : hotelIdOrPayload.hotelId;
    const rating =
        typeof hotelIdOrPayload === "string"
            ? Number(ratingArg)
            : Number(hotelIdOrPayload.rating);
    const comment =
        typeof hotelIdOrPayload === "string"
            ? commentArg
            : hotelIdOrPayload.comment;

    const response = await fetch(
        `${API_BASE_URL}/api/hotels/${hotelId}/ratings`,
        {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ rating, comment }),
        }
    );

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Failed to submit hotel rating")
        );
    }

    return response.json();
};

export const createPaymentIntent = async (
    hotelId: string,
    numberOfNights: string,
    checkIn?: string,
    checkOut?: string,
    adultCount?: number,
    childCount?: number
): Promise<PaymentIntentResponse> => {
    const response = await fetch(
        `${API_BASE_URL}/api/hotels/${hotelId}/bookings/payment-intent`,
        {
            credentials: "include",
            method: "POST",
            body: JSON.stringify({
                numberOfNights,
                checkIn,
                checkOut,
                adultCount,
                childCount,
            }),
            headers: {
                "Content-Type": "application/json",
            },
        }
    );

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Error fetching payment intent")
        );
    }

    return response.json();
};

export const createRoomBooking = async (formData: BookingFormData) => {
    const response = await fetch(
        `${API_BASE_URL}/api/hotels/${formData.hotelId}/bookings`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify(formData),
        }
    );

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Error booking room")
        );
    }

    return response.json();
};

export const fetchMyBookings = async (): Promise<HotelType[]> => {
    const response = await fetch(`${API_BASE_URL}/api/my-bookings`, {
        credentials: "include",
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Unable to fetch bookings")
        );
    }

    return response.json();
};

export const cancelCustomerBooking = async ({
    hotelId,
    bookingId,
    reason,
}: {
    hotelId: string;
    bookingId: string;
    reason?: string;
}) => {
    const response = await fetch(
        `${API_BASE_URL}/api/my-bookings/${hotelId}/${bookingId}/cancel`,
        {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ reason }),
        }
    );

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Failed to cancel booking")
        );
    }

    return response.json();
};

// ============================================================================
// Hotel Owner Dashboard API Client Functions
// ============================================================================

export const fetchOwnerOverview =
    async (): Promise<OwnerDashboardOverviewResponse> => {
        const response = await fetch(`${API_BASE_URL}/api/owner/overview`, {
            credentials: "include",
        });

        if (!response.ok) {
            throw new Error(
                await parseErrorMessage(
                    response,
                    "Error fetching owner dashboard overview"
                )
            );
        }

        return response.json();
    };

export type OwnerBookingsFilterParams = {
    hotelId?: string;
    status?: string;
    paymentStatus?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
    sortBy?: string;
    page?: number;
    limit?: number;
};

export const fetchOwnerBookings = async (
    params: OwnerBookingsFilterParams = {}
): Promise<OwnerBookingsResponse> => {
    const query = new URLSearchParams();
    if (params.hotelId) query.append("hotelId", params.hotelId);
    if (params.status) query.append("status", params.status);
    if (params.paymentStatus)
        query.append("paymentStatus", params.paymentStatus);
    if (params.startDate) query.append("startDate", params.startDate);
    if (params.endDate) query.append("endDate", params.endDate);
    if (params.search) query.append("search", params.search);
    if (params.sortBy) query.append("sortBy", params.sortBy);
    if (params.page) query.append("page", String(params.page));
    if (params.limit) query.append("limit", String(params.limit));

    const response = await fetch(
        `${API_BASE_URL}/api/owner/bookings?${query.toString()}`,
        {
            credentials: "include",
        }
    );

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Error fetching owner bookings")
        );
    }

    return response.json();
};

export const fetchOwnerBookingDetail = async (
    hotelId: string,
    bookingId: string
): Promise<OwnerBookingItem> => {
    const response = await fetch(
        `${API_BASE_URL}/api/owner/bookings/${hotelId}/${bookingId}`,
        {
            credentials: "include",
        }
    );

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Error fetching booking details")
        );
    }

    return response.json();
};

export const updateOwnerBookingStatus = async ({
    hotelId,
    bookingId,
    status,
    note,
}: {
    hotelId: string;
    bookingId: string;
    status: BookingStatus;
    note?: string;
}): Promise<{ message: string; booking: OwnerBookingItem }> => {
    const response = await fetch(
        `${API_BASE_URL}/api/owner/bookings/${hotelId}/${bookingId}/status`,
        {
            method: "PATCH",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ status, note }),
        }
    );

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Failed to update booking status")
        );
    }

    return response.json();
};

export const cancelOwnerBooking = async ({
    hotelId,
    bookingId,
    reason,
    processRefund = true,
}: {
    hotelId: string;
    bookingId: string;
    reason?: string;
    processRefund?: boolean;
}): Promise<{ message: string; booking: OwnerBookingItem }> => {
    const response = await fetch(
        `${API_BASE_URL}/api/owner/bookings/${hotelId}/${bookingId}/cancel`,
        {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ reason, processRefund }),
        }
    );

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Failed to cancel booking")
        );
    }

    return response.json();
};

export const fetchOwnerAnalytics = async (
    period: "daily" | "weekly" | "monthly" = "monthly",
    hotelId?: string
): Promise<OwnerAnalyticsResponse> => {
    const query = new URLSearchParams({ period });
    if (hotelId) query.append("hotelId", hotelId);

    const response = await fetch(
        `${API_BASE_URL}/api/owner/analytics?${query.toString()}`,
        {
            credentials: "include",
        }
    );

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(
                response,
                "Error fetching revenue analytics"
            )
        );
    }

    return response.json();
};

export const fetchOwnerTransactions = async (
    params: {
        hotelId?: string;
        paymentStatus?: string;
        page?: number;
        limit?: number;
    } = {}
): Promise<OwnerTransactionsResponse> => {
    const query = new URLSearchParams();
    if (params.hotelId) query.append("hotelId", params.hotelId);
    if (params.paymentStatus)
        query.append("paymentStatus", params.paymentStatus);
    if (params.page) query.append("page", String(params.page));
    if (params.limit) query.append("limit", String(params.limit));

    const response = await fetch(
        `${API_BASE_URL}/api/owner/transactions?${query.toString()}`,
        {
            credentials: "include",
        }
    );

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(
                response,
                "Error fetching transaction history"
            )
        );
    }

    return response.json();
};

export const downloadOwnerReportCsv = async (
    params: {
        hotelId?: string;
        status?: string;
        startDate?: string;
        endDate?: string;
    } = {}
): Promise<void> => {
    const query = new URLSearchParams();
    if (params.hotelId) query.append("hotelId", params.hotelId);
    if (params.status) query.append("status", params.status);
    if (params.startDate) query.append("startDate", params.startDate);
    if (params.endDate) query.append("endDate", params.endDate);

    const response = await fetch(
        `${API_BASE_URL}/api/owner/reports/csv?${query.toString()}`,
        {
            credentials: "include",
        }
    );

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Error downloading CSV report")
        );
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const dateStamp = new Date().toISOString().split("T")[0];
    link.setAttribute("download", `owner-financial-report-${dateStamp}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
};
