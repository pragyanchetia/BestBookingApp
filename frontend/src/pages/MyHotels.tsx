import { useMutation, useQuery, useQueryClient } from "react-query";
import { Link } from "react-router-dom";
import * as apiClient from "../api-client";
import { BsBuilding, BsMap } from "react-icons/bs";
import { BiHotel, BiMoney, BiRupee, BiStar } from "react-icons/bi";
import { useAppContext } from "../contexts/AppContext";

const MyHotels = () => {
    const { showToast } = useAppContext();
    const queryClient = useQueryClient();

    const { data: hotelData, isLoading } = useQuery(
        "fetchMyHotels",
        apiClient.fetchMyHotels,
        {
            onError: () => {},
        }
    );

    const deleteMutation = useMutation(apiClient.deleteMyHotelById, {
        onSuccess: () => {
            showToast({
                message: "Hotel deleted successfully",
                type: "SUCCESS",
            });
            queryClient.invalidateQueries("fetchMyHotels");
        },
        onError: (err: Error) => {
            showToast({ message: err.message, type: "ERROR" });
        },
    });

    if (isLoading) {
        return (
            <div className="p-8 text-center text-slate-600">
                Loading your hotels...
            </div>
        );
    }

    if (!hotelData || hotelData.length === 0) {
        return (
            <div className="space-y-4">
                <span className="flex justify-between items-center">
                    <h1 className="text-3xl font-bold">My Hotels</h1>
                    <Link
                        to={"/add-hotel"}
                        className="flex bg-[#9df8f2] text-[#3e3e3e] text-sm sm:text-xl font-bold rounded-xl p-2 hover:bg-[#62f5eb]"
                    >
                        Add Hotel
                    </Link>
                </span>
                <span>No Hotel Found</span>
            </div>
        );
    }

    return (
        <div className="space-y-5">
            <span className="flex justify-between items-center flex-wrap gap-3">
                <h1 className="text-3xl font-bold">My Hotels</h1>
                <div className="flex items-center gap-3">
                    <Link
                        to={"/owner-dashboard"}
                        className="flex bg-[#3e3e3e] text-[#66fcf2] text-sm sm:text-base font-bold rounded-xl px-4 py-2 hover:opacity-90"
                    >
                        Owner Dashboard
                    </Link>
                    <Link
                        to={"/add-hotel"}
                        className="flex bg-[#9df8f2] text-[#3e3e3e] text-sm sm:text-xl font-bold rounded-xl p-2 hover:bg-[#62f5eb]"
                    >
                        Add Hotel
                    </Link>
                </div>
            </span>

            <div className="grid grid-cols-1 gap-8">
                {hotelData.map((hotel) => (
                    <div
                        key={hotel._id}
                        className="flex flex-col justify-between border border-slate-300 rounded-lg p-8 gap-5"
                    >
                        <div className="flex justify-between items-start">
                            <h2 className="text-2xl font-bold">{hotel.name}</h2>
                            <span
                                className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                                    hotel.isAvailable !== false
                                        ? "bg-green-100 text-green-800"
                                        : "bg-amber-100 text-amber-800"
                                }`}
                            >
                                {hotel.isAvailable !== false
                                    ? "Available"
                                    : "Unavailable"}
                            </span>
                        </div>
                        <div className="whitespace-pre-line line-clamp-4">
                            {hotel.description}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-5 gap-2 text-sm">
                            <div className="border border-slate-300 rounded-sm p-3 flex items-center hover:scale-95 duration-700">
                                <BsMap className="mr-2" />
                                {hotel.city}, {hotel.country}
                            </div>
                            <div className="border border-slate-300 rounded-sm p-3 flex items-center hover:scale-95 duration-700">
                                <BsBuilding className="mr-2" />
                                {hotel.type}
                            </div>
                            <div className="border border-slate-300 rounded-sm p-3 flex items-center hover:scale-95 duration-700">
                                <BiMoney className="mr-2" />
                                <BiRupee />
                                {hotel.pricePerNight}/N
                            </div>
                            <div className="border border-slate-300 rounded-sm p-3 flex items-center hover:scale-95 duration-700">
                                <BiHotel className="mr-2" />
                                {hotel.adultCount} adults, {hotel.childCount}{" "}
                                children
                            </div>
                            <div className="border border-slate-300 rounded-sm p-3 flex items-center hover:scale-95 duration-700">
                                <BiStar className="mr-2" />
                                {hotel.starRating} Star Rating
                            </div>
                        </div>

                        <span className="flex justify-end gap-3">
                            <button
                                type="button"
                                disabled={deleteMutation.isLoading}
                                onClick={() => deleteMutation.mutate(hotel._id)}
                                className="flex bg-red-100 text-red-700 text-sm font-semibold rounded-2xl px-3 py-2 hover:bg-red-200 disabled:opacity-50"
                            >
                                Delete
                            </button>
                            <Link
                                to={`/edit-hotel/${hotel._id}`}
                                className="flex bg-[#9df8f2] text-[#3e3e3e] text-sm font-semibold rounded-2xl p-2 hover:bg-[#62f5eb]"
                            >
                                View Details
                            </Link>
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default MyHotels;
