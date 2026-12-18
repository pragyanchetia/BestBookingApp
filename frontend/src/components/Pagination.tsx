export type Props = {
    page: number;
    pages: number;
    onPageChange: (page: number) => void;
};

const Pagination = ({ page, pages, onPageChange }: Props) => {
    const pageNumbers: number[] = [];
    for (let i = 1; i <= pages; i++) {
        pageNumbers.push(i);
    }

    if (pageNumbers.length === 0) {
        return null;
    }

    return (
        <nav aria-label="Pagination" className="flex justify-center">
            <ul className="flex border rounded-md border-slate-300">
                {pageNumbers.map((number) => (
                    <li
                        key={number}
                        className={`px-2 py-1 ${page === number ? "bg-gray-200 font-bold" : ""}`}
                    >
                        <button
                            type="button"
                            aria-current={page === number ? "page" : undefined}
                            onClick={() => onPageChange(number)}
                        >
                            {number}
                        </button>
                    </li>
                ))}
            </ul>
        </nav>
    );
};

export default Pagination;
