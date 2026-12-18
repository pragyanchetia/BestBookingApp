import { useState } from "react";
import { useQuery } from "react-query";
import * as apiClient from "../api-client";
import OverviewTab from "../components/OwnerDashboard/OverviewTab";
import BookingsTab from "../components/OwnerDashboard/BookingsTab";
import PropertiesTab from "../components/OwnerDashboard/PropertiesTab";
import AnalyticsTab from "../components/OwnerDashboard/AnalyticsTab";
import TransactionsTab from "../components/OwnerDashboard/TransactionsTab";
import AccountSettingsTab from "../components/OwnerDashboard/AccountSettingsTab";
import {
    BsBarChartLine,
    BsBuilding,
    BsCalendarCheck,
    BsCreditCard2Front,
    BsGear,
    BsGrid1X2,
} from "react-icons/bs";

type DashboardTab =
    | "overview"
    | "bookings"
    | "properties"
    | "analytics"
    | "transactions"
    | "settings";

const OwnerDashboard = () => {
    const [activeTab, setActiveTab] = useState<DashboardTab>("overview");

    const {
        data: overviewData,
        isLoading,
        isError,
        refetch,
    } = useQuery("fetchOwnerOverview", apiClient.fetchOwnerOverview);

    const navItems: Array<{
        id: DashboardTab;
        label: string;
        icon: React.ReactNode;
    }> = [
        {
            id: "overview",
            label: "Overview",
            icon: <BsGrid1X2 size={16} />,
        },
        {
            id: "bookings",
            label: "Booking Management",
            icon: <BsCalendarCheck size={16} />,
        },
        {
            id: "properties",
            label: "Properties",
            icon: <BsBuilding size={16} />,
        },
        {
            id: "analytics",
            label: "Revenue Analytics",
            icon: <BsBarChartLine size={16} />,
        },
        {
            id: "transactions",
            label: "Transaction History",
            icon: <BsCreditCard2Front size={16} />,
        },
        {
            id: "settings",
            label: "Account Settings",
            icon: <BsGear size={16} />,
        },
    ];

    return (
        <div className="space-y-6">
            {/* Dashboard Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-200 pb-4">
                <div>
                    <h1 className="text-3xl font-bold text-[#3e3e3e]">
                        Hotel Owner Dashboard
                    </h1>
                    <p className="text-sm text-slate-600">
                        Manage your properties, guest reservations, revenue
                        analytics, and financial settlements
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => refetch()}
                    className="text-xs font-bold bg-slate-200 hover:bg-slate-300 text-slate-800 px-3 py-2 rounded-lg"
                >
                    Refresh Data
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 items-start">
                {/* Sidebar Navigation */}
                <aside
                    aria-label="Owner Dashboard Navigation"
                    className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex lg:flex-col gap-1 overflow-x-auto"
                >
                    {navItems.map((item) => {
                        const isActive = activeTab === item.id;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => setActiveTab(item.id)}
                                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-bold whitespace-nowrap transition-colors text-left ${
                                    isActive
                                        ? "bg-[#3e3e3e] text-[#66fcf2]"
                                        : "text-slate-700 hover:bg-slate-100"
                                }`}
                            >
                                {item.icon}
                                <span>{item.label}</span>
                            </button>
                        );
                    })}
                </aside>

                {/* Main Content Panel */}
                <main className="min-w-0">
                    {isLoading && (
                        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-500">
                            Loading owner dashboard data...
                        </div>
                    )}

                    {isError && (
                        <div
                            role="alert"
                            className="bg-red-50 border border-red-200 rounded-xl p-8 text-center text-red-700 space-y-3"
                        >
                            <p className="font-bold">
                                Unable to load owner dashboard data.
                            </p>
                            <button
                                type="button"
                                onClick={() => refetch()}
                                className="text-xs font-bold bg-red-600 text-white px-4 py-2 rounded"
                            >
                                Try Again
                            </button>
                        </div>
                    )}

                    {!isLoading && !isError && overviewData && (
                        <>
                            {activeTab === "overview" && (
                                <OverviewTab
                                    overview={overviewData}
                                    onNavigateTab={(tab) => setActiveTab(tab)}
                                />
                            )}
                            {activeTab === "bookings" && (
                                <BookingsTab
                                    properties={
                                        overviewData.propertyPerformance
                                    }
                                />
                            )}
                            {activeTab === "properties" && (
                                <PropertiesTab
                                    properties={
                                        overviewData.propertyPerformance
                                    }
                                />
                            )}
                            {activeTab === "analytics" && (
                                <AnalyticsTab
                                    properties={
                                        overviewData.propertyPerformance
                                    }
                                />
                            )}
                            {activeTab === "transactions" && (
                                <TransactionsTab
                                    properties={
                                        overviewData.propertyPerformance
                                    }
                                />
                            )}
                            {activeTab === "settings" && (
                                <AccountSettingsTab />
                            )}
                        </>
                    )}
                </main>
            </div>
        </div>
    );
};

export default OwnerDashboard;

