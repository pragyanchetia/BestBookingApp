import { useFormContext } from "react-hook-form";
import { HotelFormData } from "./ManageHotelForm";

const Guests = () => {
    const {
        register,
        formState: { errors },
    } = useFormContext<HotelFormData>();

    return (
        <div className="flex flex-col gap-3">
            <div>
                <h2 className="text-xl font-bold pt-4 text-slate-900">
                    Hotel Guest Capacity Limit
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                    Define the total adult and child capacity limit for this property. Each confirmed booking automatically reduces the remaining available guest capacity for overlapping dates.
                </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 bg-[#E4F1FF] px-6 sm:px-10 py-6 rounded-xl border border-blue-200">
                <label className="text-gray-700 text-sm font-bold flex-1">
                    Max Adults Capacity Limit
                    <input
                        type="number"
                        min={1}
                        className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1 bg-white"
                        {...register("adultCount", {
                            required: "*Max adults limit is required",
                            min: {
                                value: 1,
                                message: "At least 1 adult capacity is required",
                            },
                        })}
                    />
                    {errors.adultCount && (
                        <span className="text-red-500 text-xs">
                            {errors.adultCount.message}
                        </span>
                    )}
                </label>
                <label className="text-gray-700 text-sm font-bold flex-1">
                    Max Children Capacity Limit
                    <input
                        type="number"
                        min={0}
                        className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1 bg-white"
                        {...register("childCount", {
                            required: "*Max children limit is required",
                            min: {
                                value: 0,
                                message: "Children count cannot be negative",
                            },
                        })}
                    />
                    {errors.childCount && (
                        <span className="text-red-500 text-xs">
                            {errors.childCount.message}
                        </span>
                    )}
                </label>
            </div>
        </div>
    );
};

export default Guests;
