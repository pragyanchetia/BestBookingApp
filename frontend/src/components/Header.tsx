import { Link, useLocation } from "react-router-dom";
import { useAppContext } from "../contexts/AppContext";
import SignOutButton from "./SignOutButton";
import { useState } from "react";
import { FaBars } from "react-icons/fa";

const Header = () => {
    const { isLoggedIn, userRole } = useAppContext();
    const location = useLocation();
    const [isOpen, setOpen] = useState(false);

    const isOnSignInPage = location.pathname === "/sign-in";

    const toggleDropdown = () => {
        setOpen((prev) => !prev);
    };

    return (
        <header className="bg-[#66fcf2] text-[#3e3e3e] py-5 shadow-sm">
            <div className="container mx-auto flex justify-between items-center">
                <span className="text-2xl sm:text-3xl font-bold tracking-tight">
                    <Link to={"/"}>
                        Best<span className="text-[#ff2d2d]">Booking</span>
                    </Link>
                </span>

                {/* desktop nav */}
                <nav
                    aria-label="Main Navigation"
                    className="sm:flex hidden ml-8 text-[15px] space-x-4 items-center"
                >
                    {isLoggedIn ? (
                        <>
                            {userRole === "owner" ? (
                                <Link
                                    className="flex px-3.5 py-1.5 justify-center font-bold bg-[#3e3e3e] text-[#66fcf2] rounded-lg hover:opacity-90 duration-300"
                                    to={"/owner-dashboard"}
                                >
                                    Owner Dashboard
                                </Link>
                            ) : (
                                <Link
                                    className="flex px-3 py-1.5 justify-center font-bold hover:scale-95 duration-300"
                                    to={"/my-bookings"}
                                >
                                    My Bookings
                                </Link>
                            )}
                            <SignOutButton />
                        </>
                    ) : !isOnSignInPage ? (
                        <div className="flex items-center gap-3">
                            <Link
                                to={"/register"}
                                className="flex items-center text-[#3e3e3e] px-3 py-2 font-bold hover:underline"
                            >
                                Register
                            </Link>
                            <Link
                                to={"/sign-in"}
                                className="flex items-center text-[#3e3e3e] px-4 py-2 font-bold bg-[#bbeeff] hover:scale-95 rounded-xl duration-300"
                            >
                                Sign In
                            </Link>
                        </div>
                    ) : null}
                </nav>

                {/* mobile nav */}
                <div className="sm:hidden flex space-x-2 items-center">
                    <button
                        type="button"
                        aria-label="Toggle navigation menu"
                        aria-expanded={isOpen}
                        onClick={toggleDropdown}
                        className="p-1 focus:outline-none"
                    >
                        <FaBars className="text-[#3e3e3e] w-7 h-6" />
                    </button>
                    <div
                        className={`absolute px-4 py-5 space-y-4 bg-white border border-slate-200 rounded-xl top-16 right-6 z-50 shadow-xl min-w-[180px] ${
                            !isOpen ? "hidden" : ""
                        }`}
                    >
                        {isLoggedIn ? (
                            <>
                                {userRole === "owner" ? (
                                    <Link
                                        className="flex items-center px-3 py-1.5 font-bold bg-[#3e3e3e] text-[#66fcf2] rounded-lg"
                                        onClick={toggleDropdown}
                                        to={"/owner-dashboard"}
                                    >
                                        Owner Dashboard
                                    </Link>
                                ) : (
                                    <Link
                                        className="flex items-center px-3 font-bold text-[#3e3e3e] hover:text-blue-600"
                                        onClick={toggleDropdown}
                                        to={"/my-bookings"}
                                    >
                                        My Bookings
                                    </Link>
                                )}
                                <div className="px-3">
                                    <SignOutButton />
                                </div>
                            </>
                        ) : !isOnSignInPage ? (
                            <div className="flex flex-col gap-2">
                                <Link
                                    to={"/register"}
                                    onClick={toggleDropdown}
                                    className="flex items-center justify-center text-[#3e3e3e] p-2 font-bold border border-slate-200 rounded-xl"
                                >
                                    Register
                                </Link>
                                <Link
                                    to={"/sign-in"}
                                    onClick={toggleDropdown}
                                    className="flex items-center justify-center text-[#3e3e3e] p-2 font-bold bg-[#bbeeff] rounded-xl"
                                >
                                    Sign In
                                </Link>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;
