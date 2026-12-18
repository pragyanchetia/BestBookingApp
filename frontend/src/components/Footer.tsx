const Footer = () => {
    return (
        <footer className="bg-slate-900 font-semibold text-slate-300 tracking-tight py-8 border-t border-slate-800">
            <div className="container mx-auto px-4 sm:px-6 flex flex-col sm:flex-row justify-between items-center gap-4">
                <span className="text-lg sm:text-2xl font-bold text-white">
                    BestBooking<span className="text-[#66fcf2]">.com</span>
                </span>
                <span className="flex flex-wrap gap-6 text-xs sm:text-sm text-slate-400">
                    <p className="cursor-pointer hover:text-white transition">
                        Privacy Policy
                    </p>
                    <p className="cursor-pointer hover:text-white transition">
                        Terms of Service
                    </p>
                </span>
            </div>
        </footer>
    );
};

export default Footer;
