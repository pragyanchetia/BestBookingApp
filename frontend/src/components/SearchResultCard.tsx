import { Link } from "react-router-dom";
import { HotelType } from "../../../backend/src/shared/types";
import { AiFillStar } from "react-icons/ai";

type Props = {
    hotel: HotelType;
};

const SearchResultsCard = ({ hotel }: Props) => {
    const availableAdults = hotel.availableAdults ?? hotel.adultCount;
    const availableChildren = hotel.availableChildren ?? hotel.childCount;
    const addressSummary = [
        hotel.addressLine1,
        hotel.city,
        hotel.state,
        hotel.country,
        hotel.pinCode,
    ]
        .filter(Boolean)
        .join(", ");

    return (
        <div className="grid grid-cols-1 md:grid-cols-[2fr_3fr] border border-slate-200 rounded-2xl shadow-sm bg-white p-5 sm:p-6 gap-6">
            <div className="w-full h-[220px] sm:h-[260px]">
                <img
                    src={hotel.imageUrls[0]}
                    alt={hotel.name}
                    className="w-full h-full object-cover object-center rounded-xl"
                />
            </div>
            <div className="flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                            <AiFillStar className="fill-amber-500" />
                            {hotel.starRating > 0
                                ? `${Number(hotel.starRating).toFixed(1)} (${
                                      hotel.ratingCount ||
                                      hotel.ratings?.length ||
                                      1
                                  })`
                                : "Unrated"}
                        </span>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {hotel.type}
                        </span>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                            Capacity Left: {availableAdults}/{hotel.adultCount} Adults
                            {hotel.childCount > 0
                                ? `, ${availableChildren}/${hotel.childCount} Kids`
                                : ""}
                        </span>
                    </div>
                    <Link
                        to={`/detail/${hotel._id}`}
                        className="text-xl sm:text-2xl font-bold text-slate-900 hover:text-blue-600 transition block"
                    >
                        {hotel.name}
                    </Link>
                    <div className="text-xs text-slate-500">
                        📍 {addressSummary}
                    </div>
                </div>

                <div className="line-clamp-3 text-sm text-slate-600">
                    {hotel.description}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {hotel.facilities.slice(0, 3).map((facility) => (
                            <span
                                key={facility}
                                className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-semibold text-xs whitespace-nowrap"
                            >
                                {facility}
                            </span>
                        ))}
                        {hotel.facilities.length > 3 && (
                            <span className="text-xs text-slate-500 font-medium">
                                +{hotel.facilities.length - 3} more
                            </span>
                        )}
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <span className="font-bold text-slate-900 text-base">
                            £{hotel.pricePerNight}{" "}
                            <span className="text-xs font-normal text-slate-500">
                                / night
                            </span>
                        </span>
                        <Link
                            to={`/detail/${hotel._id}`}
                            className="bg-blue-600 text-white px-4 py-2 font-bold text-sm sm:text-base hover:bg-blue-500 rounded-xl transition"
                        >
                            View More
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SearchResultsCard;
