import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "react-query";
import * as apiClient from "../../api-client";
import { useAppContext } from "../../contexts/AppContext";

const AccountSettingsTab = () => {
    const { showToast } = useAppContext();
    const queryClient = useQueryClient();

    const { data: user, isLoading } = useQuery(
        "fetchCurrentUser",
        apiClient.fetchCurrentUser
    );

    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [phone, setPhone] = useState("");
    const [companyName, setCompanyName] = useState("");
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");

    useEffect(() => {
        if (user) {
            setFirstName(user.firstName || "");
            setLastName(user.lastName || "");
            setPhone(user.phone || "");
            setCompanyName(user.companyName || "");
        }
    }, [user]);

    const updateMutation = useMutation(apiClient.updateCurrentUserProfile, {
        onSuccess: () => {
            showToast({
                message: "Account settings updated successfully!",
                type: "SUCCESS",
            });
            setCurrentPassword("");
            setNewPassword("");
            queryClient.invalidateQueries("fetchCurrentUser");
        },
        onError: (err: Error) => {
            showToast({ message: err.message, type: "ERROR" });
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const payload: apiClient.UpdateProfilePayload = {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            phone: phone.trim(),
            companyName: companyName.trim(),
        };

        if (newPassword.trim()) {
            payload.currentPassword = currentPassword;
            payload.newPassword = newPassword.trim();
        }

        updateMutation.mutate(payload);
    };

    if (isLoading) {
        return (
            <div className="p-8 text-center text-slate-500 bg-white border rounded-xl">
                Loading account settings...
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <form
                onSubmit={handleSubmit}
                className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6"
            >
                <div>
                    <h3 className="text-lg font-bold text-[#3e3e3e]">
                        Owner Account & Business Profile
                    </h3>
                    <p className="text-xs text-slate-500">
                        Manage your contact details, hospitality business name,
                        and account security
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <label className="font-semibold text-slate-700">
                        First Name
                        <input
                            type="text"
                            required
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            className="mt-1 border border-slate-300 rounded-lg px-3 py-2 w-full font-normal"
                        />
                    </label>
                    <label className="font-semibold text-slate-700">
                        Last Name
                        <input
                            type="text"
                            required
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            className="mt-1 border border-slate-300 rounded-lg px-3 py-2 w-full font-normal"
                        />
                    </label>
                    <label className="font-semibold text-slate-700">
                        Registered Email (Read-only)
                        <input
                            type="email"
                            readOnly
                            disabled
                            value={user?.email || ""}
                            className="mt-1 border border-slate-200 bg-slate-100 rounded-lg px-3 py-2 w-full font-normal text-slate-500"
                        />
                    </label>
                    <label className="font-semibold text-slate-700">
                        Business / Phone Contact
                        <input
                            type="text"
                            placeholder="+1 (555) 000-0000"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="mt-1 border border-slate-300 rounded-lg px-3 py-2 w-full font-normal"
                        />
                    </label>
                    <label className="font-semibold text-slate-700 sm:col-span-2">
                        Hospitality Company / Management Group Name
                        <input
                            type="text"
                            placeholder="e.g., Horizon Hospitality Group LLC"
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            className="mt-1 border border-slate-300 rounded-lg px-3 py-2 w-full font-normal"
                        />
                    </label>
                </div>

                <div className="border-t border-slate-200 pt-5 space-y-4">
                    <h4 className="font-bold text-sm text-[#3e3e3e]">
                        Change Password (Optional)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <label className="font-semibold text-slate-700">
                            Current Password
                            <input
                                type="password"
                                placeholder="Required only if changing password"
                                value={currentPassword}
                                onChange={(e) =>
                                    setCurrentPassword(e.target.value)
                                }
                                className="mt-1 border border-slate-300 rounded-lg px-3 py-2 w-full font-normal"
                            />
                        </label>
                        <label className="font-semibold text-slate-700">
                            New Password (min. 6 characters)
                            <input
                                type="password"
                                minLength={6}
                                placeholder="Leave blank to keep current password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className="mt-1 border border-slate-300 rounded-lg px-3 py-2 w-full font-normal"
                            />
                        </label>
                    </div>
                </div>

                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={updateMutation.isLoading}
                        className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm px-5 py-2.5 rounded-lg disabled:bg-gray-400"
                    >
                        {updateMutation.isLoading
                            ? "Saving Changes..."
                            : "Save Account Settings"}
                    </button>
                </div>
            </form>

            {/* Stripe Connect Payout Configuration Information */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-3">
                <div className="flex justify-between items-center flex-wrap gap-2">
                    <h3 className="text-lg font-bold text-[#3e3e3e]">
                        Stripe Connect Payout Configuration
                    </h3>
                    <span className="px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-bold uppercase">
                        Status:{" "}
                        {(user?.payoutStatus || "not_connected").replace(
                            "_",
                            " "
                        )}
                    </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600">
                    Currently, all guest payments are collected by the platform
                    Stripe account using standard Stripe PaymentIntents. Net
                    owner earnings (after refunds and the 10% platform fee) are
                    tracked in your ledger balance.
                </p>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-700 space-y-1">
                    <p className="font-bold">
                        Requirements for Automated Bank Payouts (Stripe Connect
                        Ready):
                    </p>
                    <ul className="list-disc list-inside space-y-1">
                        <li>
                            Enable Stripe Connect (Express or Custom accounts)
                            in the platform Stripe Dashboard.
                        </li>
                        <li>
                            Complete KYC onboarding via{" "}
                            <code>stripe.accounts.create</code> and{" "}
                            <code>stripe.accountLinks.create</code> to link your{" "}
                            <code>stripeConnectAccountId</code>.
                        </li>
                        <li>
                            Configure destination charges (
                            <code>transfer_data.destination</code>) or post-stay{" "}
                            <code>stripe.transfers.create</code> upon booking
                            completion.
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default AccountSettingsTab;

