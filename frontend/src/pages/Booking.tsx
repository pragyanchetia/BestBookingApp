import { useQuery } from "react-query";
import * as apiClient from "../api-client";
import { useParams } from "react-router-dom";
import { useSearchContext } from "../contexts/SearchContext";
import { useEffect, useState } from "react";
import BookingDetailsSummary from "./BookingDetailsSummary";
import BookingForm from "../forms/BookingForm/BookingForm";
import { Elements } from "@stripe/react-stripe-js";
import { useAppContext } from "../contexts/AppContext";

const Booking = () => {
    const { stripePromise } = useAppContext();
    const search = useSearchContext();
    const { hotelId } = useParams();

    const [numberOfNights, setNumberOfNights] = useState<number>(1);

    useEffect(() => {
        if (search.checkIn && search.checkOut) {
            const diffMs =
                search.checkOut.getTime() - search.checkIn.getTime();
            const nights =
                diffMs > 0
                    ? Math.ceil(diffMs / (1000 * 60 * 60 * 24))
                    : 1;

            setNumberOfNights(nights);
        }
    }, [search.checkIn, search.checkOut]);

    const {
        data: paymentIntentData,
        isLoading: isLoadingPaymentIntent,
        error: paymentIntentError,
    } = useQuery(
        [
            "createPaymentIntent",
            hotelId,
            numberOfNights,
            search.checkIn.toISOString(),
            search.checkOut.toISOString(),
            search.adultCount,
            search.childCount,
        ],
        () =>
            apiClient.createPaymentIntent(
                hotelId as string,
                numberOfNights.toString(),
                search.checkIn.toISOString(),
                search.checkOut.toISOString(),
                search.adultCount,
                search.childCount
            ),
        {
            enabled: !!hotelId && numberOfNights > 0,
        }
    );

    const { data: hotel, isLoading: isLoadingHotel } = useQuery(
        [
            "fetchHotelById",
            hotelId,
            search.checkIn.toISOString(),
            search.checkOut.toISOString(),
        ],
        () =>
            apiClient.viewMyHotelById(
                hotelId as string,
                search.checkIn.toISOString(),
                search.checkOut.toISOString()
            ),
        {
            enabled: !!hotelId,
        }
    );

    const { data: currentUser } = useQuery(
        "fetchCurrentUser",
        apiClient.fetchCurrentUser
    );

    if (isLoadingHotel) {
        return (
            <div className="p-8 text-center text-slate-600">
                Loading booking details...
            </div>
        );
    }

    if (!hotel) {
        return (
            <div className="p-8 text-center text-red-600">
                Hotel not found.
            </div>
        );
    }

    return (
        <div className="grid md:grid-cols-[1fr_2fr] gap-5">
            <BookingDetailsSummary
                checkIn={search.checkIn}
                checkOut={search.checkOut}
                adultCount={search.adultCount}
                childCount={search.childCount}
                numberOfNights={numberOfNights}
                hotel={hotel}
            />
            {isLoadingPaymentIntent && (
                <div className="p-8 border rounded-lg text-center text-slate-600">
                    Preparing secure payment session...
                </div>
            )}
            {paymentIntentError instanceof Error && (
                <div
                    role="alert"
                    className="p-6 border border-red-300 bg-red-50 rounded-lg text-red-700 h-fit"
                >
                    <h3 className="font-bold text-lg mb-1">
                        Unable to Initialize Booking Payment
                    </h3>
                    <p className="text-sm">{paymentIntentError.message}</p>
                </div>
            )}
            {currentUser && paymentIntentData && (
                <Elements
                    stripe={stripePromise}
                    options={{
                        clientSecret: paymentIntentData.clientSecret,
                    }}
                >
                    <BookingForm
                        currentUser={currentUser}
                        paymentIntent={paymentIntentData}
                    />
                </Elements>
            )}
        </div>
    );
};

export default Booking;
