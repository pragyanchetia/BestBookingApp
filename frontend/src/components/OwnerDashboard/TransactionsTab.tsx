import { useState } from "react";
import { useQuery } from "react-query";
import * as apiClient from "../../api-client";
import { OwnerPropertyPerformance } from "../../../../backend/src/shared/types";
import Pagination from "../Pagination";

type Props = {
    properties: OwnerPropertyPerformance[];
};

const TransactionsTab = ({ properties }: Props) => {
    const [hotelId, setHotelId] = useState<string>("");
    const [paymentStatus, setPaymentStatus] = useState<string>("");
    const [page, setPage] = useState<number>(1);

    const { data, isLoading, isError } = useQuery(
        ["fetchOwnerTransactions", hotelId, paymentStatus, page],
        () =>
            apiClient.fetchOwnerTransactions({
                hotelId: hotelId || undefined,
                paymentStatus: paymentStatus || undefined,
                page,
                limit: 15,
            })
    );

    return (
        <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h3 className="text-lg font-bold text-[#3e3e3e]">
                        Stripe Transaction & Settlement History
                    </h3>
                    <p className="text-xs text-slate-500">
                        Verified customer payment references, refund ledger,
                        platform fees, and payout settlement status
                    </p>
                </div>

                <div className="flex flex-wrap gap-3 text-sm">
                    <select
                        aria-label="Filter Transactions by Property"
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
                        aria-label="Filter Transactions by Payment Status"
                        value={paymentStatus}
                        onChange={(e) => {
                            setPaymentStatus(e.target.value);
                            setPage(1);
                        }}
                        className="border border-slate-300 rounded-lg px-3 py-2"
                    >
                        <option value="">All Payment Statuses</option>
                        <option value="succeeded">Succeeded</option>
                        <option value="refunded">Refunded</option>
                    </select>
                </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                {isLoading && (
                    <div className="p-8 text-center text-slate-500">
                        Loading transaction history...
                    </div>
                )}

                {isError && (
                    <div className="p-8 text-center text-red-600">
                        Unable to load transaction history.
                    </div>
                )}

                {!isLoading &&
                    !isError &&
                    data &&
                    data.data.length === 0 && (
                        <div className="p-8 text-center text-slate-500">
                            No transactions recorded yet.
                        </div>
                    )}

                {data && data.data.length > 0 && (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                                    <th className="py-3 px-2">Date</th>
                                    <th className="py-3 px-2">
                                        Stripe Payment Ref
                                    </th>
                                    <th className="py-3 px-2">
                                        Property & Guest
                                    </th>
                                    <th className="py-3 px-2">
                                        Customer Charge
                                    </th>
                                    <th className="py-3 px-2">Refund</th>
                                    <th className="py-3 px-2">Platform Fee</th>
                                    <th className="py-3 px-2">Owner Net</th>
                                    <th className="py-3 px-2">
                                        Payout Settlement
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {data.data.map((tx) => (
                                    <tr
                                        key={tx.bookingId}
                                        className="hover:bg-slate-50"
                                    >
                                        <td className="py-3 px-2 text-xs text-slate-600">
                                            {new Date(
                                                tx.createdAt
                                            ).toLocaleDateString()}
                                        </td>
                                        <td className="py-3 px-2 font-mono text-xs text-slate-700">
                                            <div>{tx.paymentIntentId}</div>
                                            <span
                                                className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-sans font-bold uppercase ${
                                                    tx.paymentStatus ===
                                                    "refunded"
                                                        ? "bg-red-100 text-red-700"
                                                        : "bg-green-100 text-green-800"
                                                }`}
                                            >
                                                {tx.paymentStatus}
                                            </span>
                                        </td>
                                        <td className="py-3 px-2">
                                            <div className="font-semibold text-slate-800">
                                                {tx.hotelName}
                                            </div>
                                            <div className="text-xs text-slate-500">
                                                {tx.guestName} ({tx.guestEmail})
                                            </div>
                                        </td>
                                        <td className="py-3 px-2 font-medium">
                                            $
                                            {tx.customerPaymentAmount.toFixed(
                                                2
                                            )}{" "}
                                            <span className="text-[10px] text-slate-400">
                                                {tx.currency}
                                            </span>
                                        </td>
                                        <td className="py-3 px-2 text-red-600">
                                            {tx.refundAmount > 0
                                                ? `-$${tx.refundAmount.toFixed(2)}`
                                                : "$0.00"}
                                        </td>
                                        <td className="py-3 px-2 text-slate-600">
                                            -${tx.platformFee.toFixed(2)}
                                        </td>
                                        <td className="py-3 px-2 font-bold text-emerald-700">
                                            ${tx.ownerEarnings.toFixed(2)}
                                        </td>
                                        <td className="py-3 px-2 text-xs">
                                            <span
                                                className={`px-2 py-1 rounded-full font-semibold ${
                                                    tx.payoutStatus ===
                                                    "refunded"
                                                        ? "bg-red-50 text-red-700"
                                                        : tx.payoutStatus ===
                                                            "held_by_platform"
                                                          ? "bg-amber-100 text-amber-900"
                                                          : "bg-slate-100 text-slate-600"
                                                }`}
                                            >
                                                {tx.payoutStatus ===
                                                "held_by_platform"
                                                    ? "Held in Platform Balance"
                                                    : tx.payoutStatus ===
                                                        "refunded"
                                                      ? "Refunded to Customer"
                                                      : "N/A"}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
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
        </div>
    );
};

export default TransactionsTab;

