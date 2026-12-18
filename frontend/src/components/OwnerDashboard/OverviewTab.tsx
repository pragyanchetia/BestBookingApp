import { Link } from "react-router-dom";
import { OwnerDashboardOverviewResponse } from "../../../../backend/src/shared/types";
import {
    BsBuilding,
    BsCalendarCheck,
    BsCashStack,
    BsExclamationTriangle,
    BsGraphUpArrow,
    BsShieldCheck,
} from "react-icons/bs";

type Props = {
    overview: OwnerDashboardOverviewResponse;
    onNavigateTab: (
        tab:
            | "overview"
            | "bookings"
            | "properties"
            | "analytics"
            | "transactions"
            | "settings"
    ) => void;
};

const OverviewTab = ({ overview, onNavigateTab }: Props) => {
    const {
        totalProperties,
        activeProperties,
        unavailableProperties,
        totalBookings,
        upcomingCheckInsCount,
        upcomingCheckOutsCount,
        upcomingCheckIns,
        upcomingCheckOuts,
        bookingStatusBreakdown,
        financials,
        monthlyTrends,
        propertyPerformance,
    } = overview;

    const maxMonthlyGross = Math.max(
        1,
        ...monthlyTrends.map((m) => m.grossBookingValue)
    );

    return (
        <div className="space-y-6">
            {/* Top KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Properties Owned
                            </p>
                            <p
                                data-testid="kpi-total-properties"
                                className="text-3xl font-bold text-[#3e3e3e] mt-1"
                            >
                                {totalProperties}
                            </p>
                        </div>
                        <span className="p-2.5 bg-[#66fcf2]/30 text-[#3e3e3e] rounded-lg">
                            <BsBuilding size={20} />
                        </span>
                    </div>
                    <div className="mt-3 text-xs text-slate-600 flex gap-3">
                        <span className="text-green-700 font-semibold">
                            {activeProperties} Active
                        </span>
                        <span>•</span>
                        <span className="text-amber-700 font-semibold">
                            {unavailableProperties} Paused
                        </span>
                    </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Total Bookings
                            </p>
                            <p
                                data-testid="kpi-total-bookings"
                                className="text-3xl font-bold text-[#3e3e3e] mt-1"
                            >
                                {totalBookings}
                            </p>
                        </div>
                        <span className="p-2.5 bg-blue-100 text-blue-700 rounded-lg">
                            <BsCalendarCheck size={20} />
                        </span>
                    </div>
                    <div className="mt-3 text-xs text-slate-600 flex flex-wrap gap-2">
                        <span className="text-blue-700 font-semibold">
                            {bookingStatusBreakdown.active} Active
                        </span>
                        <span>•</span>
                        <span className="text-green-700 font-semibold">
                            {bookingStatusBreakdown.completed} Completed
                        </span>
                        <span>•</span>
                        <span className="text-red-600 font-semibold">
                            {bookingStatusBreakdown.cancelled +
                                bookingStatusBreakdown.refunded}{" "}
                            Cancelled
                        </span>
                    </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Gross Booking Value
                            </p>
                            <p
                                data-testid="kpi-gross-booking-value"
                                className="text-3xl font-bold text-[#3e3e3e] mt-1"
                            >
                                ${financials.grossBookingValue.toFixed(2)}
                            </p>
                        </div>
                        <span className="p-2.5 bg-emerald-100 text-emerald-700 rounded-lg">
                            <BsCashStack size={20} />
                        </span>
                    </div>
                    <div className="mt-3 text-xs text-slate-600">
                        Customer Payments:{" "}
                        <span className="font-semibold text-slate-800">
                            ${financials.customerPaymentsTotal.toFixed(2)}
                        </span>{" "}
                        ({financials.successfulPaymentsCount} paid)
                    </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Net Owner Earnings
                            </p>
                            <p
                                data-testid="kpi-net-owner-earnings"
                                className="text-3xl font-bold text-emerald-700 mt-1"
                            >
                                ${financials.ownerEarningsTotal.toFixed(2)}
                            </p>
                        </div>
                        <span className="p-2.5 bg-purple-100 text-purple-700 rounded-lg">
                            <BsGraphUpArrow size={20} />
                        </span>
                    </div>
                    <div className="mt-3 text-xs text-slate-600 flex justify-between">
                        <span>
                            Refunds:{" "}
                            <strong className="text-red-600">
                                ${financials.refundTotals.toFixed(2)}
                            </strong>
                        </span>
                        <span>
                            Fees (10%):{" "}
                            <strong>
                                ${financials.platformFeesTotal.toFixed(2)}
                            </strong>
                        </span>
                    </div>
                </div>
            </div>

            {/* Stripe Payout & Financial Transparency Notice */}
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-start">
                <BsExclamationTriangle
                    className="text-amber-600 shrink-0 mt-1"
                    size={20}
                />
                <div className="text-xs sm:text-sm text-amber-900 space-y-1">
                    <div className="font-bold flex items-center gap-2">
                        <span>
                            Financial & Payout Settlement Status (Stripe
                            Integration)
                        </span>
                        <span className="px-2 py-0.5 bg-amber-200 text-amber-900 rounded text-xs uppercase font-bold">
                            Stripe Connect: {financials.stripeConnectStatus.replace("_", " ")}
                        </span>
                    </div>
                    <p>{financials.payoutLimitationNotice}</p>
                    <div className="pt-1 flex flex-wrap gap-4 font-semibold text-xs">
                        <span>
                            Customer Payments Collected: $
                            {financials.customerPaymentsTotal.toFixed(2)}
                        </span>
                        <span>
                            Refunds Issued: ${financials.refundTotals.toFixed(2)}
                        </span>
                        <span>
                            Platform Fees (10%): $
                            {financials.platformFeesTotal.toFixed(2)}
                        </span>
                        <span>
                            Accrued Owner Balance: $
                            {financials.pendingOwnerBalance.toFixed(2)}
                        </span>
                        <span>
                            Actual Stripe Transfers Paid Out: $
                            {financials.actualStripePayoutsTotal.toFixed(2)}
                        </span>
                    </div>
                </div>
            </div>

            {/* Monthly Revenue & Bookings Chart */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-6">
                    <div>
                        <h3 className="text-lg font-bold text-[#3e3e3e]">
                            Monthly Revenue & Booking Performance (Last 12
                            Months)
                        </h3>
                        <p className="text-xs text-slate-500">
                            Comparing Gross Booking Value vs. Net Owner Earnings
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => onNavigateTab("analytics")}
                        className="text-xs font-bold text-blue-600 hover:underline"
                    >
                        View Detailed Financial Analytics →
                    </button>
                </div>

                <div className="grid grid-cols-12 gap-2 items-end h-48 pt-6 border-b border-slate-200 pb-2">
                    {monthlyTrends.map((m) => {
                        const grossHeightPct = Math.max(
                            4,
                            Math.round(
                                (m.grossBookingValue / maxMonthlyGross) * 100
                            )
                        );
                        const netHeightPct = Math.max(
                            2,
                            Math.round(
                                (m.ownerEarnings / maxMonthlyGross) * 100
                            )
                        );

                        return (
                            <div
                                key={m.monthKey}
                                className="flex flex-col items-center h-full justify-end group relative"
                            >
                                <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-12 bg-slate-800 text-white text-[10px] rounded px-2 py-1 whitespace-nowrap z-10 pointer-events-none">
                                    {m.label}: Gross $
                                    {m.grossBookingValue.toFixed(0)} | Net $
                                    {m.ownerEarnings.toFixed(0)} (
                                    {m.bookingsCount} bookings)
                                </div>
                                <div className="w-full flex justify-center items-end gap-0.5 h-36">
                                    <div
                                        style={{ height: `${grossHeightPct}%` }}
                                        className="w-2.5 sm:w-3 bg-blue-400 rounded-t"
                                        title={`Gross: $${m.grossBookingValue.toFixed(2)}`}
                                    />
                                    <div
                                        style={{ height: `${netHeightPct}%` }}
                                        className="w-2.5 sm:w-3 bg-emerald-500 rounded-t"
                                        title={`Net Earnings: $${m.ownerEarnings.toFixed(2)}`}
                                    />
                                </div>
                                <span className="text-[10px] text-slate-600 mt-1 truncate max-w-full">
                                    {m.label.split(" ")[0]}
                                </span>
                            </div>
                        );
                    })}
                </div>
                <div className="flex items-center justify-end gap-4 mt-3 text-xs text-slate-600">
                    <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 bg-blue-400 inline-block rounded-sm" />
                        Gross Booking Value
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 bg-emerald-500 inline-block rounded-sm" />
                        Net Owner Earnings
                    </span>
                </div>
            </div>

            {/* Upcoming Check-ins & Check-outs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-base text-[#3e3e3e]">
                            Upcoming Check-Ins ({upcomingCheckInsCount})
                        </h3>
                        <button
                            type="button"
                            onClick={() => onNavigateTab("bookings")}
                            className="text-xs text-blue-600 hover:underline font-semibold"
                        >
                            Manage All
                        </button>
                    </div>
                    {upcomingCheckIns.length === 0 ? (
                        <p className="text-sm text-slate-500 py-4 text-center">
                            No upcoming check-ins scheduled.
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {upcomingCheckIns.slice(0, 5).map((item) => (
                                <div
                                    key={item._id}
                                    className="flex justify-between items-center border-b border-slate-100 pb-2 text-sm"
                                >
                                    <div>
                                        <p className="font-semibold text-slate-800">
                                            {item.firstName} {item.lastName}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {item.hotelName} •{" "}
                                            {item.adultCount}A,{" "}
                                            {item.childCount}C
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs font-bold text-blue-700">
                                            {new Date(
                                                item.checkIn
                                            ).toLocaleDateString()}
                                        </p>
                                        <p className="text-[11px] text-slate-500">
                                            ${Number(item.totalCost).toFixed(2)}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-base text-[#3e3e3e]">
                            Upcoming Check-Outs ({upcomingCheckOutsCount})
                        </h3>
                        <button
                            type="button"
                            onClick={() => onNavigateTab("bookings")}
                            className="text-xs text-blue-600 hover:underline font-semibold"
                        >
                            Manage All
                        </button>
                    </div>
                    {upcomingCheckOuts.length === 0 ? (
                        <p className="text-sm text-slate-500 py-4 text-center">
                            No upcoming check-outs scheduled.
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {upcomingCheckOuts.slice(0, 5).map((item) => (
                                <div
                                    key={item._id}
                                    className="flex justify-between items-center border-b border-slate-100 pb-2 text-sm"
                                >
                                    <div>
                                        <p className="font-semibold text-slate-800">
                                            {item.firstName} {item.lastName}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {item.hotelName}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs font-bold text-emerald-700">
                                            {new Date(
                                                item.checkOut
                                            ).toLocaleDateString()}
                                        </p>
                                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase font-semibold">
                                            {item.status || "confirmed"}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Property-wise Performance Table */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                <div className="flex justify-between items-center mb-4">
                    <div>
                        <h3 className="text-lg font-bold text-[#3e3e3e]">
                            Property-Wise Performance
                        </h3>
                        <p className="text-xs text-slate-500">
                            Verified bookings, occupancy, and revenue metrics
                            across your properties
                        </p>
                    </div>
                    <Link
                        to="/add-hotel"
                        className="text-xs bg-[#66fcf2] text-[#3e3e3e] font-bold px-3 py-2 rounded-lg hover:opacity-90"
                    >
                        + Add Property
                    </Link>
                </div>

                {propertyPerformance.length === 0 ? (
                    <div className="text-center py-8 text-slate-500 text-sm">
                        You have not listed any properties yet.{" "}
                        <Link
                            to="/add-hotel"
                            className="text-blue-600 underline font-semibold"
                        >
                            Add your first hotel
                        </Link>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                                    <th className="py-3 px-2">Property</th>
                                    <th className="py-3 px-2">Status</th>
                                    <th className="py-3 px-2">Rate/Night</th>
                                    <th className="py-3 px-2">Bookings</th>
                                    <th className="py-3 px-2">30d Occupancy</th>
                                    <th className="py-3 px-2">Gross Value</th>
                                    <th className="py-3 px-2">Refunds</th>
                                    <th className="py-3 px-2">Net Earnings</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {propertyPerformance.map((prop) => (
                                    <tr
                                        key={prop.hotelId}
                                        className="hover:bg-slate-50"
                                    >
                                        <td className="py-3 px-2 font-semibold text-slate-800">
                                            <div>{prop.name}</div>
                                            <div className="text-xs font-normal text-slate-500">
                                                {[
                                                    prop.addressLine1,
                                                    prop.city,
                                                    prop.state,
                                                    prop.country,
                                                    prop.pinCode,
                                                ]
                                                    .filter(Boolean)
                                                    .join(", ")}
                                            </div>
                                            <div className="text-[11px] font-normal text-blue-700 mt-0.5">
                                                Capacity:{" "}
                                                {prop.availableAdults ??
                                                    prop.adultCount ??
                                                    2}
                                                /{prop.adultCount ?? 2}A,{" "}
                                                {prop.availableChildren ??
                                                    prop.childCount ??
                                                    0}
                                                /{prop.childCount ?? 0}C •{" "}
                                                {prop.starRating > 0
                                                    ? `${Number(
                                                          prop.starRating
                                                      ).toFixed(1)} ★`
                                                    : "Unrated"}
                                            </div>
                                        </td>
                                        <td className="py-3 px-2">
                                            <span
                                                className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                                                    prop.isAvailable
                                                        ? "bg-green-100 text-green-800"
                                                        : "bg-amber-100 text-amber-800"
                                                }`}
                                            >
                                                {prop.isAvailable
                                                    ? "Available"
                                                    : "Paused"}
                                            </span>
                                        </td>
                                        <td className="py-3 px-2">
                                            ${prop.pricePerNight.toFixed(2)}
                                        </td>
                                        <td className="py-3 px-2">
                                            <span className="font-bold">
                                                {prop.totalBookings}
                                            </span>{" "}
                                            <span className="text-xs text-slate-500">
                                                ({prop.activeBookings} active)
                                            </span>
                                        </td>
                                        <td className="py-3 px-2">
                                            <div className="flex items-center gap-1.5">
                                                <BsShieldCheck className="text-blue-600" />
                                                <span>
                                                    {prop.occupancyRate}%
                                                </span>
                                            </div>
                                        </td>
                                        <td className="py-3 px-2 font-medium">
                                            ${prop.grossBookingValue.toFixed(2)}
                                        </td>
                                        <td className="py-3 px-2 text-red-600">
                                            ${prop.refunds.toFixed(2)}
                                        </td>
                                        <td className="py-3 px-2 font-bold text-emerald-700">
                                            ${prop.ownerEarnings.toFixed(2)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default OverviewTab;

