import React, { useCallback, useContext, useMemo, useState } from "react";
import Toast from "../components/Toast";
import { useQuery } from "react-query";
import * as apiClient from "../api-client";
import { loadStripe, Stripe } from "@stripe/stripe-js";
import { UserRole } from "../../../backend/src/shared/types";

const STRIPE_PUB_KEY = import.meta.env.VITE_STRIPE_PUB_KEY || "";

type ToastMessage = {
    message: string;
    type: "SUCCESS" | "ERROR";
};

type AppContextType = {
    showToast: (toastMessage: ToastMessage) => void;
    isLoggedIn: boolean;
    isAuthLoading: boolean;
    userId?: string;
    userRole: UserRole;
    stripePromise: Promise<Stripe | null>;
    isInSignIn: (isTrue: boolean) => boolean;
};

const AppContext = React.createContext<AppContextType | undefined>(undefined);

const stripePromise = STRIPE_PUB_KEY
    ? loadStripe(STRIPE_PUB_KEY)
    : Promise.resolve(null);

export const AppContextProvider = ({
    children,
}: {
    children: React.ReactNode;
}) => {
    const [toast, setToast] = useState<ToastMessage | undefined>(undefined);
    const [signIn, setSignIn] = useState(false);

    const { data, isError, isLoading } = useQuery(
        "validateToken",
        apiClient.validateToken,
        {
            retry: false,
            refetchOnWindowFocus: false,
        }
    );

    const showToast = useCallback((toastMessage: ToastMessage) => {
        setToast(toastMessage);
    }, []);

    const isInSignIn = useCallback(
        (isTrue: boolean) => {
            if (isTrue !== signIn) {
                queueMicrotask(() => setSignIn(isTrue));
            }
            return signIn;
        },
        [signIn]
    );

    const isLoggedIn = !isError && !isLoading && Boolean(data?.userId);
    const userRole: UserRole =
        isLoggedIn && data?.role === "owner" ? "owner" : "user";

    const contextValue = useMemo(
        () => ({
            showToast,
            isLoggedIn,
            isAuthLoading: isLoading,
            userId: data?.userId,
            userRole,
            stripePromise,
            isInSignIn,
        }),
        [showToast, isLoggedIn, isLoading, data?.userId, userRole, isInSignIn]
    );

    return (
        <AppContext.Provider value={contextValue}>
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(undefined)}
                />
            )}
            {children}
        </AppContext.Provider>
    );
};

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error(
            "useAppContext must be used within an AppContextProvider"
        );
    }
    return context;
};
