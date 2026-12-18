import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "react-query";
import * as apiClient from "../api-client";
import { useAppContext } from "../contexts/AppContext";
import { Link, useNavigate } from "react-router-dom";
import { hotelFacilities, hotelTypes } from "../config/hotel-options-config";

export type RegisterFormData = {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmPassword: string;
    // Owner specific fields
    phone?: string;
    companyName?: string;
    hotelName?: string;
    addressLine1?: string;
    city?: string;
    state?: string;
    country?: string;
    pinCode?: string;
    description?: string;
    type?: string;
    pricePerNight?: number;
    adultCount?: number;
    childCount?: number;
    facilities?: string[];
    imageFiles?: FileList;
};

const Register = () => {
    const [accountType, setAccountType] = useState<"user" | "owner">("user");
    const { showToast } = useAppContext();
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    const {
        register,
        watch,
        handleSubmit,
        formState: { errors },
    } = useForm<RegisterFormData>({
        defaultValues: {
            type: "Luxury",
            adultCount: 2,
            childCount: 0,
            pricePerNight: 120,
            facilities: ["Free WiFi"],
        },
    });

    const userMutation = useMutation(apiClient.register, {
        onSuccess: async () => {
            showToast({
                message: "Registration Successful!",
                type: "SUCCESS",
            });
            await queryClient.invalidateQueries("validateToken");
            navigate("/");
        },
        onError: (error: Error) => {
            showToast({ message: error.message, type: "ERROR" });
        },
    });

    const ownerMutation = useMutation(apiClient.registerOwner, {
        onSuccess: async () => {
            showToast({
                message: "Owner Account & First Hotel Registered!",
                type: "SUCCESS",
            });
            await queryClient.invalidateQueries("validateToken");
            navigate("/owner-dashboard");
        },
        onError: (error: Error) => {
            showToast({ message: error.message, type: "ERROR" });
        },
    });

    const isSubmitting = userMutation.isLoading || ownerMutation.isLoading;

    const onSubmit = handleSubmit((data) => {
        if (accountType === "user") {
            userMutation.mutate({
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                phone: data.phone,
                password: data.password,
                confirmPassword: data.confirmPassword,
            });
            return;
        }

        const formData = new FormData();
        formData.append("firstName", data.firstName);
        formData.append("lastName", data.lastName);
        formData.append("email", data.email);
        formData.append("password", data.password);
        if (data.phone) formData.append("phone", data.phone);
        if (data.companyName) formData.append("companyName", data.companyName);

        formData.append("hotelName", data.hotelName || "");
        formData.append("addressLine1", data.addressLine1 || "");
        formData.append("city", data.city || "");
        formData.append("state", data.state || "");
        formData.append("country", data.country || "");
        formData.append("pinCode", data.pinCode || "");
        formData.append("description", data.description || "");
        formData.append("type", data.type || "Boutique");
        formData.append("pricePerNight", String(data.pricePerNight || 100));
        formData.append("adultCount", String(data.adultCount || 2));
        formData.append("childCount", String(data.childCount ?? 0));

        (data.facilities || []).forEach((facility, index) => {
            formData.append(`facilities[${index}]`, facility);
        });

        if (data.imageFiles && data.imageFiles.length > 0) {
            Array.from(data.imageFiles).forEach((file) => {
                formData.append("imageFiles", file);
            });
        }

        ownerMutation.mutate(formData);
    });

    return (
        <div className="max-w-4xl mx-auto">
            <form
                className="flex flex-col gap-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm"
                onSubmit={onSubmit}
            >
                <div className="flex flex-col gap-2">
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                        Create an Account
                    </h2>
                    <p className="text-sm text-slate-500">
                        Choose whether you are registering as a guest to book stays or as a hotel owner to list properties.
                    </p>
                </div>

                {/* Role Switcher */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-100 p-1.5 rounded-xl">
                    <button
                        type="button"
                        data-testid="register-role-user"
                        onClick={() => setAccountType("user")}
                        className={`py-3 px-4 rounded-lg text-sm font-bold transition text-left ${
                            accountType === "user"
                                ? "bg-white text-blue-600 shadow-sm border border-slate-200/80"
                                : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        <div className="text-base">Normal User (Guest)</div>
                        <div className="text-xs font-normal text-slate-500 mt-0.5">
                            Search, book, and rate hotels
                        </div>
                    </button>

                    <button
                        type="button"
                        data-testid="register-role-owner"
                        onClick={() => setAccountType("owner")}
                        className={`py-3 px-4 rounded-lg text-sm font-bold transition text-left ${
                            accountType === "owner"
                                ? "bg-white text-amber-600 shadow-sm border border-slate-200/80"
                                : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        <div className="text-base">Hotel Owner (Partner)</div>
                        <div className="text-xs font-normal text-slate-500 mt-0.5">
                            Register with your first hotel & manage bookings
                        </div>
                    </button>
                </div>

                {/* Personal Details */}
                <div className="space-y-4">
                    <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-2">
                        {accountType === "owner"
                            ? "1. Owner Personal & Contact Details"
                            : "Personal Details"}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="text-gray-700 text-sm font-bold">
                            First Name
                            <input
                                type="text"
                                className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                {...register("firstName", {
                                    required: "*This field is required",
                                })}
                            />
                            {errors.firstName && (
                                <span className="text-red-500 text-xs">
                                    {errors.firstName.message}
                                </span>
                            )}
                        </label>

                        <label className="text-gray-700 text-sm font-bold">
                            Last Name
                            <input
                                type="text"
                                className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                {...register("lastName", {
                                    required: "*This field is required",
                                })}
                            />
                            {errors.lastName && (
                                <span className="text-red-500 text-xs">
                                    {errors.lastName.message}
                                </span>
                            )}
                        </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="text-gray-700 text-sm font-bold">
                            Email
                            <input
                                type="email"
                                className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                {...register("email", {
                                    required: "*This field is required",
                                })}
                            />
                            {errors.email && (
                                <span className="text-red-500 text-xs">
                                    {errors.email.message}
                                </span>
                            )}
                        </label>

                        <label className="text-gray-700 text-sm font-bold">
                            Phone Number
                            <input
                                type="tel"
                                placeholder="+91 98765 43210"
                                className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                {...register("phone", {
                                    required: "*Phone number is required",
                                })}
                            />
                            {errors.phone && (
                                <span className="text-red-500 text-xs">
                                    {errors.phone.message}
                                </span>
                            )}
                        </label>
                    </div>

                    {accountType === "owner" && (
                        <label className="text-gray-700 text-sm font-bold block">
                            Company / Hospitality Group Name (Optional)
                            <input
                                type="text"
                                placeholder="e.g. Horizon Hospitality Group"
                                className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                {...register("companyName")}
                            />
                        </label>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="text-gray-700 text-sm font-bold">
                            Password
                            <input
                                type="password"
                                className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                {...register("password", {
                                    required: "*This field is required",
                                    minLength: {
                                        value: 6,
                                        message:
                                            "Password must be at least 6 characters",
                                    },
                                })}
                            />
                            {errors.password && (
                                <span className="text-red-500 text-xs">
                                    {errors.password.message}
                                </span>
                            )}
                        </label>

                        <label className="text-gray-700 text-sm font-bold">
                            Confirm Password
                            <input
                                type="password"
                                className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                {...register("confirmPassword", {
                                    validate: (val) => {
                                        if (!val) {
                                            return "*This field is required";
                                        } else if (watch("password") !== val) {
                                            return "*Your passwords do not match";
                                        }
                                    },
                                })}
                            />
                            {errors.confirmPassword && (
                                <span className="text-red-600 text-xs">
                                    {errors.confirmPassword.message}
                                </span>
                            )}
                        </label>
                    </div>
                </div>

                {/* Owner First Hotel Section */}
                {accountType === "owner" && (
                    <div className="space-y-5 bg-amber-50/50 border border-amber-200/80 rounded-2xl p-5 sm:p-6">
                        <div>
                            <h3 className="text-lg font-bold text-slate-900">
                                2. Your First Hotel Property Details
                            </h3>
                            <p className="text-xs text-slate-600 mt-0.5">
                                Hotel owners must register at least one property with address, nightly price, and guest capacity limit. You can add more hotels anytime from your Owner Dashboard.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <label className="text-gray-700 text-sm font-bold sm:col-span-2">
                                Hotel Name
                                <input
                                    type="text"
                                    placeholder="e.g. The Grand Palace Hotel"
                                    className="bg-white border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                    {...register("hotelName", {
                                        required:
                                            accountType === "owner"
                                                ? "*First hotel name is required"
                                                : false,
                                    })}
                                />
                                {errors.hotelName && (
                                    <span className="text-red-500 text-xs">
                                        {errors.hotelName.message}
                                    </span>
                                )}
                            </label>

                            <label className="text-gray-700 text-sm font-bold">
                                Property Type
                                <select
                                    className="bg-white border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                    {...register("type", {
                                        required:
                                            accountType === "owner"
                                                ? "*Hotel type is required"
                                                : false,
                                    })}
                                >
                                    {hotelTypes.map((type) => (
                                        <option key={type} value={type}>
                                            {type}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>

                        {/* Full Address Section */}
                        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                            <h4 className="text-sm font-bold text-slate-800">
                                Hotel Address
                            </h4>

                            <label className="text-gray-700 text-sm font-bold block">
                                Address Line 1
                                <input
                                    type="text"
                                    placeholder="Street address, building number, area"
                                    className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                    {...register("addressLine1", {
                                        required:
                                            accountType === "owner"
                                                ? "*Address Line 1 is required"
                                                : false,
                                    })}
                                />
                                {errors.addressLine1 && (
                                    <span className="text-red-500 text-xs">
                                        {errors.addressLine1.message}
                                    </span>
                                )}
                            </label>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                <label className="text-gray-700 text-sm font-bold">
                                    City
                                    <input
                                        type="text"
                                        placeholder="City"
                                        className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                        {...register("city", {
                                            required:
                                                accountType === "owner"
                                                    ? "*City is required"
                                                    : false,
                                        })}
                                    />
                                    {errors.city && (
                                        <span className="text-red-500 text-xs">
                                            {errors.city.message}
                                        </span>
                                    )}
                                </label>

                                <label className="text-gray-700 text-sm font-bold">
                                    State
                                    <input
                                        type="text"
                                        placeholder="State"
                                        className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                        {...register("state", {
                                            required:
                                                accountType === "owner"
                                                    ? "*State is required"
                                                    : false,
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
                                        className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                        {...register("country", {
                                            required:
                                                accountType === "owner"
                                                    ? "*Country is required"
                                                    : false,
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
                                        className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                        {...register("pinCode", {
                                            required:
                                                accountType === "owner"
                                                    ? "*PIN/ZIP Code is required"
                                                    : false,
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

                        {/* Price and Capacity Limits */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white border border-slate-200 rounded-xl p-4">
                            <label className="text-gray-700 text-sm font-bold">
                                Price Per Night ($)
                                <input
                                    type="number"
                                    min={1}
                                    className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                    {...register("pricePerNight", {
                                        required:
                                            accountType === "owner"
                                                ? "*Price per night is required"
                                                : false,
                                        min: {
                                            value: 1,
                                            message: "Minimum price is 1",
                                        },
                                    })}
                                />
                                {errors.pricePerNight && (
                                    <span className="text-red-500 text-xs">
                                        {errors.pricePerNight.message}
                                    </span>
                                )}
                            </label>

                            <label className="text-gray-700 text-sm font-bold">
                                Max Adults Capacity Limit
                                <input
                                    type="number"
                                    min={1}
                                    className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                    {...register("adultCount", {
                                        required:
                                            accountType === "owner"
                                                ? "*Max adult limit is required"
                                                : false,
                                        min: {
                                            value: 1,
                                            message: "At least 1 adult",
                                        },
                                    })}
                                />
                                {errors.adultCount && (
                                    <span className="text-red-500 text-xs">
                                        {errors.adultCount.message}
                                    </span>
                                )}
                            </label>

                            <label className="text-gray-700 text-sm font-bold">
                                Max Children Capacity Limit
                                <input
                                    type="number"
                                    min={0}
                                    className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                    {...register("childCount", {
                                        required:
                                            accountType === "owner"
                                                ? "*Max children limit is required"
                                                : false,
                                        min: {
                                            value: 0,
                                            message: "Cannot be negative",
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

                        <label className="text-gray-700 text-sm font-bold block">
                            Hotel Description
                            <textarea
                                rows={3}
                                placeholder="Describe your property, rooms, and key highlights..."
                                className="bg-white border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                                {...register("description", {
                                    required:
                                        accountType === "owner"
                                            ? "*Description is required"
                                            : false,
                                })}
                            />
                            {errors.description && (
                                <span className="text-red-500 text-xs">
                                    {errors.description.message}
                                </span>
                            )}
                        </label>

                        {/* Facilities */}
                        <div>
                            <span className="text-gray-700 text-sm font-bold block mb-2">
                                Hotel Facilities
                            </span>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white p-3 rounded-xl border border-slate-200">
                                {hotelFacilities.map((facility) => (
                                    <label
                                        key={facility}
                                        className="flex items-center gap-2 text-xs sm:text-sm text-slate-700 cursor-pointer"
                                    >
                                        <input
                                            type="checkbox"
                                            value={facility}
                                            {...register("facilities", {
                                                validate: (facilities) => {
                                                    if (
                                                        accountType ===
                                                            "owner" &&
                                                        (!facilities ||
                                                            facilities.length ===
                                                                0)
                                                    ) {
                                                        return "Select at least one facility";
                                                    }
                                                    return true;
                                                },
                                            })}
                                        />
                                        <span>{facility}</span>
                                    </label>
                                ))}
                            </div>
                            {errors.facilities && (
                                <span className="text-red-500 text-xs">
                                    {errors.facilities.message}
                                </span>
                            )}
                        </div>

                        {/* Property Photos */}
                        <label className="text-gray-700 text-sm font-bold block">
                            Hotel Photos (Optional — up to 6 images)
                            <input
                                type="file"
                                multiple
                                accept="image/*"
                                className="block w-full text-sm text-slate-600 mt-1 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                {...register("imageFiles")}
                            />
                        </label>
                    </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
                    <span className="text-sm text-slate-600">
                        Already have an account?{" "}
                        <Link
                            to="/sign-in"
                            className="text-blue-600 font-semibold underline"
                        >
                            Sign in here
                        </Link>
                    </span>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-blue-600 rounded-xl text-white py-2.5 px-6 font-bold hover:bg-blue-500 text-base disabled:bg-gray-400 transition"
                    >
                        {isSubmitting
                            ? "Creating Account..."
                            : accountType === "owner"
                            ? "Register Owner & List Hotel"
                            : "Create Account"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default Register;
