import { FormEvent, useState } from "react";
import { useSearchContext } from "../contexts/SearchContext";
import { BiWorld } from "react-icons/bi";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { useNavigate } from "react-router-dom";

const SearchBar = () => {
    const search = useSearchContext();
    const navigate = useNavigate();

    const [destination, setDestination] = useState<string>(search.destination);
    const [checkIn, setCheckIn] = useState<Date>(search.checkIn);
    const [checkOut, setCheckOut] = useState<Date>(search.checkOut);
    const [adultCount, setAdultCount] = useState<number>(search.adultCount);
    const [childCount, setChildCount] = useState<number>(search.childCount);

    const handleCheckInChange = (date: Date | null) => {
        if (!date) return;
        setCheckIn(date);
        if (checkOut <= date) {
            setCheckOut(new Date(date.getTime() + 24 * 60 * 60 * 1000));
        }
    };

    const handleCheckOutChange = (date: Date | null) => {
        if (!date) return;
        if (date <= checkIn) {
            setCheckOut(new Date(checkIn.getTime() + 24 * 60 * 60 * 1000));
        } else {
            setCheckOut(date);
        }
    };

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        search.saveSearchValues(
            destination,
            checkIn,
            checkOut,
            adultCount,
            childCount
        );
        navigate("/search");
    };

    const handleClear = () => {
        const now = new Date();
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        setDestination("");
        setCheckIn(now);
        setCheckOut(tomorrow);
        setAdultCount(1);
        setChildCount(0);
        search.clearSearchValues();
    };

    const minDate = new Date();
    const maxDate = new Date();
    maxDate.setFullYear(maxDate.getFullYear() + 1);

    return (
        <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 -mt-6 relative z-10 p-3.5 bg-white border border-slate-200 rounded-2xl shadow-lg items-center gap-3"
        >
            <div className="flex flex-row items-center flex-1 bg-slate-50 border border-slate-200 p-2.5 rounded-xl">
                <BiWorld size={20} className="mr-2 text-slate-500 shrink-0" />
                <input
                    aria-label="Destination"
                    placeholder="Where are you going?"
                    className="text-sm w-full bg-transparent focus:outline-none text-slate-800"
                    value={destination}
                    onChange={(event) => setDestination(event.target.value)}
                />
            </div>

            <div className="flex bg-slate-50 border border-slate-200 px-3 py-2 gap-3 rounded-xl">
                <label className="items-center flex flex-1 text-xs sm:text-sm text-slate-700">
                    Adults:
                    <input
                        type="number"
                        className="w-full p-0.5 ml-1 bg-transparent focus:outline-none font-bold text-slate-900"
                        min={1}
                        max={50}
                        value={adultCount}
                        onChange={(event) =>
                            setAdultCount(
                                Math.max(
                                    1,
                                    parseInt(event.target.value, 10) || 1
                                )
                            )
                        }
                    />
                </label>

                <label className="items-center flex flex-1 text-xs sm:text-sm text-slate-700">
                    Children:
                    <input
                        type="number"
                        className="w-full p-0.5 ml-1 bg-transparent focus:outline-none font-bold text-slate-900"
                        min={0}
                        max={50}
                        value={childCount}
                        onChange={(event) =>
                            setChildCount(
                                Math.max(
                                    0,
                                    parseInt(event.target.value, 10) || 0
                                )
                            )
                        }
                    />
                </label>
            </div>

            <div>
                <DatePicker
                    selected={checkIn}
                    onChange={handleCheckInChange}
                    selectsStart
                    startDate={checkIn}
                    endDate={checkOut}
                    minDate={minDate}
                    maxDate={maxDate}
                    placeholderText="Check-In Date"
                    className="min-w-full bg-slate-50 border border-slate-200 p-2.5 text-sm focus:outline-none rounded-xl"
                    wrapperClassName="min-w-full"
                />
            </div>

            <div>
                <DatePicker
                    selected={checkOut}
                    onChange={handleCheckOutChange}
                    selectsEnd
                    startDate={checkIn}
                    endDate={checkOut}
                    minDate={checkIn}
                    maxDate={maxDate}
                    placeholderText="Check-out Date"
                    className="min-w-full bg-slate-50 border border-slate-200 p-2.5 text-sm focus:outline-none rounded-xl"
                    wrapperClassName="min-w-full"
                />
            </div>

            <div className="flex gap-2 items-center sm:col-span-2 lg:col-span-1">
                <button
                    type="submit"
                    className="flex-1 rounded-xl bg-blue-600 text-white py-2.5 px-4 font-bold text-sm hover:bg-blue-500 transition"
                >
                    Search
                </button>
                <button
                    type="button"
                    onClick={handleClear}
                    className="rounded-xl bg-slate-200 text-slate-700 py-2.5 px-3 font-bold text-sm hover:bg-slate-300 transition"
                >
                    Clear
                </button>
            </div>
        </form>
    );
};

export default SearchBar;
