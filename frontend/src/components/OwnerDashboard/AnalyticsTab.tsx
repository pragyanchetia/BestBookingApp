import { useState } from "react";
import { useQuery } from "react-query";
import * as apiClient from "../../api-client";
import { OwnerPropertyPerformance } from "../../../../backend/src/shared/types";
import { useAppContext } from "../../contexts/AppContext";
import { BsDownload, BsInfoCircle } from "react-icons/bs";

type Props = {
    properties: OwnerPropertyPerformance[];
};

const AnalyticsTab = ({ properties }: Props) => {
    const { showToast } = useAppContext();

    const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">(
        "monthly"
    );
    const [selectedHotelId, setSelectedHotelId] = useState<string>("");
    const [isDownloadingCsv, setIsDownloadingCsv] = useState(false);

    const { data, isLoading, isError } = useQuery(
        ["fetchOwnerAnalytics", period, selectedHotelId],
        () =>
            apiClient.fetchOwnerAnalytics(
                period,
                selectedHotelId || undefined
            )
    );

    const handleDownloadCsv = async () => {
        setIsDownloadingCsv(true);
        try {
            await apiClient.downloadOwnerReportCsv({
                hotelId: selectedHotelId || undefined,
            });
            showToast({
                message: "Financial CSV report downloaded!",
                type: "SUCCESS",
            });
        } catch (err) {
            showToast({
                message:
                    err instanceof Error
                        ? err.message
                        : "Failed to download CSV report",
                type: "ERROR",
            });
        } finally {
            setIsDownloadingCsv(false);
        }
    };

    const financials = data?.financials;
    const timeSeries = data?.timeSeries || [];
    const maxChartVal = Math.max(
        1,
        ...timeSeries.map((pt) => pt.grossBookingValue)
    );

    return (
        <div className="space-y-6">
            {/* Controls Header */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h3 className="text-lg font-bold text-[#3e3e3e]">
                        Revenue & Financial Analytics
                    </h3>
                    <p className="text-xs text-slate-500">
                        Complete breakdown of customer payments, gross booking
                        value, refunds, platform fees, owner earnings, and
                        payouts
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <select
                        aria-label="Filter Analytics by Property"
                        value={selectedHotelId}
                        onChange={(e) => setSelectedHotelId(e.target.value)}
                        className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    >
                        <option value="">All Owned Properties</option>
                        {properties.map((p) => (
                            <option key={p.hotelId} value={p.hotelId}>
                                {p.name}
                            </option>
                        ))}
                    </select>

                    <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden text-xs font-bold">
                        {(["daily", "weekly", "monthly"] as const).map((p) => (
                            <button
                                key={p}
                                type="button"
                                onClick={() => setPeriod(p)}
                                className={`px-3 py-2 uppercase ${
                                    period === p
                                        ? "bg-[#3e3e3e] text-[#66fcf2]"
                                        : "bg-white text-slate-700 hover:bg-slate-100"
                                }`}
                            >
                                {p}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        disabled={isDownloadingCsv}
                        onClick={handleDownloadCsv}
                        className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2.5 rounded-lg disabled:bg-gray-400"
                    >
                        <BsDownload size={14} />
                        {isDownloadingCsv
                            ? "Generating CSV..."
                            : "Download Financial Report (CSV)"}
                    </button>
                </div>
            </div>

            {isLoading && (
                <div className="p-8 text-center text-slate-500 bg-white border rounded-xl">
                    Loading financial analytics...
                </div>
            )}

            {isError && (
                <div className="p-8 text-center text-red-600 bg-white border rounded-xl">
                    Error loading financial analytics.
                </div>
            )}

            {financials && (
                <>
                    {/* 6-Part Distinct Financial Summary Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                            <p className="text-xs font-bold uppercase text-slate-500">
                                1. Customer Payments Collected
                            </p>
                            <p className="text-2xl font-bold text-slate-900 mt-1">
                                ${financials.customerPaymentsTotal.toFixed(2)}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                                {financials.successfulPaymentsCount} verified
                                Stripe customer charge(s)
                            </p>
                        </div>

                        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                            <p className="text-xs font-bold uppercase text-slate-500">
                                2. Gross Booking Revenue
                            </p>
                            <p className="text-2xl font-bold text-blue-700 mt-1">
                                ${financials.grossBookingValue.toFixed(2)}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                                Total gross contract value of reservations
                            </p>
                        </div>

                        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                            <p className="text-xs font-bold uppercase text-slate-500">
                                3. Refunds Processed
                            </p>
                            <p className="text-2xl font-bold text-red-600 mt-1">
                                -${financials.refundTotals.toFixed(2)}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                                {financials.refundCount} refunded booking(s)
                            </p>
                        </div>

                        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                            <p className="text-xs font-bold uppercase text-slate-500">
                                4. Platform Fees (10%)
                            </p>
                            <p className="text-2xl font-bold text-slate-700 mt-1">
                                -${financials.platformFeesTotal.toFixed(2)}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                                10% platform commission on non-refunded stays
                            </p>
                        </div>

                        <div className="bg-white border border-emerald-300 rounded-xl p-5 shadow-sm">
                            <p className="text-xs font-bold uppercase text-emerald-800">
                                5. Net Owner Earnings (Accrued)
                            </p>
                            <p className="text-2xl font-bold text-emerald-700 mt-1">
                                ${financials.ownerEarningsTotal.toFixed(2)}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                                Payments minus refunds & platform commission
                            </p>
                        </div>

                        <div className="bg-slate-50 border border-amber-300 rounded-xl p-5 shadow-sm">
                            <p className="text-xs font-bold uppercase text-amber-900">
                                6. Actual Stripe Transfers & Payouts
                            </p>
                            <p className="text-2xl font-bold text-amber-800 mt-1">
                                ${financials.actualStripePayoutsTotal.toFixed(2)}
                            </p>
                            <p className="text-xs text-amber-900 mt-1">
                                Held in Platform Balance: $
                                {financials.pendingOwnerBalance.toFixed(2)}{" "}
                                (Stripe Connect{" "}
                                {financials.stripeConnectStatus.replace(
                                    "_",
                                    " "
                                )}
                                )
                            </p>
                        </div>
                    </div>

                    {/* Architecture Note */}
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3 text-xs text-blue-900">
                        <BsInfoCircle
                            className="text-blue-600 shrink-0 mt-0.5"
                            size={18}
                        />
                        <div>
                            <strong>
                                Accounting Distinction (Customer Payments vs.
                                Owner Payouts):
                            </strong>{" "}
                            {financials.payoutLimitationNotice}
                        </div>
                    </div>

                    {/* Time Series Chart */}
                    <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                        <h4 className="font-bold text-base text-[#3e3e3e] mb-4 capitalize">
                            {period} Revenue Breakdown
                        </h4>
                        <div className="overflow-x-auto">
                            <div className="flex items-end gap-2 h-52 pt-8 pb-2 min-w-[600px] border-b border-slate-200">
                                {timeSeries.map((pt) => {
                                    const grossPct = Math.max(
                                        3,
                                        Math.round(
                                            (pt.grossBookingValue /
                                                maxChartVal) *
                                                100
                                        )
                                    );
                                    const netPct = Math.max(
                                        2,
                                        Math.round(
                                            (pt.ownerEarnings / maxChartVal) *
                                                100
                                        )
                                    );

                                    return (
                                        <div
                                            key={pt.periodKey}
                                            className="flex-1 flex flex-col items-center h-full justify-end group relative"
                                        >
                                            <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-12 bg-slate-800 text-white text-[10px] rounded px-2 py-1 whitespace-nowrap z-10 pointer-events-none">
                                                {pt.label}: Gross $
                                                {pt.grossBookingValue.toFixed(
                                                    2
                                                )}{" "}
                                                | Net $
                                                {pt.ownerEarnings.toFixed(2)} |
                                                Refunds $
                                                {pt.refunds.toFixed(2)}
                                            </div>
                                            <div className="w-full flex justify-center items-end gap-0.5 h-36">
                                                <div
                                                    style={{
                                                        height: `${grossPct}%`,
                                                    }}
                                                    className="w-2.5 bg-blue-500 rounded-t"
                                                />
                                                <div
                                                    style={{
                                                        height: `${netPct}%`,
                                                    }}
                                                    className="w-2.5 bg-emerald-500 rounded-t"
                                                />
                                            </div>
                                            <span className="text-[10px] text-slate-500 mt-1.5 rotate-0 truncate max-w-[55px]">
                                                {pt.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Revenue by Property Table */}
                    <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                        <h4 className="font-bold text-base text-[#3e3e3e] mb-4">
                            Revenue Breakdown by Property
                        </h4>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                                        <th className="py-3 px-2">Property</th>
                                        <th className="py-3 px-2">Bookings</th>
                                        <th className="py-3 px-2">
                                            Nights Booked
                                        </th>
                                        <th className="py-3 px-2">
                                            Gross Revenue
                                        </th>
                                        <th className="py-3 px-2">
                                            Customer Payments
                                        </th>
                                        <th className="py-3 px-2">Refunds</th>
                                        <th className="py-3 px-2">
                                            Platform Fee (10%)
                                        </th>
                                        <th className="py-3 px-2">
                                            Net Owner Earnings
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {(data?.revenueByProperty || []).map(
                                        (prop) => (
                                            <tr
                                                key={prop.hotelId}
                                                className="hover:bg-slate-50"
                                            >
                                                <td className="py-3 px-2 font-semibold">
                                                    {prop.name}
                                                </td>
                                                <td className="py-3 px-2">
                                                    {prop.totalBookings}
                                                </td>
                                                <td className="py-3 px-2">
                                                    {prop.totalNightsBooked}
                                                </td>
                                                <td className="py-3 px-2">
                                                    $
                                                    {prop.grossBookingValue.toFixed(
                                                        2
                                                    )}
                                                </td>
                                                <td className="py-3 px-2">
                                                    $
                                                    {prop.customerPayments.toFixed(
                                                        2
                                                    )}
                                                </td>
                                                <td className="py-3 px-2 text-red-600">
                                                    -${prop.refunds.toFixed(2)}
                                                </td>
                                                <td className="py-3 px-2 text-slate-600">
                                                    -$
                                                    {prop.platformFees.toFixed(
                                                        2
                                                    )}
                                                </td>
                                                <td className="py-3 px-2 font-bold text-emerald-700">
                                                    $
                                                    {prop.ownerEarnings.toFixed(
                                                        2
                                                    )}
                                                </td>
                                            </tr>
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default AnalyticsTab;

