import { useMutation, useQuery, useQueryClient } from "react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import * as apiClient from "../api-client";
import ManageHotelForm from "../forms/ManageHotelForm/ManageHotelForm";
import { useAppContext } from "../contexts/AppContext";

const EditHotel = () => {
    const { hotelId } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const { data: hotel } = useQuery(
        ["fetchMyHotelById", hotelId],
        () => apiClient.fetchMyHotelById(hotelId || ""),
        {
            enabled: !!hotelId,
        }
    );

    const { showToast } = useAppContext();

    const { mutate, isLoading } = useMutation(apiClient.updateMyHotelById, {
        onSuccess: async () => {
            showToast({ message: "Hotel Saved!", type: "SUCCESS" });
            await queryClient.invalidateQueries("fetchOwnerOverview");
            await queryClient.invalidateQueries("fetchMyHotels");
            await queryClient.invalidateQueries(["fetchMyHotelById", hotelId]);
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
            <ManageHotelForm
                hotel={hotel}
                onSave={handleSave}
                isLoading={isLoading}
            />
        </div>
    );
};

export default EditHotel;
