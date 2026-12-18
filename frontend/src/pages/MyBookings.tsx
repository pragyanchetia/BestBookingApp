import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "react-query";
import * as apiClient from "../api-client";
import { useAppContext } from "../contexts/AppContext";
import { Link } from "react-router-dom";

const MyBookings = () => {
    const { showToast } = useAppContext();
    const queryClient = useQueryClient();
    const [ratingByHotel, setRatingByHotel] = useState<Record<string, number>>(
        {}
    );

    const {
        data: hotels,
        isLoading,
        isError,
    } = useQuery("fetchMyBookings", apiClient.fetchMyBookings);

    const cancelMutation = useMutation(apiClient.cancelCustomerBooking, {
        onSuccess: async () => {
            showToast({
                message: "Booking cancelled successfully",
                type: "SUCCESS",
            });
            await queryClient.invalidateQueries("fetchMyBookings");
            await queryClient.invalidateQueries("searchHotels");
            await queryClient.invalidateQueries("fetchOwnerOverview");
        },
        onError: (err: Error) => {
            showToast({ message: err.message, type: "ERROR" });
        },
    });

    const rateMutation = useMutation(
        ({ hotelId, rating }: { hotelId: string; rating: number }) =>
            apiClient.submitHotelRating({ hotelId, rating }),
        {
            onSuccess: async () => {
                showToast({
                    message: "Hotel rating updated!",
                    type: "SUCCESS",
                });
                await queryClient.invalidateQueries("fetchMyBookings");
                await queryClient.invalidateQueries("searchHotels");
                await queryClient.invalidateQueries("fetchQuery");
            },
            onError: (err: Error) => {
                showToast({ message: err.message, type: "ERROR" });
            },
        }
    );

    if (isLoading) {
        return (
            <div className="p-8 text-center text-slate-600">
                Loading your bookings...
            </div>
        );
    }

    if (isError) {
        return (
            <div className="p-8 text-center text-red-600">
                Unable to load your bookings.
            </div>
        );
    }

    if (!hotels || hotels.length === 0) {
        return <span>No Bookings Found</span>;
    }

    const now = new Date();

    return (
        <div className="space-y-5">
            <h1 className="text-3xl font-bold text-slate-900">My Bookings</h1>
            {hotels.map((hotel) => {
                const fullAddress = [
                    hotel.addressLine1,
                    hotel.city,
                    hotel.state,
                    hotel.country,
                    hotel.pinCode,
                ]
                    .filter(Boolean)
                    .join(", ");
                const currentStarChoice = ratingByHotel[hotel._id] || 5;

                return (
                    <div
                        key={hotel._id}
                        className="grid grid-cols-1 md:grid-cols-[240px_1fr] border border-slate-200 bg-white rounded-2xl p-6 gap-6 shadow-sm"
                    >
                        <div className="w-full h-[220px]">
                            <img
                                src={hotel.imageUrls[0]}
                                alt={hotel.name}
                                className="w-full h-full object-cover object-center rounded-xl"
                            />
                        </div>
                        <div className="flex flex-col gap-4">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3">
                                <div>
                                    <Link
                                        to={`/detail/${hotel._id}`}
                                        className="text-2xl font-bold text-slate-900 hover:text-blue-600"
                                    >
                                        {hotel.name}
                                    </Link>
                                    <div className="text-xs text-slate-500 mt-0.5">
                                        📍 {fullAddress}
                                    </div>
                                    <div className="text-xs font-semibold text-amber-700 mt-1">
                                        Current Rating:{" "}
                                        {hotel.starRating > 0
                                            ? `${Number(hotel.starRating).toFixed(1)} ★ (${hotel.ratingCount || 1} reviews)`
                                            : "Not rated yet"}
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                                    <span className="text-xs font-bold text-slate-700">
                                        Rate Stay:
                                    </span>
                                    <select
                                        value={currentStarChoice}
                                        onChange={(e) =>
                                            setRatingByHotel((prev) => ({
                                                ...prev,
                                                [hotel._id]: Number(
                                                    e.target.value
                                                ),
                                            }))
                                        }
                                        className="border border-slate-300 rounded-lg px-2 py-1 text-xs bg-white font-semibold"
                                    >
                                        {[5, 4, 3, 2, 1].map((s) => (
                                            <option key={s} value={s}>
                                                {s} ★
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        type="button"
                                        disabled={rateMutation.isLoading}
                                        onClick={() =>
                                            rateMutation.mutate({
                                                hotelId: hotel._id,
                                                rating: currentStarChoice,
                                            })
                                        }
                                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-3 py-1 rounded-lg transition"
                                    >
                                        Save Rating
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-3 overflow-y-auto max-h-[320px]">
                                {hotel.bookings.map((booking) => {
                                    const status =
                                        booking.status || "confirmed";
                                    const canCancel =
                                        status === "confirmed" &&
                                        new Date(booking.checkIn) > now;

                                    return (
                                        <div
                                            key={booking._id}
                                            className="border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50/50"
                                        >
                                            <div className="space-y-1 text-sm">
                                                <div>
                                                    <span className="font-bold mr-2">
                                                        Dates:
                                                    </span>
                                                    <span>
                                                        {new Date(
                                                            booking.checkIn
                                                        ).toDateString()}{" "}
                                                        -{" "}
                                                        {new Date(
                                                            booking.checkOut
                                                        ).toDateString()}
                                                    </span>
                                                </div>
                                                <div>
                                                    <span className="font-bold mr-2">
                                                        Guests:
                                                    </span>
                                                    <span>
                                                        {booking.adultCount}{" "}
                                                        adults,{" "}
                                                        {booking.childCount}{" "}
                                                        children
                                                    </span>
                                                </div>
                                                {booking.totalCost !==
                                                    undefined && (
                                                    <div className="text-sm text-slate-700">
                                                        <span className="font-bold mr-2">
                                                            Total Paid:
                                                        </span>
                                                        <span>
                                                            $
                                                            {Number(
                                                                booking.totalCost
                                                            ).toFixed(2)}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                                                        status ===
                                                            "cancelled" ||
                                                        status === "refunded"
                                                            ? "bg-red-100 text-red-700"
                                                            : status ===
                                                              "completed"
                                                            ? "bg-slate-200 text-slate-700"
                                                            : "bg-green-100 text-green-800"
                                                    }`}
                                                >
                                                    {status.replace("_", " ")}
                                                </span>
                                                {canCancel && (
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            cancelMutation.isLoading
                                                        }
                                                        onClick={() =>
                                                            cancelMutation.mutate(
                                                                {
                                                                    hotelId:
                                                                        hotel._id,
                                                                    bookingId:
                                                                        booking._id,
                                                                }
                                                            )
                                                        }
                                                        className="text-xs px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-500 font-semibold disabled:bg-gray-400"
                                                    >
                                                        Cancel Booking
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default MyBookings;
