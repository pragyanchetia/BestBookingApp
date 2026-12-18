import { useFormContext } from "react-hook-form";
import { HotelFormData } from "./ManageHotelForm";

type Props = {
    isEditing?: boolean;
};

const DetailsSection = ({ isEditing = false }: Props) => {
    const {
        register,
        formState: { errors },
    } = useFormContext<HotelFormData>();

    return (
        <div className="flex flex-col gap-5">
            <h1 className="text-3xl font-bold text-slate-900">
                {isEditing ? "Edit Hotel" : "Add Hotel"}
            </h1>
            <h2 className="text-xl font-bold pt-2 text-slate-800">Basic details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-gray-700 text-sm font-bold">
                    Hotel Name
                    <input
                        type="text"
                        placeholder="e.g. Grand Horizon Resort"
                        className="shadow-sm w-full py-2 px-3 font-normal border border-slate-300 rounded-lg mt-1"
                        {...register("name", {
                            required: "*Hotel name is required",
                        })}
                    />
                    {errors.name && (
                        <span className="text-red-500 text-xs">{errors.name.message}</span>
                    )}
                </label>

                <label className="text-gray-700 text-sm font-bold">
                    Price Per Night ($)
                    <input
                        type="number"
                        min={1}
                        placeholder="150"
                        className="shadow-sm w-full py-2 px-3 font-normal border border-slate-300 rounded-lg mt-1"
                        {...register("pricePerNight", {
                            required: "*Price per night is required",
                            min: {
                                value: 1,
                                message: "Price must be at least 1",
                            },
                        })}
                    />
                    {errors.pricePerNight && (
                        <span className="text-red-500 text-xs">
                            {errors.pricePerNight.message}
                        </span>
                    )}
                </label>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
                <h3 className="text-base font-bold text-slate-800">
                    Property Address
                </h3>

                <label className="text-gray-700 text-sm font-bold">
                    Address Line 1
                    <input
                        type="text"
                        placeholder="Street address, building, landmark"
                        className="bg-white shadow-sm w-full py-2 px-3 font-normal border border-slate-300 rounded-lg mt-1"
                        {...register("addressLine1", {
                            required: "*Address Line 1 is required",
                        })}
                    />
                    {errors.addressLine1 && (
                        <span className="text-red-500 text-xs">
                            {errors.addressLine1.message}
                        </span>
                    )}
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <label className="text-gray-700 text-sm font-bold">
                        City
                        <input
                            type="text"
                            placeholder="City"
                            className="bg-white shadow-sm w-full py-2 px-3 font-normal border border-slate-300 rounded-lg mt-1"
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
                        State / Province
                        <input
                            type="text"
                            placeholder="State"
                            className="bg-white shadow-sm w-full py-2 px-3 font-normal border border-slate-300 rounded-lg mt-1"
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
                        Country
                        <input
                            type="text"
                            placeholder="Country"
                            className="bg-white shadow-sm w-full py-2 px-3 font-normal border border-slate-300 rounded-lg mt-1"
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

                    <label className="text-gray-700 text-sm font-bold">
                        PIN / ZIP Code
                        <input
                            type="text"
                            placeholder="PIN / ZIP"
                            className="bg-white shadow-sm w-full py-2 px-3 font-normal border border-slate-300 rounded-lg mt-1"
                            {...register("pinCode", {
                                required: "*PIN/ZIP Code is required",
                            })}
                        />
                        {errors.pinCode && (
                            <span className="text-red-500 text-xs">
                                {errors.pinCode.message}
                            </span>
                        )}
                    </label>
                </div>
            </div>

            <label className="text-gray-700 text-sm font-bold">
                Description
                <textarea
                    rows={5}
                    placeholder="Describe your hotel, rooms, and nearby attractions..."
                    className="shadow-sm w-full py-2 px-3 font-normal border border-slate-300 rounded-lg mt-1"
                    {...register("description", {
                        required: "*Description is required",
                    })}
                ></textarea>
                {errors.description && (
                    <span className="text-red-500 text-xs">
                        {errors.description.message}
                    </span>
                )}
            </label>
        </div>
    );
};

export default DetailsSection;
