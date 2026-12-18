import { useMutation, useQueryClient } from "react-query";
import { Link, useNavigate } from "react-router-dom";
import ManageHotelForm from "../forms/ManageHotelForm/ManageHotelForm";
import { useAppContext } from "../contexts/AppContext";
import * as apiClient from "../api-client";

const AddHotel = () => {
    const { showToast } = useAppContext();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const { mutate, isLoading } = useMutation(apiClient.addMyHotel, {
        onSuccess: async () => {
            showToast({ message: "Hotel Saved!", type: "SUCCESS" });
            await queryClient.invalidateQueries("fetchOwnerOverview");
            await queryClient.invalidateQueries("fetchMyHotels");
            navigate("/owner-dashboard");
        },
        onError: () => {
            showToast({ message: "Error Saving Hotel!", type: "ERROR" });
        },
    });

    const handleSave = (hotelFormData: FormData) => {
        mutate(hotelFormData);
    };

    return (
        <div className="space-y-4">
            <Link
                to="/owner-dashboard"
                className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline"
            >
                ← Back to Owner Dashboard
            </Link>
            <ManageHotelForm onSave={handleSave} isLoading={isLoading} />
        </div>
    );
};

export default AddHotel;
