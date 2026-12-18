type Props = {
    selectedPrice?: number;
    onChange: (value?: number) => void;
};

const PriceFilter = ({ selectedPrice, onChange }: Props) => {
    return (
        <div>
            <h4 className="text-md font-semibold mb-2">Max Price</h4>
            <select
                aria-label="Select Max Price"
                className="p-2 border rounded-md w-full"
                value={selectedPrice ?? ""}
                onChange={(event) =>
                    onChange(
                        event.target.value
                            ? parseInt(event.target.value, 10)
                            : undefined
                    )
                }
            >
                <option value="">Select Max Price</option>
                {[50, 100, 200, 300, 500, 1000, 2000].map((price) => (
                    <option key={price} value={price}>
                        {price}
                    </option>
                ))}
            </select>
        </div>
    );
};

export default PriceFilter;
