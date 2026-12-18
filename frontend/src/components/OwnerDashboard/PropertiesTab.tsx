import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "react-query";
import * as apiClient from "../../api-client";
import { OwnerPropertyPerformance } from "../../../../backend/src/shared/types";
import { useAppContext } from "../../contexts/AppContext";
import { AiFillStar } from "react-icons/ai";

type Props = {
    properties: OwnerPropertyPerformance[];
};

const PropertiesTab = ({ properties }: Props) => {
    const { showToast } = useAppContext();
    const queryClient = useQueryClient();

    const availabilityMutation = useMutation(
        ({
            hotelId,
            isAvailable,
        }: {
            hotelId: string;
            isAvailable: boolean;
        }) => apiClient.updateMyHotelAvailability(hotelId, { isAvailable }),
        {
            onSuccess: () => {
                showToast({
                    message: "Property availability updated",
                    type: "SUCCESS",
                });
                queryClient.invalidateQueries("fetchOwnerOverview");
                queryClient.invalidateQueries("fetchMyHotels");
            },
            onError: (err: Error) => {
                showToast({ message: err.message, type: "ERROR" });
            },
        }
    );

    const deleteMutation = useMutation(apiClient.deleteMyHotelById, {
        onSuccess: () => {
            showToast({
                message: "Property deleted successfully",
                type: "SUCCESS",
            });
            queryClient.invalidateQueries("fetchOwnerOverview");
            queryClient.invalidateQueries("fetchMyHotels");
        },
        onError: (err: Error) => {
            showToast({ message: err.message, type: "ERROR" });
        },
    });

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                <div>
                    <h3 className="text-lg font-bold text-[#3e3e3e]">
                        Property Portfolio Management ({properties.length})
                    </h3>
                    <p className="text-xs text-slate-500">
                        Manage property listings, nightly rates, availability,
                        and property-level booking performance
                    </p>
                </div>
                <Link
                    to="/add-hotel"
                    className="bg-[#66fcf2] text-[#3e3e3e] font-bold text-sm px-4 py-2 rounded-xl hover:opacity-90"
                >
                    + Add New Property
                </Link>
            </div>

            {properties.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                    <p className="text-slate-600 font-medium">
                        You do not have any properties listed yet.
                    </p>
                    <Link
                        to="/add-hotel"
                        className="inline-block bg-blue-600 text-white font-bold text-sm px-4 py-2 rounded-lg hover:bg-blue-500"
                    >
                        Create Your First Listing
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-5">
                    {properties.map((prop) => (
                        <div
                            key={prop.hotelId}
                            className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row gap-6 justify-between"
                        >
                            <div className="flex flex-col sm:flex-row gap-5 flex-1">
                                {prop.imageUrl && (
                                    <img
                                        src={prop.imageUrl}
                                        alt={prop.name}
                                        className="w-full sm:w-44 h-36 object-cover rounded-lg shrink-0"
                                    />
                                )}
                                <div className="space-y-2 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                            <AiFillStar className="fill-amber-500" />
                                            {prop.starRating > 0
                                                ? `${Number(prop.starRating).toFixed(1)} (${
                                                      prop.ratingCount || 1
                                                  })`
                                                : "Unrated"}
                                        </span>
                                        <span className="text-xs px-2 py-0.5 bg-slate-100 rounded text-slate-700 font-semibold">
                                            {prop.type}
                                        </span>
                                        <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-blue-50 text-blue-700">
                                            Capacity:{" "}
                                            {prop.availableAdults ??
                                                prop.adultCount}
                                            /{prop.adultCount ?? 2} Adults,{" "}
                                            {prop.availableChildren ??
                                                prop.childCount ??
                                                0}
                                            /{prop.childCount ?? 0} Children
                                        </span>
                                        <span
                                            className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                                                prop.isAvailable
                                                    ? "bg-green-100 text-green-800"
                                                    : "bg-amber-100 text-amber-800"
                                            }`}
                                        >
                                            {prop.isAvailable
                                                ? "Accepting Bookings"
                                                : "Bookings Paused"}
                                        </span>
                                    </div>
                                    <h4 className="text-xl font-bold text-[#3e3e3e]">
                                        {prop.name}
                                    </h4>
                                    <p className="text-xs text-slate-500">
                                        📍{" "}
                                        {[
                                            prop.addressLine1,
                                            prop.city,
                                            prop.state,
                                            prop.country,
                                            prop.pinCode,
                                        ]
                                            .filter(Boolean)
                                            .join(", ")}{" "}
                                        • ${prop.pricePerNight.toFixed(2)} /
                                        night
                                    </p>

                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
                                        <div className="bg-slate-50 p-2.5 rounded border border-slate-100">
                                            <div className="text-slate-500">
                                                Total Bookings
                                            </div>
                                            <div className="font-bold text-sm text-slate-800">
                                                {prop.totalBookings}{" "}
                                                <span className="text-[11px] font-normal text-blue-600">
                                                    ({prop.activeBookings}{" "}
                                                    active)
                                                </span>
                                            </div>
                                        </div>
                                        <div className="bg-slate-50 p-2.5 rounded border border-slate-100">
                                            <div className="text-slate-500">
                                                30d Occupancy
                                            </div>
                                            <div className="font-bold text-sm text-slate-800">
                                                {prop.occupancyRate}%
                                            </div>
                                        </div>
                                        <div className="bg-slate-50 p-2.5 rounded border border-slate-100">
                                            <div className="text-slate-500">
                                                Gross Revenue
                                            </div>
                                            <div className="font-bold text-sm text-slate-800">
                                                $
                                                {prop.grossBookingValue.toFixed(
                                                    2
                                                )}
                                            </div>
                                        </div>
                                        <div className="bg-slate-50 p-2.5 rounded border border-slate-100">
                                            <div className="text-slate-500">
                                                Net Earnings
                                            </div>
                                            <div className="font-bold text-sm text-emerald-700">
                                                ${prop.ownerEarnings.toFixed(2)}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex sm:flex-row md:flex-col justify-end gap-2 shrink-0">
                                <Link
                                    to={`/edit-hotel/${prop.hotelId}`}
                                    className="text-center text-xs font-bold bg-[#9df8f2] text-[#3e3e3e] px-4 py-2 rounded-lg hover:bg-[#62f5eb]"
                                >
                                    Edit Property
                                </Link>
                                <Link
                                    to={`/detail/${prop.hotelId}`}
                                    className="text-center text-xs font-semibold bg-slate-100 text-slate-700 px-4 py-2 rounded-lg hover:bg-slate-200"
                                >
                                    Public Listing
                                </Link>
                                <button
                                    type="button"
                                    disabled={availabilityMutation.isLoading}
                                    onClick={() =>
                                        availabilityMutation.mutate({
                                            hotelId: prop.hotelId,
                                            isAvailable: !prop.isAvailable,
                                        })
                                    }
                                    className="text-xs font-semibold bg-amber-100 text-amber-900 px-4 py-2 rounded-lg hover:bg-amber-200"
                                >
                                    {prop.isAvailable
                                        ? "Pause Availability"
                                        : "Resume Availability"}
                                </button>
                                <button
                                    type="button"
                                    disabled={deleteMutation.isLoading}
                                    onClick={() =>
                                        deleteMutation.mutate(prop.hotelId)
                                    }
                                    className="text-xs font-semibold bg-red-100 text-red-700 px-4 py-2 rounded-lg hover:bg-red-200"
                                >
                                    Delete Property
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default PropertiesTab;

