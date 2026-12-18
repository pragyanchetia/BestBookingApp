import { useQuery } from "react-query";
import { useSearchContext } from "../contexts/SearchContext";
import * as apiClient from "../api-client";
import { useState } from "react";
import SearchResultsCard from "../components/SearchResultCard";
import Pagination from "../components/Pagination";
import StarRatingFilter from "../components/starRatingFilter";
import FacilitiesFilter from "../components/FacilitiesFilter";
import HotelTypesFilter from "../components/HotelTypesFilter";
import PriceFilter from "../components/PriceFilter";

const Search = () => {
    const search = useSearchContext();
    const [page, setPage] = useState<number>(1);
    const [selectedStars, setSelectedStars] = useState<string[]>([]);
    const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
    const [selectedHotelTypes, setSelectedHotelTypes] = useState<string[]>([]);
    const [selectedPrice, setSelectedPrice] = useState<number | undefined>();
    const [sortOption, setSortOption] = useState<string>("");

    const searchParams = {
        destination: search.destination,
        checkIn: search.checkIn.toISOString(),
        checkOut: search.checkOut.toISOString(),
        adultCount: search.adultCount.toString(),
        childCount: search.childCount.toString(),
        page: page.toString(),
        stars: selectedStars,
        types: selectedHotelTypes,
        facilities: selectedFacilities,
        maxPrice: selectedPrice?.toString(),
        sortOption,
    };

    const {
        data: hotelData,
        isLoading,
        isError,
    } = useQuery(["searchHotels", searchParams], () =>
        apiClient.searchHotels(searchParams)
    );

    const handleStarsChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const starRating = event.target.value;
        setPage(1);
        setSelectedStars((prevStars) =>
            event.target.checked
                ? [...prevStars, starRating]
                : prevStars.filter((star) => star !== starRating)
        );
    };

    const handleFacilityChange = (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const facility = event.target.value;
        setPage(1);
        setSelectedFacilities((prevFacilities) =>
            event.target.checked
                ? [...prevFacilities, facility]
                : prevFacilities.filter(
                      (prevFacility) => prevFacility !== facility
                  )
        );
    };

    const handleHotelTypeChange = (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const hotelType = event.target.value;
        setPage(1);
        setSelectedHotelTypes((prevHotelTypes) =>
            event.target.checked
                ? [...prevHotelTypes, hotelType]
                : prevHotelTypes.filter((hotel) => hotel !== hotelType)
        );
    };

    const handlePriceChange = (value?: number) => {
        setPage(1);
        setSelectedPrice(value);
    };

    const handleSortChange = (value: string) => {
        setPage(1);
        setSortOption(value);
    };

    const handleResetFilters = () => {
        setSelectedStars([]);
        setSelectedFacilities([]);
        setSelectedHotelTypes([]);
        setSelectedPrice(undefined);
        setSortOption("");
        setPage(1);
    };

    const hasActiveFilters =
        selectedStars.length > 0 ||
        selectedFacilities.length > 0 ||
        selectedHotelTypes.length > 0 ||
        selectedPrice !== undefined ||
        sortOption !== "";

    return (
        <div className="grid grid-cols-1 lg:grid-cols-[250px_1fr] gap-5">
            <div className="rounded-lg border border-slate-300 p-5 h-fit block lg:sticky top-10">
                <div className="space-y-5">
                    <div className="flex justify-between items-center border-b border-slate-300 pb-4">
                        <h3 className="text-lg font-semibold">Filter By:</h3>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className="text-xs text-blue-600 hover:underline font-semibold"
                            >
                                Reset All
                            </button>
                        )}
                    </div>
                    <StarRatingFilter
                        selectedStars={selectedStars}
                        onChange={handleStarsChange}
                    />
                    <FacilitiesFilter
                        selectedFacilities={selectedFacilities}
                        onChange={handleFacilityChange}
                    />
                    <HotelTypesFilter
                        selectedHotelTypes={selectedHotelTypes}
                        onChange={handleHotelTypeChange}
                    />
                    <PriceFilter
                        selectedPrice={selectedPrice}
                        onChange={handlePriceChange}
                    />
                </div>
            </div>

            <div className="flex flex-col gap-5">
                <div className="flex flex-col space-y-2 sm:flex-row justify-between items-center">
                    <span className="text-xl font-bold">
                        {hotelData?.pagination.total ?? 0} Hotels found
                        {search.destination ? ` in ${search.destination}` : ""}
                    </span>
                    <select
                        aria-label="Sort By"
                        value={sortOption}
                        onChange={(event) =>
                            handleSortChange(event.target.value)
                        }
                        className="p-2 border rounded-md"
                    >
                        <option value="">Sort By</option>
                        <option value="starRating">Star Rating</option>
                        <option value="pricePerNightAsc">
                            Price Per Night (low to high)
                        </option>
                        <option value="pricePerNightDesc">
                            Price Per Night (high to low)
                        </option>
                    </select>
                </div>

                {isLoading && (
                    <div className="p-8 text-center text-slate-600 border rounded-lg">
                        Loading hotels...
                    </div>
                )}

                {isError && (
                    <div
                        role="alert"
                        className="p-8 text-center text-red-600 border border-red-300 bg-red-50 rounded-lg"
                    >
                        Unable to load hotel search results. Please try again.
                    </div>
                )}

                {!isLoading &&
                    !isError &&
                    hotelData &&
                    hotelData.data.length === 0 && (
                        <div className="p-8 text-center text-slate-600 border rounded-lg">
                            No hotels match your current search or filter
                            criteria.
                        </div>
                    )}

                {hotelData?.data.map((hotel) => (
                    <SearchResultsCard key={hotel._id} hotel={hotel} />
                ))}
                <div>
                    <Pagination
                        page={hotelData?.pagination.page || 1}
                        pages={hotelData?.pagination.pages || 1}
                        onPageChange={(newPage) => setPage(newPage)}
                    />
                </div>
            </div>
        </div>
    );
};

export default Search;
