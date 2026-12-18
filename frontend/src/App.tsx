import {
    BrowserRouter as Router,
    Routes,
    Route,
    Navigate,
    useLocation,
} from "react-router-dom";
import Layout from "./layouts/Layout";
import Register from "./pages/Register";
import SignIn from "./pages/SignIn";
import AddHotel from "./pages/AddHotel";
import { useAppContext } from "./contexts/AppContext";
import EditHotel from "./pages/EditHotel";
import Search from "./pages/Search";
import Detail from "./pages/Detail";
import Booking from "./pages/Booking";
import MyBookings from "./pages/MyBookings";
import Home from "./pages/Home";
import OwnerDashboard from "./pages/OwnerDashboard";

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
    const { isLoggedIn, isAuthLoading } = useAppContext();
    const location = useLocation();

    if (isAuthLoading) {
        return (
            <Layout>
                <div className="p-8 text-center text-slate-600">
                    Verifying session...
                </div>
            </Layout>
        );
    }

    if (!isLoggedIn) {
        return <Navigate to="/sign-in" state={{ from: location }} replace />;
    }

    return <>{children}</>;
};

const GuestOnlyRoute = ({ children }: { children: React.ReactNode }) => {
    const { isLoggedIn, isAuthLoading, userRole } = useAppContext();
    const location = useLocation();

    if (isAuthLoading) {
        return (
            <Layout>
                <div className="p-8 text-center text-slate-600">
                    Verifying session...
                </div>
            </Layout>
        );
    }

    if (!isLoggedIn) {
        return <Navigate to="/sign-in" state={{ from: location }} replace />;
    }

    if (userRole === "owner") {
        return <Navigate to="/owner-dashboard" replace />;
    }

    return <>{children}</>;
};

const App = () => {
    return (
        <Router>
            <Routes>
                <Route
                    path="/"
                    element={
                        <Layout>
                            <Home />
                        </Layout>
                    }
                />

                <Route
                    path="/register"
                    element={
                        <Layout>
                            <Register />
                        </Layout>
                    }
                />

                <Route
                    path="/sign-in"
                    element={
                        <Layout>
                            <SignIn />
                        </Layout>
                    }
                />

                <Route
                    path="/search"
                    element={
                        <Layout>
                            <Search />
                        </Layout>
                    }
                />

                <Route
                    path="/detail/:hotelId"
                    element={
                        <Layout>
                            <Detail />
                        </Layout>
                    }
                />

                <Route
                    path="/my-bookings"
                    element={
                        <GuestOnlyRoute>
                            <Layout>
                                <MyBookings />
                            </Layout>
                        </GuestOnlyRoute>
                    }
                />

                <Route
                    path="/hotel/:hotelId/booking"
                    element={
                        <ProtectedRoute>
                            <Layout>
                                <Booking />
                            </Layout>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/add-hotel"
                    element={
                        <ProtectedRoute>
                            <Layout>
                                <AddHotel />
                            </Layout>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/my-hotels"
                    element={<Navigate to="/owner-dashboard" replace />}
                />

                <Route
                    path="/edit-hotel/:hotelId"
                    element={
                        <ProtectedRoute>
                            <Layout>
                                <EditHotel />
                            </Layout>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/owner-dashboard"
                    element={
                        <ProtectedRoute>
                            <Layout>
                                <OwnerDashboard />
                            </Layout>
                        </ProtectedRoute>
                    }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </Router>
    );
};

export default App;
