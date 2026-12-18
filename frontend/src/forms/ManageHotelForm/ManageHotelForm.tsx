import { FormProvider, useForm } from "react-hook-form";
import DetailsSection from "./DetailsSection";
import TypeSection from "./TypeSection";
import Facilities from "./Facilities";
import Guests from "./Guests";
import ImagesSection from "./ImagesSection";
import { HotelType } from "../../../../backend/src/shared/types";
import { useEffect } from "react";

export type HotelFormData = {
    name: string;
    addressLine1: string;
    city: string;
    state: string;
    country: string;
    pinCode: string;
    description: string;
    type: string;
    pricePerNight: number;
    facilities: string[];
    imageFiles: FileList;
    imageUrls: string[];
    adultCount: number;
    childCount: number;
    totalRooms?: number;
    isAvailable?: boolean;
};

type Props = {
    hotel?: HotelType;
    onSave: (hotelFormData: FormData) => void;
    isLoading: boolean;
};

const ManageHotelForm = ({ onSave, isLoading, hotel }: Props) => {
    const formMethods = useForm<HotelFormData>({
        defaultValues: {
            totalRooms: 1,
            isAvailable: true,
        },
    });
    const { handleSubmit, reset } = formMethods;

    useEffect(() => {
        if (hotel) {
            reset({
                ...hotel,
                addressLine1: hotel.addressLine1 || "",
                state: hotel.state || "",
                pinCode: hotel.pinCode || "",
                totalRooms: hotel.totalRooms ?? 1,
                isAvailable: hotel.isAvailable !== false,
            });
        }
    }, [hotel, reset]);

    const onSubmit = handleSubmit((formDataJson: HotelFormData) => {
        const formData = new FormData();
        if (hotel) {
            formData.append("hotelId", hotel._id);
        }
        formData.append("name", formDataJson.name);
        formData.append("addressLine1", formDataJson.addressLine1);
        formData.append("city", formDataJson.city);
        formData.append("state", formDataJson.state);
        formData.append("country", formDataJson.country);
        formData.append("pinCode", formDataJson.pinCode);
        formData.append("description", formDataJson.description);
        formData.append("type", formDataJson.type);
        formData.append("pricePerNight", formDataJson.pricePerNight.toString());
        formData.append("adultCount", formDataJson.adultCount.toString());
        formData.append("childCount", formDataJson.childCount.toString());

        if (formDataJson.totalRooms !== undefined) {
            formData.append("totalRooms", String(formDataJson.totalRooms));
        }
        if (formDataJson.isAvailable !== undefined) {
            formData.append("isAvailable", String(formDataJson.isAvailable));
        }

        (formDataJson.facilities || []).forEach((facility, index) => {
            formData.append(`facilities[${index}]`, facility);
        });

        if (formDataJson.imageUrls) {
            formDataJson.imageUrls.forEach((url, index) => {
                formData.append(`imageUrls[${index}]`, url);
            });
        }
        if (formDataJson.imageFiles) {
            Array.from(formDataJson.imageFiles).forEach((imageFile) => {
                formData.append("imageFiles", imageFile);
            });
        }

        onSave(formData);
    });

    return (
        <FormProvider {...formMethods}>
            <form className="flex flex-col gap-10" onSubmit={onSubmit}>
                <DetailsSection isEditing={Boolean(hotel)} />
                <TypeSection />
                <Facilities />
                <Guests />
                <ImagesSection />

                <span className="flex justify-end">
                    <button
                        disabled={isLoading}
                        type="submit"
                        className="bg-blue-400 text-white py-2 px-3 rounded-lg font-bold hover:bg-blue-300 text-xl disabled:bg-gray-500"
                    >
                        {isLoading ? "Saving..." : "Save"}
                    </button>
                </span>
            </form>
        </FormProvider>
    );
};

export default ManageHotelForm;
