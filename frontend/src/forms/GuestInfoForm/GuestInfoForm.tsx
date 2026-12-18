import { useEffect } from "react";
import { useForm } from "react-hook-form";
import DatePicker from "react-datepicker";
import { useSearchContext } from "../../contexts/SearchContext";
import { useAppContext } from "../../contexts/AppContext";
import { useLocation, useNavigate } from "react-router-dom";

type Props = {
    hotelId: string;
    pricePerNight: number;
    maxAdults?: number;
    maxChildren?: number;
    totalAdultLimit?: number;
    totalChildLimit?: number;
};

type GuestInfoFormData = {
    checkIn: Date;
    checkOut: Date;
    adultCount: number;
    childCount: number;
};

const GuestInfoForm = ({
    hotelId,
    pricePerNight,
    maxAdults = 20,
    maxChildren = 20,
    totalAdultLimit,
    totalChildLimit,
}: Props) => {
    const search = useSearchContext();
    const { isLoggedIn } = useAppContext();
    const navigate = useNavigate();
    const location = useLocation();

    const {
        watch,
        register,
        handleSubmit,
        setValue,
        formState: { errors },
    } = useForm<GuestInfoFormData>({
        defaultValues: {
            checkIn: search.checkIn,
            checkOut: search.checkOut,
            adultCount: Math.min(search.adultCount, Math.max(1, maxAdults)),
            childCount: Math.min(search.childCount, Math.max(0, maxChildren)),
        },
    });

    const checkIn = watch("checkIn");
    const checkOut = watch("checkOut");
    const currentAdults = watch("adultCount");
    const currentChildren = watch("childCount");

    useEffect(() => {
        if (maxAdults > 0 && currentAdults > maxAdults) {
            setValue("adultCount", maxAdults);
        }
        if (currentChildren > maxChildren) {
            setValue("childCount", Math.max(0, maxChildren));
        }
    }, [maxAdults, maxChildren, currentAdults, currentChildren, setValue]);

    const minDate = new Date();
    const maxDate = new Date();
    maxDate.setFullYear(maxDate.getFullYear() + 1);

    const handleCheckInChange = (date: Date | null) => {
        if (!date) return;
        setValue("checkIn", date);
        let nextCheckOut = checkOut;
        if (!checkOut || checkOut <= date) {
            nextCheckOut = new Date(date.getTime() + 24 * 60 * 60 * 1000);
            setValue("checkOut", nextCheckOut);
        }
        search.saveSearchValues(
            search.destination,
            date,
            nextCheckOut,
            currentAdults || 1,
            currentChildren || 0,
            hotelId
        );
    };

    const handleCheckOutChange = (date: Date | null) => {
        if (!date) return;
        let nextCheckOut = date;
        if (checkIn && date <= checkIn) {
            nextCheckOut = new Date(checkIn.getTime() + 24 * 60 * 60 * 1000);
        }
        setValue("checkOut", nextCheckOut);
        search.saveSearchValues(
            search.destination,
            checkIn,
            nextCheckOut,
            currentAdults || 1,
            currentChildren || 0,
            hotelId
        );
    };

    const onSignInClick = (data: GuestInfoFormData) => {
        search.saveSearchValues(
            "",
            data.checkIn,
            data.checkOut,
            data.adultCount,
            data.childCount,
            hotelId
        );
        navigate("/sign-in", { state: { from: location } });
    };

    const onSubmit = (data: GuestInfoFormData) => {
        search.saveSearchValues(
            "",
            data.checkIn,
            data.checkOut,
            data.adultCount,
            data.childCount,
            hotelId
        );
        navigate(`/hotel/${hotelId}/booking`);
    };

    const isSoldOut = maxAdults <= 0;

    return (
        <div className="flex flex-col p-5 bg-blue-100 border border-blue-200 gap-4 rounded-2xl shadow-sm">
            <div className="flex items-baseline justify-between">
                <h3 className="text-lg font-bold text-slate-900">
                    £{pricePerNight} <span className="text-sm font-normal text-slate-600">per night</span>
                </h3>
                <span className="text-xs font-semibold text-blue-800 bg-blue-200/80 px-2.5 py-0.5 rounded-full">
                    {isSoldOut ? "Sold Out" : `${maxAdults} Adult spots left`}
                </span>
            </div>

            <div className="text-xs text-slate-700 bg-white/80 rounded-lg p-2.5 border border-blue-200/60">
                <div className="font-bold text-slate-800">
                    Remaining Capacity Limit:
                </div>
                <div>
                    Adults: <strong>{maxAdults}</strong>
                    {totalAdultLimit !== undefined ? ` / ${totalAdultLimit}` : ""}{" "}
                    • Children: <strong>{maxChildren}</strong>
                    {totalChildLimit !== undefined ? ` / ${totalChildLimit}` : ""}
                </div>
            </div>

            <form
                onSubmit={
                    isLoggedIn
                        ? handleSubmit(onSubmit)
                        : handleSubmit(onSignInClick)
                }
            >
                <div className="grid grid-cols-1 gap-3.5 items-center">
                    <div>
                        <label className="text-xs font-bold text-slate-700 block mb-1">
                            Check-in Date
                        </label>
                        <DatePicker
                            required
                            selected={checkIn}
                            onChange={handleCheckInChange}
                            selectsStart
                            startDate={checkIn}
                            endDate={checkOut}
                            minDate={minDate}
                            maxDate={maxDate}
                            placeholderText="Check-in Date"
                            className="min-w-full bg-white p-2 focus:outline-none rounded-lg border border-slate-300 text-sm"
                            wrapperClassName="min-w-full"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-700 block mb-1">
                            Check-out Date
                        </label>
                        <DatePicker
                            required
                            selected={checkOut}
                            onChange={handleCheckOutChange}
                            selectsEnd
                            startDate={checkIn}
                            endDate={checkOut}
                            minDate={checkIn || minDate}
                            maxDate={maxDate}
                            placeholderText="Check-out Date"
                            className="min-w-full bg-white p-2 focus:outline-none rounded-lg border border-slate-300 text-sm"
                            wrapperClassName="min-w-full"
                        />
                    </div>
                    <div className="flex bg-white px-3 py-2 gap-2 rounded-lg border border-slate-300">
                        <label className="items-center flex flex-1 text-sm">
                            Adults:
                            <input
                                className="w-full p-1 focus:outline-none font-bold"
                                type="number"
                                min={1}
                                max={Math.max(1, maxAdults)}
                                disabled={isSoldOut}
                                {...register("adultCount", {
                                    required: "This field is required",
                                    min: {
                                        value: 1,
                                        message:
                                            "There must be at least one adult",
                                    },
                                    max: {
                                        value: maxAdults,
                                        message: `Only ${maxAdults} adult spots remaining`,
                                    },
                                    valueAsNumber: true,
                                })}
                            />
                        </label>
                        <label className="items-center flex flex-1 text-sm">
                            Children:
                            <input
                                className="w-full p-1 focus:outline-none font-bold"
                                type="number"
                                min={0}
                                max={Math.max(0, maxChildren)}
                                disabled={isSoldOut}
                                {...register("childCount", {
                                    min: {
                                        value: 0,
                                        message:
                                            "Children count cannot be negative",
                                    },
                                    max: {
                                        value: maxChildren,
                                        message: `Only ${maxChildren} child spots remaining`,
                                    },
                                    valueAsNumber: true,
                                })}
                            />
                        </label>
                    </div>
                    {errors.adultCount && (
                        <span className="text-red-600 font-semibold text-xs">
                            {errors.adultCount.message}
                        </span>
                    )}
                    {errors.childCount && (
                        <span className="text-red-600 font-semibold text-xs">
                            {errors.childCount.message}
                        </span>
                    )}
                    {isSoldOut ? (
                        <button
                            type="button"
                            disabled
                            className="bg-slate-400 text-white h-full p-2.5 font-bold text-base rounded-xl cursor-not-allowed"
                        >
                            Sold Out for Selected Dates
                        </button>
                    ) : isLoggedIn ? (
                        <button
                            type="submit"
                            className="bg-blue-600 text-white h-full p-2.5 font-bold hover:bg-blue-500 text-lg rounded-xl transition"
                        >
                            Book Now
                        </button>
                    ) : (
                        <button
                            type="submit"
                            className="bg-blue-600 text-white h-full p-2.5 font-bold hover:bg-blue-500 text-lg rounded-xl transition"
                        >
                            Sign in to Book
                        </button>
                    )}
                </div>
            </form>
        </div>
    );
};

export default GuestInfoForm;
