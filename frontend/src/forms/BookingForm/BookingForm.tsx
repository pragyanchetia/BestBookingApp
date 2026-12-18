import { useState } from "react";
import { useForm } from "react-hook-form";
import {
    PaymentIntentResponse,
    UserType,
} from "../../../../backend/src/shared/types";
import { useSearchContext } from "../../contexts/SearchContext";
import { useParams } from "react-router-dom";
import { CardElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { StripeCardElement } from "@stripe/stripe-js";
import { useMutation, useQueryClient } from "react-query";
import * as apiClient from "../../api-client";
import { useAppContext } from "../../contexts/AppContext";

type Props = {
    currentUser: UserType;
    paymentIntent: PaymentIntentResponse;
};

export type BookingFormData = {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    addressLine1: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    adultCount: number;
    childCount: number;
    checkIn: string;
    checkOut: string;
    hotelId: string;
    paymentIntentId: string;
    totalCost: number;
};

function toIsoCountryCode(rawCountry: string): string {
    const trimmed = (rawCountry || "").trim();
    if (!trimmed) return "IN";
    if (trimmed.length === 2) return trimmed.toUpperCase();
    const lower = trimmed.toLowerCase();
    const map: Record<string, string> = {
        india: "IN",
        usa: "US",
        "united states": "US",
        "united states of america": "US",
        uk: "GB",
        "united kingdom": "GB",
        england: "GB",
        canada: "CA",
        australia: "AU",
        germany: "DE",
        france: "FR",
        singapore: "SG",
        uae: "AE",
        "united arab emirates": "AE",
        japan: "JP",
    };
    return map[lower] || "IN";
}

const BookingForm = ({ currentUser, paymentIntent }: Props) => {
    const stripe = useStripe();
    const elements = useElements();
    const search = useSearchContext();
    const { hotelId } = useParams();

    const { showToast } = useAppContext();
    const queryClient = useQueryClient();
    const [paymentError, setPaymentError] = useState<string | null>(null);
    const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
    const [isBooked, setIsBooked] = useState(false);

    const { mutate: bookRoom, isLoading } = useMutation(
        apiClient.createRoomBooking,
        {
            onSuccess: async () => {
                setIsBooked(true);
                setPaymentError(null);
                showToast({ message: "Booking Saved!", type: "SUCCESS" });
                await queryClient.invalidateQueries([
                    "viewMyHotelById",
                    hotelId,
                ]);
                await queryClient.invalidateQueries([
                    "fetchHotelById",
                    hotelId,
                ]);
                await queryClient.invalidateQueries("searchHotels");
                await queryClient.invalidateQueries("fetchMyBookings");
                await queryClient.invalidateQueries("fetchOwnerOverview");
            },
            onError: (error: Error) => {
                const msg = error.message || "Error saving booking";
                setPaymentError(msg);
                showToast({ message: msg, type: "ERROR" });
            },
        }
    );

    const {
        handleSubmit,
        register,
        formState: { errors },
    } = useForm<BookingFormData>({
        defaultValues: {
            firstName: currentUser.firstName,
            lastName: currentUser.lastName,
            email: currentUser.email,
            phone: currentUser.phone || "",
            addressLine1: "",
            city: "",
            state: "",
            postalCode: "",
            country: "India",
            adultCount: search.adultCount,
            childCount: search.childCount,
            checkIn: search.checkIn.toISOString(),
            checkOut: search.checkOut.toISOString(),
            hotelId: hotelId,
            totalCost: paymentIntent.totalCost,
            paymentIntentId: paymentIntent.paymentIntentId,
        },
    });

    const onSubmit = async (formData: BookingFormData) => {
        if (
            !stripe ||
            !elements ||
            isConfirmingPayment ||
            isLoading ||
            isBooked
        ) {
            return;
        }

        setPaymentError(null);
        const cardElement = elements.getElement(CardElement);
        if (!cardElement) {
            setPaymentError("Payment card input is not ready.");
            return;
        }

        const fullName =
            `${formData.firstName || currentUser.firstName} ${formData.lastName || currentUser.lastName}`.trim() ||
            "Customer";
        const isoCountry = toIsoCountryCode(formData.country);
        const customerAddress = {
            line1: formData.addressLine1.trim() || "100 Main Street",
            city: formData.city.trim() || "Mumbai",
            state: formData.state.trim() || "Maharashtra",
            postal_code: formData.postalCode.trim() || "400001",
            country: isoCountry,
        };

        setIsConfirmingPayment(true);
        try {
            const result = await stripe.confirmCardPayment(
                paymentIntent.clientSecret,
                {
                    payment_method: {
                        card: cardElement as StripeCardElement,
                        billing_details: {
                            name: fullName,
                            email: formData.email || currentUser.email,
                            phone: formData.phone.trim(),
                            address: customerAddress,
                        },
                    },
                }
            );

            if (result.error) {
                const errMsg =
                    result.error.message ||
                    "Payment confirmation failed. Please check your card details.";
                setPaymentError(errMsg);
                showToast({ message: errMsg, type: "ERROR" });
                return;
            }

            if (result.paymentIntent?.status === "succeeded") {
                bookRoom({
                    ...formData,
                    paymentIntentId: result.paymentIntent.id,
                });
            } else {
                const statusMsg = `Payment status: ${result.paymentIntent?.status || "incomplete"}`;
                setPaymentError(statusMsg);
                showToast({ message: statusMsg, type: "ERROR" });
            }
        } catch (err) {
            const msg =
                err instanceof Error
                    ? err.message
                    : "Unexpected error confirming payment";
            setPaymentError(msg);
            showToast({ message: msg, type: "ERROR" });
        } finally {
            setIsConfirmingPayment(false);
        }
    };

    const isSubmitting = isLoading || isConfirmingPayment;

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="grid grid-cols-1 gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
            <span className="text-2xl sm:text-3xl font-bold text-slate-900">
                Confirm Your Details
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-gray-700 text-sm font-bold flex-1">
                    First Name
                    <input
                        className="mt-1 border border-slate-300 rounded-lg w-full py-2 px-3 text-gray-700 bg-gray-100 font-normal"
                        type="text"
                        readOnly
                        {...register("firstName")}
                    />
                </label>
                <label className="text-gray-700 text-sm font-bold flex-1">
                    Last Name
                    <input
                        className="mt-1 border border-slate-300 rounded-lg w-full py-2 px-3 text-gray-700 bg-gray-100 font-normal"
                        type="text"
                        readOnly
                        {...register("lastName")}
                    />
                </label>
                <label className="text-gray-700 text-sm font-bold flex-1">
                    Email
                    <input
                        className="mt-1 border border-slate-300 rounded-lg w-full py-2 px-3 text-gray-700 bg-gray-100 font-normal"
                        type="email"
                        readOnly
                        {...register("email")}
                    />
                </label>
                <label className="text-gray-700 text-sm font-bold flex-1">
                    Phone Number *
                    <input
                        className="mt-1 border border-slate-300 rounded-lg w-full py-2 px-3 text-gray-800 bg-white font-normal"
                        type="tel"
                        placeholder="+91 98765 43210"
                        {...register("phone", {
                            required: "*Phone number is required",
                            minLength: {
                                value: 7,
                                message: "Enter a valid phone number",
                            },
                        })}
                    />
                    {errors.phone && (
                        <span className="text-red-500 text-xs">
                            {errors.phone.message}
                        </span>
                    )}
                </label>
            </div>

            {/* Customer Billing Address (Required for Stripe India compliance) */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-bold text-slate-800">
                    Billing Address
                </h3>
                <label className="text-gray-700 text-sm font-bold block">
                    Address Line 1 *
                    <input
                        type="text"
                        placeholder="House / Flat No., Street, Area"
                        className="mt-1 border border-slate-300 rounded-lg w-full py-2 px-3 text-gray-800 bg-white font-normal"
                        {...register("addressLine1", {
                            required: "*Billing address is required",
                        })}
                    />
                    {errors.addressLine1 && (
                        <span className="text-red-500 text-xs">
                            {errors.addressLine1.message}
                        </span>
                    )}
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <label className="text-gray-700 text-sm font-bold">
                        City *
                        <input
                            type="text"
                            placeholder="City"
                            className="mt-1 border border-slate-300 rounded-lg w-full py-2 px-3 text-gray-800 bg-white font-normal"
                            {...register("city", {
                                required: "*City is required",
                            })}
                        />
                        {errors.city && (
                            <span className="text-red-500 text-xs">
                                {errors.city.message}
                            </span>
                        )}
                    </label>

                    <label className="text-gray-700 text-sm font-bold">
                        State *
                        <input
                            type="text"
                            placeholder="State"
                            className="mt-1 border border-slate-300 rounded-lg w-full py-2 px-3 text-gray-800 bg-white font-normal"
                            {...register("state", {
                                required: "*State is required",
                            })}
                        />
                        {errors.state && (
                            <span className="text-red-500 text-xs">
                                {errors.state.message}
                            </span>
                        )}
                    </label>

                    <label className="text-gray-700 text-sm font-bold">
                        PIN / Postal Code *
                        <input
                            type="text"
                            placeholder="PIN / ZIP"
                            className="mt-1 border border-slate-300 rounded-lg w-full py-2 px-3 text-gray-800 bg-white font-normal"
                            {...register("postalCode", {
                                required: "*PIN/Postal code is required",
                            })}
                        />
                        {errors.postalCode && (
                            <span className="text-red-500 text-xs">
                                {errors.postalCode.message}
                            </span>
                        )}
                    </label>

                    <label className="text-gray-700 text-sm font-bold">
                        Country *
                        <input
                            type="text"
                            placeholder="India"
                            className="mt-1 border border-slate-300 rounded-lg w-full py-2 px-3 text-gray-800 bg-white font-normal"
                            {...register("country", {
                                required: "*Country is required",
                            })}
                        />
                        {errors.country && (
                            <span className="text-red-500 text-xs">
                                {errors.country.message}
                            </span>
                        )}
                    </label>
                </div>
            </div>

            <div className="space-y-2">
                <h2 className="text-xl font-semibold text-slate-900">
                    Your Price Summary
                </h2>
                <div className="bg-blue-100 border border-blue-200 p-4 rounded-xl">
                    <div className="font-bold text-lg text-slate-900">
                        Total Cost: ₹ {paymentIntent.totalCost.toFixed(2)}
                    </div>
                    <div className="text-xs text-slate-600">
                        Includes taxes and charges
                    </div>
                </div>
            </div>

            <div className="space-y-2">
                <h3 className="text-xl font-semibold text-slate-900">
                    Payment Details
                </h3>
                <CardElement
                    id="payment-element"
                    className="border border-slate-300 rounded-xl p-3 text-sm bg-white"
                />
            </div>

            {paymentError && (
                <div
                    role="alert"
                    className="bg-red-50 border border-red-300 text-red-700 px-4 py-2.5 rounded-xl text-sm font-medium"
                >
                    {paymentError}
                </div>
            )}

            <div className="flex justify-end">
                <button
                    disabled={isSubmitting || isBooked}
                    type="submit"
                    className="bg-blue-600 text-white py-2.5 px-6 font-bold hover:bg-blue-500 text-base disabled:bg-gray-400 rounded-xl transition"
                >
                    {isBooked
                        ? "Booking Confirmed"
                        : isSubmitting
                          ? "Booking..."
                          : "Confirm Booking"}
                </button>
            </div>
        </form>
    );
};

export default BookingForm;
