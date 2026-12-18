import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "react-query";
import * as apiClient from "../../api-client";
import {
    BookingStatus,
    OwnerBookingItem,
    OwnerPropertyPerformance,
} from "../../../../backend/src/shared/types";
import { useAppContext } from "../../contexts/AppContext";
import Pagination from "../Pagination";

type Props = {
    properties: OwnerPropertyPerformance[];
};

const BookingsTab = ({ properties }: Props) => {
    const { showToast } = useAppContext();
    const queryClient = useQueryClient();

    const [hotelId, setHotelId] = useState<string>("");
    const [status, setStatus] = useState<string>("");
    const [paymentStatus, setPaymentStatus] = useState<string>("");
    const [startDate, setStartDate] = useState<string>("");
    const [endDate, setEndDate] = useState<string>("");
    const [search, setSearch] = useState<string>("");
    const [sortBy, setSortBy] = useState<string>("createdAtDesc");
    const [page, setPage] = useState<number>(1);

    const [selectedBooking, setSelectedBooking] =
        useState<OwnerBookingItem | null>(null);
    const [cancelReason, setCancelReason] = useState<string>("");

    const filterParams = {
        hotelId: hotelId || undefined,
        status: status || undefined,
        paymentStatus: paymentStatus || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        search: search || undefined,
        sortBy,
        page,
        limit: 10,
    };

    const { data, isLoading, isError } = useQuery(
        ["fetchOwnerBookings", filterParams],
        () => apiClient.fetchOwnerBookings(filterParams)
    );

    const statusMutation = useMutation(apiClient.updateOwnerBookingStatus, {
        onSuccess: (res) => {
            showToast({ message: res.message, type: "SUCCESS" });
            queryClient.invalidateQueries("fetchOwnerBookings");
            queryClient.invalidateQueries("fetchOwnerOverview");
            queryClient.invalidateQueries("fetchOwnerAnalytics");
            if (selectedBooking && selectedBooking._id === res.booking._id) {
                setSelectedBooking(res.booking);
            }
        },
        onError: (err: Error) => {
            showToast({ message: err.message, type: "ERROR" });
        },
    });

    const cancelMutation = useMutation(apiClient.cancelOwnerBooking, {
        onSuccess: (res) => {
            showToast({ message: res.message, type: "SUCCESS" });
            setCancelReason("");
            queryClient.invalidateQueries("fetchOwnerBookings");
            queryClient.invalidateQueries("fetchOwnerOverview");
            queryClient.invalidateQueries("fetchOwnerAnalytics");
            queryClient.invalidateQueries("fetchOwnerTransactions");
            if (selectedBooking && selectedBooking._id === res.booking._id) {
                setSelectedBooking(res.booking);
            }
        },
        onError: (err: Error) => {
            showToast({ message: err.message, type: "ERROR" });
        },
    });

    const handleResetFilters = () => {
        setHotelId("");
        setStatus("");
        setPaymentStatus("");
        setStartDate("");
        setEndDate("");
        setSearch("");
        setSortBy("createdAtDesc");
        setPage(1);
    };

    const handleStatusChange = (
        booking: OwnerBookingItem,
        newStatus: BookingStatus
    ) => {
        statusMutation.mutate({
            hotelId: booking.hotelId,
            bookingId: booking._id,
            status: newStatus,
        });
    };

    const handleCancelBooking = (booking: OwnerBookingItem) => {
        cancelMutation.mutate({
            hotelId: booking.hotelId,
            bookingId: booking._id,
            reason:
                cancelReason.trim() ||
                "Cancelled by property owner from dashboard",
            processRefund: true,
        });
    };

    return (
        <div className="space-y-6">
            {/* Filters Bar */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                    <h3 className="text-lg font-bold text-[#3e3e3e]">
                        Guest Bookings Management
                    </h3>
                    <button
                        type="button"
                        onClick={handleResetFilters}
                        className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                        Reset Filters
                    </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                    <input
                        type="text"
                        aria-label="Search bookings"
                        placeholder="Search guest name, email, payment ID..."
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        className="border border-slate-300 rounded-lg px-3 py-2 focus:outline-none"
                    />

                    <select
                        aria-label="Filter by Property"
                        value={hotelId}
                        onChange={(e) => {
                            setHotelId(e.target.value);
                            setPage(1);
                        }}
                        className="border border-slate-300 rounded-lg px-3 py-2"
                    >
                        <option value="">All Owned Properties</option>
                        {properties.map((p) => (
                            <option key={p.hotelId} value={p.hotelId}>
                                {p.name}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Filter by Booking Status"
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            setPage(1);
                        }}
                        className="border border-slate-300 rounded-lg px-3 py-2"
                    >
                        <option value="">All Booking Statuses</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="checked_in">Checked In</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="refunded">Refunded</option>
                    </select>

                    <select
                        aria-label="Sort Bookings"
                        value={sortBy}
                        onChange={(e) => {
                            setSortBy(e.target.value);
                            setPage(1);
                        }}
                        className="border border-slate-300 rounded-lg px-3 py-2"
                    >
                        <option value="createdAtDesc">Newest First</option>
                        <option value="checkInAsc">
                            Check-In Date (Earliest)
                        </option>
                        <option value="checkInDesc">
                            Check-In Date (Latest)
                        </option>
                        <option value="totalCostDesc">
                            Highest Booking Value
                        </option>
                    </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                    <label className="flex items-center gap-2 text-xs text-slate-600">
                        <span className="shrink-0 font-semibold">
                            From Date:
                        </span>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => {
                                setStartDate(e.target.value);
                                setPage(1);
                            }}
                            className="border border-slate-300 rounded-lg px-2 py-1.5 w-full"
                        />
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-600">
                        <span className="shrink-0 font-semibold">To Date:</span>
                        <input
                            type="date"
                            value={endDate}
                            onChange={(e) => {
                                setEndDate(e.target.value);
                                setPage(1);
                            }}
                            className="border border-slate-300 rounded-lg px-2 py-1.5 w-full"
                        />
                    </label>
                    <select
                        aria-label="Filter by Payment Status"
                        value={paymentStatus}
                        onChange={(e) => {
                            setPaymentStatus(e.target.value);
                            setPage(1);
                        }}
                        className="border border-slate-300 rounded-lg px-3 py-1.5"
                    >
                        <option value="">All Payment Statuses</option>
                        <option value="succeeded">Succeeded</option>
                        <option value="refunded">Refunded</option>
                        <option value="pending">Pending</option>
                    </select>
                </div>
            </div>

            {/* Bookings List */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                {isLoading && (
                    <div className="p-8 text-center text-slate-500">
                        Loading bookings...
                    </div>
                )}

                {isError && (
                    <div className="p-8 text-center text-red-600">
                        Failed to load bookings.
                    </div>
                )}

                {!isLoading && !isError && data && data.data.length === 0 && (
                    <div className="p-8 text-center text-slate-500">
                        No bookings found matching the selected filters.
                    </div>
                )}

                {data && data.data.length > 0 && (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                                    <th className="py-3 px-2">Guest</th>
                                    <th className="py-3 px-2">Property</th>
                                    <th className="py-3 px-2">
                                        Check-In / Out
                                    </th>
                                    <th className="py-3 px-2">Payment & Ref</th>
                                    <th className="py-3 px-2">Financials</th>
                                    <th className="py-3 px-2">Status</th>
                                    <th className="py-3 px-2 text-right">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {data.data.map((booking) => {
                                    const currentStatus =
                                        booking.status || "confirmed";
                                    const isCancelledOrRefunded =
                                        currentStatus === "cancelled" ||
                                        currentStatus === "refunded";

                                    return (
                                        <tr
                                            key={booking._id}
                                            className="hover:bg-slate-50"
                                        >
                                            <td className="py-3 px-2">
                                                <div className="font-semibold text-slate-800">
                                                    {booking.firstName}{" "}
                                                    {booking.lastName}
                                                </div>
                                                <div className="text-xs text-slate-500">
                                                    {booking.email}
                                                </div>
                                                <div className="text-[11px] text-slate-500">
                                                    {booking.adultCount} adults,{" "}
                                                    {booking.childCount} children
                                                </div>
                                            </td>
                                            <td className="py-3 px-2">
                                                <div className="font-medium text-slate-800">
                                                    {booking.hotelName}
                                                </div>
                                                <div className="text-xs text-slate-500">
                                                    {booking.hotelCity},{" "}
                                                    {booking.hotelCountry}
                                                </div>
                                            </td>
                                            <td className="py-3 px-2 text-xs">
                                                <div>
                                                    <strong>In:</strong>{" "}
                                                    {new Date(
                                                        booking.checkIn
                                                    ).toLocaleDateString()}
                                                </div>
                                                <div>
                                                    <strong>Out:</strong>{" "}
                                                    {new Date(
                                                        booking.checkOut
                                                    ).toLocaleDateString()}
                                                </div>
                                                <div className="text-slate-500">
                                                    {booking.numberOfNights || 1}{" "}
                                                    night(s)
                                                </div>
                                            </td>
                                            <td className="py-3 px-2 text-xs">
                                                <span
                                                    className={`px-2 py-0.5 rounded font-semibold uppercase ${
                                                        booking.paymentStatus ===
                                                        "refunded"
                                                            ? "bg-red-100 text-red-700"
                                                            : "bg-emerald-100 text-emerald-800"
                                                    }`}
                                                >
                                                    {booking.paymentStatus ||
                                                        "succeeded"}
                                                </span>
                                                <div className="text-[11px] text-slate-500 mt-1 font-mono truncate max-w-[140px]">
                                                    {booking.paymentIntentId ||
                                                        "N/A"}
                                                </div>
                                            </td>
                                            <td className="py-3 px-2 text-xs">
                                                <div>
                                                    Gross:{" "}
                                                    <strong>
                                                        $
                                                        {Number(
                                                            booking.totalCost
                                                        ).toFixed(2)}
                                                    </strong>
                                                </div>
                                                <div className="text-emerald-700 font-semibold">
                                                    Net: $
                                                    {Number(
                                                        booking.ownerEarnings ??
                                                            0
                                                    ).toFixed(2)}
                                                </div>
                                            </td>
                                            <td className="py-3 px-2">
                                                <span
                                                    className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase ${
                                                        isCancelledOrRefunded
                                                            ? "bg-red-100 text-red-700"
                                                            : currentStatus ===
                                                                "completed"
                                                              ? "bg-slate-200 text-slate-700"
                                                              : currentStatus ===
                                                                  "checked_in"
                                                                ? "bg-blue-100 text-blue-800"
                                                                : "bg-green-100 text-green-800"
                                                    }`}
                                                >
                                                    {currentStatus.replace(
                                                        "_",
                                                        " "
                                                    )}
                                                </span>
                                            </td>
                                            <td className="py-3 px-2 text-right space-x-1 whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSelectedBooking(
                                                            booking
                                                        )
                                                    }
                                                    className="text-xs px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded font-semibold"
                                                >
                                                    Details
                                                </button>
                                                {currentStatus ===
                                                    "confirmed" && (
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            statusMutation.isLoading
                                                        }
                                                        onClick={() =>
                                                            handleStatusChange(
                                                                booking,
                                                                "checked_in"
                                                            )
                                                        }
                                                        className="text-xs px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded font-semibold"
                                                    >
                                                        Check In
                                                    </button>
                                                )}
                                                {(currentStatus ===
                                                    "confirmed" ||
                                                    currentStatus ===
                                                        "checked_in") && (
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            statusMutation.isLoading
                                                        }
                                                        onClick={() =>
                                                            handleStatusChange(
                                                                booking,
                                                                "completed"
                                                            )
                                                        }
                                                        className="text-xs px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-semibold"
                                                    >
                                                        Complete
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {data && data.pagination.pages > 1 && (
                    <div className="mt-4">
                        <Pagination
                            page={data.pagination.page}
                            pages={data.pagination.pages}
                            onPageChange={(p) => setPage(p)}
                        />
                    </div>
                )}
            </div>

            {/* Booking Details & History Drawer / Modal */}
            {selectedBooking && (
                <div className="bg-slate-50 border-2 border-slate-300 rounded-xl p-6 shadow-md space-y-4">
                    <div className="flex justify-between items-start">
                        <div>
                            <h4 className="text-lg font-bold text-[#3e3e3e]">
                                Booking Details & Audit History
                            </h4>
                            <p className="text-xs text-slate-500">
                                Booking ID: {selectedBooking._id} • Property:{" "}
                                {selectedBooking.hotelName}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSelectedBooking(null)}
                            className="text-xs font-bold px-3 py-1 bg-slate-200 rounded hover:bg-slate-300"
                        >
                            Close
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm bg-white p-4 rounded-lg border">
                        <div>
                            <p className="text-xs font-bold uppercase text-slate-400">
                                Guest Information
                            </p>
                            <p className="font-semibold mt-1">
                                {selectedBooking.firstName}{" "}
                                {selectedBooking.lastName}
                            </p>
                            <p className="text-slate-600">
                                {selectedBooking.email}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                                {selectedBooking.adultCount} Adults,{" "}
                                {selectedBooking.childCount} Children
                            </p>
                        </div>
                        <div>
                            <p className="text-xs font-bold uppercase text-slate-400">
                                Stay Schedule
                            </p>
                            <p className="mt-1">
                                <strong>Check-In:</strong>{" "}
                                {new Date(
                                    selectedBooking.checkIn
                                ).toDateString()}
                            </p>
                            <p>
                                <strong>Check-Out:</strong>{" "}
                                {new Date(
                                    selectedBooking.checkOut
                                ).toDateString()}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                                Duration:{" "}
                                {selectedBooking.numberOfNights || 1} night(s)
                            </p>
                        </div>
                        <div>
                            <p className="text-xs font-bold uppercase text-slate-400">
                                Financial Breakdown
                            </p>
                            <p className="mt-1">
                                Gross Paid: $
                                {Number(selectedBooking.totalCost).toFixed(2)}
                            </p>
                            <p className="text-xs text-slate-600">
                                Platform Fee (10%): $
                                {Number(
                                    selectedBooking.platformFee ?? 0
                                ).toFixed(2)}
                            </p>
                            <p className="text-xs text-red-600">
                                Refunded: $
                                {Number(
                                    selectedBooking.refundAmount ?? 0
                                ).toFixed(2)}
                            </p>
                            <p className="font-bold text-emerald-700 mt-1">
                                Net Owner Earnings: $
                                {Number(
                                    selectedBooking.ownerEarnings ?? 0
                                ).toFixed(2)}
                            </p>
                            <p className="text-[11px] text-slate-500 font-mono mt-1">
                                Stripe Ref:{" "}
                                {selectedBooking.paymentIntentId || "N/A"}
                            </p>
                        </div>
                    </div>

                    {/* Status History */}
                    <div className="bg-white p-4 rounded-lg border space-y-2">
                        <p className="text-xs font-bold uppercase text-slate-400">
                            Booking Status History
                        </p>
                        {!selectedBooking.statusHistory ||
                        selectedBooking.statusHistory.length === 0 ? (
                            <p className="text-xs text-slate-500">
                                Initial confirmation recorded on{" "}
                                {new Date(
                                    selectedBooking.createdAt ||
                                        selectedBooking.checkIn
                                ).toLocaleString()}
                            </p>
                        ) : (
                            <ul className="space-y-1 text-xs">
                                {selectedBooking.statusHistory.map(
                                    (entry, idx) => (
                                        <li
                                            key={idx}
                                            className="flex justify-between border-b border-slate-100 py-1"
                                        >
                                            <span>
                                                <strong className="uppercase">
                                                    {entry.status}
                                                </strong>{" "}
                                                — {entry.note}
                                            </span>
                                            <span className="text-slate-500">
                                                {new Date(
                                                    entry.changedAt
                                                ).toLocaleString()}
                                            </span>
                                        </li>
                                    )
                                )}
                            </ul>
                        )}
                    </div>

                    {/* Cancellation Section */}
                    {selectedBooking.status !== "cancelled" &&
                        selectedBooking.status !== "refunded" &&
                        selectedBooking.status !== "completed" && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
                                <input
                                    type="text"
                                    placeholder="Cancellation reason (optional)..."
                                    value={cancelReason}
                                    onChange={(e) =>
                                        setCancelReason(e.target.value)
                                    }
                                    className="border border-red-300 rounded px-3 py-1.5 text-sm w-full sm:w-2/3 bg-white"
                                />
                                <button
                                    type="button"
                                    disabled={cancelMutation.isLoading}
                                    onClick={() =>
                                        handleCancelBooking(selectedBooking)
                                    }
                                    className="bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-4 py-2 rounded whitespace-nowrap disabled:bg-gray-400"
                                >
                                    {cancelMutation.isLoading
                                        ? "Cancelling..."
                                        : "Cancel Booking & Issue Refund"}
                                </button>
                            </div>
                        )}
                </div>
            )}
        </div>
    );
};

export default BookingsTab;

