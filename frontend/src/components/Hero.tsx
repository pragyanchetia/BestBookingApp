const Hero = () => {
    return (
        <section className="bg-slate-100 border-b border-slate-200 py-6">
            <div className="container mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                    <h1 className="text-2xl sm:text-3xl text-[#3e3e3e] font-bold tracking-tight">
                        Find your next stay
                    </h1>
                    <p className="text-sm sm:text-base text-slate-600">
                        Search verified hotels, compare transparent nightly
                        rates, and book with confidence.
                    </p>
                </div>
            </div>
        </section>
    );
};

export default Hero;
