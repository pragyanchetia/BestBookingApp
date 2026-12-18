import { useFormContext } from "react-hook-form";
import { HotelFormData } from "./ManageHotelForm";

const ImagesSection = () => {
    const {
        register,
        formState: { errors },
        watch,
        setValue,
    } = useFormContext<HotelFormData>();

    const existingImageUrls = watch("imageUrls");

    const handleDelete = (
        event: React.MouseEvent<HTMLButtonElement, MouseEvent>,
        imageUrl: string
    ) => {
        event.preventDefault();
        setValue(
            "imageUrls",
            existingImageUrls.filter((url) => url !== imageUrl)
        );
    };

    return (
        <div>
            <h2 className="text-2xl font-bold mb-3">Images</h2>
            <div className="border rounded p-4 flex flex-col gap-4">
                {existingImageUrls && existingImageUrls.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 min-h-[25vh]">
                        {existingImageUrls.map((url) => (
                            <div key={url} className="relative group">
                                <img
                                    src={url}
                                    alt="Hotel preview"
                                    className="min-h-full w-full object-cover rounded"
                                />
                                <button
                                    type="button"
                                    onClick={(event) =>
                                        handleDelete(event, url)
                                    }
                                    className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 duration-300 text-white rounded"
                                >
                                    Delete
                                </button>
                            </div>
                        ))}
                    </div>
                )}
                <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="w-full text-gray-700 font-normal"
                    {...register("imageFiles", {
                        validate: (imageFiles) => {
                            const filesCount = imageFiles ? imageFiles.length : 0;
                            const totalLength =
                                filesCount + (existingImageUrls?.length || 0);
                            if (totalLength === 0) {
                                return "At least one image should be added";
                            }

                            if (totalLength > 6) {
                                return "Total number of images cannot be more than 6";
                            }

                            return true;
                        },
                    })}
                />
            </div>
            {errors.imageFiles && (
                <span className="text-red-500 text-sm font-bold">
                    {errors.imageFiles.message}
                </span>
            )}
        </div>
    );
};

export default ImagesSection;
