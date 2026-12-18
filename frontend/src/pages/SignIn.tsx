import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "react-query";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAppContext } from "../contexts/AppContext";
import * as apiClient from "../api-client";
import { useEffect } from "react";

export type SignInFormData = {
    email: string;
    password: string;
};

const SignIn = () => {
    const { showToast, isInSignIn } = useAppContext();
    const queryClient = useQueryClient();
    const location = useLocation();

    useEffect(() => {
        isInSignIn(true);
        return () => {
            isInSignIn(false);
        };
    }, [isInSignIn]);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<SignInFormData>();

    const navigate = useNavigate();

    const mutation = useMutation(apiClient.signIn, {
        onSuccess: async (data) => {
            showToast({ message: "Sign In Successful!", type: "SUCCESS" });
            await queryClient.invalidateQueries("validateToken");
            const redirectTo =
                location.state?.from?.pathname ||
                (data?.role === "owner" ? "/owner-dashboard" : "/");
            navigate(redirectTo);
        },
        onError: (error: Error) => {
            showToast({ message: error.message, type: "ERROR" });
        },
    });

    const onSubmit = handleSubmit((data) => {
        mutation.mutate(data);
    });

    return (
        <div className="max-w-lg mx-auto">
            <form
                className="flex flex-col gap-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm"
                onSubmit={onSubmit}
            >
                <h2 className="text-3xl font-bold text-slate-900">Sign In</h2>
                <div className="flex flex-col gap-4">
                    <label className="text-gray-700 text-sm font-bold flex-1">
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

                    <label className="text-gray-700 text-sm font-bold flex-1">
                        Password
                        <input
                            type="password"
                            className="border border-slate-300 rounded-lg w-full py-2 px-3 font-normal mt-1"
                            {...register("password", {
                                required: "*This field is required",
                                minLength: {
                                    value: 6,
                                    message:
                                        "Password must be longer than 6 characters",
                                },
                            })}
                        />
                        {errors.password && (
                            <span className="text-red-500 text-xs">
                                {errors.password.message}
                            </span>
                        )}
                    </label>
                </div>

                <span className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                    <span className="text-sm text-slate-600">
                        Not Registered?{" "}
                        <Link
                            className="underline text-blue-600 font-semibold hover:text-blue-500"
                            to={"/register"}
                        >
                            Create an account here
                        </Link>
                    </span>
                    <button
                        type="submit"
                        disabled={mutation.isLoading}
                        className="bg-blue-600 rounded-xl text-white py-2 px-6 font-bold hover:bg-blue-500 text-lg disabled:bg-gray-400 transition"
                    >
                        {mutation.isLoading ? "Signing in..." : "Login"}
                    </button>
                </span>
            </form>
        </div>
    );
};

export default SignIn;
