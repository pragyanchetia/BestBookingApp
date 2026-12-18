import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "react-query";
import { useParams } from "react-router-dom";
import * as apiClient from "./../api-client";
import { AiFillStar } from "react-icons/ai";
import GuestInfoForm from "../forms/GuestInfoForm/GuestInfoForm";
import { useSearchContext } from "../contexts/SearchContext";
import { useAppContext } from "../contexts/AppContext";

const Detail = () => {
    const { hotelId } = useParams();
    const search = useSearchContext();
    const { isLoggedIn, userRole, showToast } = useAppContext();
    const queryClient = useQueryClient();

    const [selectedRating, setSelectedRating] = useState<number>(5);
    const [ratingComment, setRatingComment] = useState<string>("");

    const checkInIso = search.checkIn ? search.checkIn.toISOString() : undefined;
    const checkOutIso = search.checkOut
        ? search.checkOut.toISOString()
        : undefined;

    const {
        data: hotel,
        isLoading,
        isError,
    } = useQuery(
        ["viewMyHotelById", hotelId, checkInIso, checkOutIso],
        () => apiClient.viewMyHotelById(hotelId || "", checkInIso, checkOutIso),
        {
            enabled: !!hotelId,
        }
    );

    const ratingMutation = useMutation(
        ({ rating, comment }: { rating: number; comment: string }) =>
            apiClient.submitHotelRating({
                hotelId: hotelId || "",
                rating,
                comment,
            }),
        {
            onSuccess: async () => {
                showToast({
                    message: "Thank you! Hotel rating updated.",
                    type: "SUCCESS",
                });
                setRatingComment("");
                await queryClient.invalidateQueries(["viewMyHotelById", hotelId]);
                await queryClient.invalidateQueries("searchHotels");
                await queryClient.invalidateQueries("fetchQuery");
                await queryClient.invalidateQueries("fetchOwnerOverview");
            },
            onError: (err: Error) => {
                showToast({ message: err.message, type: "ERROR" });
            },
        }
    );

    if (isLoading) {
        return (
            <div className="p-8 text-center text-slate-600">
                Loading hotel details...
            </div>
        );
    }

    if (isError || !hotel) {
        return (
            <div className="p-8 text-center text-red-600 border border-red-200 rounded-lg bg-red-50">
                Hotel not found or unavailable.
            </div>
        );
    }

    const availableAdults = hotel.availableAdults ?? hotel.adultCount;
    const availableChildren = hotel.availableChildren ?? hotel.childCount;
    const fullAddress = [
        hotel.addressLine1,
        hotel.city,
        hotel.state,
        hotel.country,
        hotel.pinCode,
    ]
        .filter(Boolean)
        .join(", ");

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                            <AiFillStar className="fill-amber-500 text-sm" />
                            {hotel.starRating > 0
                                ? `${Number(hotel.starRating).toFixed(1)} (${
                                      hotel.ratingCount ||
                                      hotel.ratings?.length ||
                                      1
                                  } ${
                                      (hotel.ratingCount ||
                                          hotel.ratings?.length ||
                                          1) === 1
                                          ? "rating"
                                          : "ratings"
                                  })`
                                : "No ratings yet"}
                        </span>
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                            {hotel.type}
                        </span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                        {hotel.name}
                    </h1>
                    <p
                        className="text-sm text-slate-600"
                        data-testid="hotel-full-address"
                    >
                        📍 {fullAddress}
                    </p>
                </div>

                <div
                    className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-left sm:text-right shrink-0"
                    data-testid="hotel-remaining-capacity"
                >
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Remaining Guest Capacity
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                        {availableAdults} / {hotel.adultCount} Adults •{" "}
                        {availableChildren} / {hotel.childCount} Children
                    </div>
                    <div className="text-[11px] text-slate-500">
                        {availableAdults > 0
                            ? "Available for selected dates"
                            : "Fully booked for selected dates"}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {hotel.imageUrls.map((image) => (
                    <div key={image} className="h-[240px] sm:h-[280px]">
                        <img
                            src={image}
                            alt={hotel.name}
                            className="rounded-xl w-full h-full object-cover object-center shadow-sm"
                        />
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {hotel.facilities.map((facility) => (
                    <div
                        key={facility}
                        className="border border-slate-200 bg-slate-50 rounded-lg p-3 text-sm font-medium text-slate-700"
                    >
                        ✓ {facility}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6">
                <div className="space-y-6">
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                        <h2 className="text-lg font-bold text-slate-900 mb-2">
                            About This Property
                        </h2>
                        <div className="whitespace-pre-line text-slate-700 leading-relaxed text-sm sm:text-base">
                            {hotel.description}
                        </div>
                    </div>

                    {/* User Rating & Reviews Section */}
                    <div
                        className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-5"
                        data-testid="hotel-ratings-section"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">
                                    Guest Ratings & Reviews
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Ratings are submitted by guests and update dynamically.
                                </p>
                            </div>
                            <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                                <AiFillStar className="fill-amber-500 text-lg" />
                                <span
                                    className="font-bold text-slate-900"
                                    data-testid="hotel-average-rating"
                                >
                                    {hotel.starRating > 0
                                        ? Number(hotel.starRating).toFixed(1)
                                        : "Unrated"}
                                </span>
                                <span className="text-xs text-slate-500">
                                    ({hotel.ratingCount || hotel.ratings?.length || 0} reviews)
                                </span>
                            </div>
                        </div>

                        {isLoggedIn && userRole === "user" && (
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    ratingMutation.mutate({
                                        rating: selectedRating,
                                        comment: ratingComment,
                                    });
                                }}
                                className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
                                data-testid="user-rating-form"
                            >
                                <div className="text-sm font-bold text-slate-800">
                                    Rate This Hotel
                                </div>
                                <div className="flex items-center gap-2">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            type="button"
                                            data-testid={`rate-star-${star}`}
                                            onClick={() => setSelectedRating(star)}
                                            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold border transition ${
                                                selectedRating >= star
                                                    ? "bg-amber-400 text-slate-950 border-amber-500"
                                                    : "bg-white text-slate-500 border-slate-300 hover:bg-slate-100"
                                            }`}
                                        >
                                            {star} ★
                                        </button>
                                    ))}
                                </div>
                                <textarea
                                    rows={2}
                                    value={ratingComment}
                                    onChange={(e) =>
                                        setRatingComment(e.target.value)
                                    }
                                    placeholder="Share your experience with this hotel (optional)..."
                                    className="w-full border border-slate-300 rounded-lg p-2.5 text-sm bg-white"
                                />
                                <button
                                    type="submit"
                                    disabled={ratingMutation.isLoading}
                                    className="bg-blue-600 text-white text-sm font-bold px-4 py-2 rounded-lg hover:bg-blue-500 disabled:bg-slate-400 transition"
                                >
                                    {ratingMutation.isLoading
                                        ? "Submitting..."
                                        : "Submit Rating"}
                                </button>
                            </form>
                        )}

                        {hotel.ratings && hotel.ratings.length > 0 ? (
                            <div className="space-y-3">
                                {hotel.ratings
                                    .slice()
                                    .reverse()
                                    .slice(0, 6)
                                    .map((rev, idx) => (
                                        <div
                                            key={`${rev.userId}-${idx}`}
                                            className="border border-slate-100 bg-slate-50/60 rounded-xl p-3.5 text-sm"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-slate-800">
                                                    {`${rev.firstName || ""} ${rev.lastName || ""}`.trim() ||
                                                        "Verified Guest"}
                                                </span>
                                                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                                                    {rev.rating} ★
                                                </span>
                                            </div>
                                            {rev.comment && (
                                                <p className="text-slate-600 mt-1 text-xs sm:text-sm">
                                                    {rev.comment}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                            </div>
                        ) : (
                            <p className="text-sm text-slate-500">
                                No guest reviews yet. Be the first guest to rate this property!
                            </p>
                        )}
                    </div>
                </div>

                <div className="h-fit">
                    <GuestInfoForm
                        pricePerNight={hotel.pricePerNight}
                        hotelId={hotel._id}
                        maxAdults={availableAdults}
                        maxChildren={availableChildren}
                        totalAdultLimit={hotel.adultCount}
                        totalChildLimit={hotel.childCount}
                    />
                </div>
            </div>
        </div>
    );
};

export default Detail;
