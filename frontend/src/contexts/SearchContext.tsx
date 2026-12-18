import React, { useCallback, useContext, useMemo, useState } from "react";

type SearchContextType = {
    destination: string;
    checkIn: Date;
    checkOut: Date;
    adultCount: number;
    childCount: number;
    hotelId: string;
    saveSearchValues: (
        destination: string,
        checkIn: Date,
        checkOut: Date,
        adultCount: number,
        childCount: number,
        hotelId?: string
    ) => void;
    clearSearchValues: () => void;
};

const SearchContext = React.createContext<SearchContextType | undefined>(
    undefined
);

type SearchContextProviderProps = {
    children: React.ReactNode;
};

function getInitialCheckIn(): Date {
    const saved = sessionStorage.getItem("checkIn");
    if (saved) {
        const parsed = new Date(saved);
        if (!isNaN(parsed.getTime())) {
            return parsed;
        }
    }
    return new Date();
}

function getInitialCheckOut(checkInDate: Date): Date {
    const saved = sessionStorage.getItem("checkOut");
    if (saved) {
        const parsed = new Date(saved);
        if (!isNaN(parsed.getTime()) && parsed > checkInDate) {
            return parsed;
        }
    }
    return new Date(checkInDate.getTime() + 24 * 60 * 60 * 1000);
}

export const SearchContextProvider = ({
    children,
}: SearchContextProviderProps) => {
    const [destination, setDestination] = useState<string>(
        () => sessionStorage.getItem("destination") || ""
    );
    const [checkIn, setCheckIn] = useState<Date>(() => getInitialCheckIn());
    const [checkOut, setCheckOut] = useState<Date>(() =>
        getInitialCheckOut(getInitialCheckIn())
    );
    const [adultCount, setAdultCount] = useState<number>(() => {
        const parsed = parseInt(
            sessionStorage.getItem("adultCount") || "1",
            10
        );
        return !isNaN(parsed) && parsed >= 1 ? parsed : 1;
    });
    const [childCount, setChildCount] = useState<number>(() => {
        const parsed = parseInt(
            sessionStorage.getItem("childCount") || "0",
            10
        );
        return !isNaN(parsed) && parsed >= 0 ? parsed : 0;
    });
    const [hotelId, setHotelId] = useState<string>(
        () =>
            sessionStorage.getItem("hotelId") ||
            sessionStorage.getItem("hotelID") ||
            ""
    );

    const saveSearchValues = useCallback(
        (
            newDestination: string,
            newCheckIn: Date,
            newCheckOut: Date,
            newAdultCount: number,
            newChildCount: number,
            newHotelId?: string
        ) => {
            const validCheckIn =
                newCheckIn instanceof Date && !isNaN(newCheckIn.getTime())
                    ? newCheckIn
                    : new Date();
            const validCheckOut =
                newCheckOut instanceof Date &&
                !isNaN(newCheckOut.getTime()) &&
                newCheckOut > validCheckIn
                    ? newCheckOut
                    : new Date(validCheckIn.getTime() + 24 * 60 * 60 * 1000);
            const validAdults =
                Number.isFinite(newAdultCount) && newAdultCount >= 1
                    ? Math.floor(newAdultCount)
                    : 1;
            const validChildren =
                Number.isFinite(newChildCount) && newChildCount >= 0
                    ? Math.floor(newChildCount)
                    : 0;

            setDestination(newDestination);
            setCheckIn(validCheckIn);
            setCheckOut(validCheckOut);
            setAdultCount(validAdults);
            setChildCount(validChildren);
            if (newHotelId !== undefined) {
                setHotelId(newHotelId);
            }

            sessionStorage.setItem("destination", newDestination);
            sessionStorage.setItem("checkIn", validCheckIn.toISOString());
            sessionStorage.setItem("checkOut", validCheckOut.toISOString());
            sessionStorage.setItem("adultCount", validAdults.toString());
            sessionStorage.setItem("childCount", validChildren.toString());

            if (newHotelId !== undefined) {
                sessionStorage.setItem("hotelId", newHotelId);
            }
        },
        []
    );

    const clearSearchValues = useCallback(() => {
        const now = new Date();
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        setDestination("");
        setCheckIn(now);
        setCheckOut(tomorrow);
        setAdultCount(1);
        setChildCount(0);
        setHotelId("");
        sessionStorage.removeItem("destination");
        sessionStorage.removeItem("checkIn");
        sessionStorage.removeItem("checkOut");
        sessionStorage.removeItem("adultCount");
        sessionStorage.removeItem("childCount");
        sessionStorage.removeItem("hotelId");
        sessionStorage.removeItem("hotelID");
    }, []);

    const contextValue = useMemo(
        () => ({
            destination,
            checkIn,
            checkOut,
            adultCount,
            childCount,
            hotelId,
            saveSearchValues,
            clearSearchValues,
        }),
        [
            destination,
            checkIn,
            checkOut,
            adultCount,
            childCount,
            hotelId,
            saveSearchValues,
            clearSearchValues,
        ]
    );

    return (
        <SearchContext.Provider value={contextValue}>
            {children}
        </SearchContext.Provider>
    );
};

export const useSearchContext = () => {
    const context = useContext(SearchContext);
    if (!context) {
        throw new Error(
            "useSearchContext must be used within a SearchContextProvider"
        );
    }
    return context;
};
