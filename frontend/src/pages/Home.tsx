import { useQuery } from "react-query";
import * as apiClient from "../api-client";
import LatestDestinationCard from "../components/LastestDestinationCard";

const Home = () => {
    const {
        data: hotels,
        isLoading,
        isError,
    } = useQuery("fetchQuery", () => apiClient.fetchHotels());

    const topRowHotels = hotels?.slice(0, 2) || [];
    const bottomRowHotels = hotels?.slice(2) || [];

    return (
        <div className="space-y-3">
            <h2 className="text-3xl font-bold">Latest Destinations</h2>
            <p>Most recent destinations added by our hosts</p>
            {isLoading && (
                <div className="p-8 text-center text-slate-600">
                    Loading latest destinations...
                </div>
            )}
            {isError && (
                <div className="p-8 text-center text-red-600">
                    Unable to load destinations right now.
                </div>
            )}
            <div className="grid gap-4">
                <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
                    {topRowHotels.map((hotel) => (
                        <LatestDestinationCard
                            key={hotel._id}
                            hotel={hotel}
                        />
                    ))}
                </div>
                <div className="grid md:grid-cols-3 gap-4">
                    {bottomRowHotels.map((hotel) => (
                        <LatestDestinationCard
                            key={hotel._id}
                            hotel={hotel}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Home;
