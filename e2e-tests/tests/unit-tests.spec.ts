import { test, expect } from "@playwright/test";

// ============================================================================
// Pure Unit Test Suite — Core Business Logic, Capacity, Ratings, Security & Math
// ============================================================================

type MockBooking = {
    adultCount: number;
    childCount: number;
    checkIn: Date;
    checkOut: Date;
    status?:
        | "confirmed"
        | "checked_in"
        | "completed"
        | "cancelled"
        | "refunded";
};

type MockHotel = {
    adultCount: number;
    childCount: number;
    bookings: MockBooking[];
};

function computeRemainingCapacity(
    hotel: MockHotel,
    checkIn?: Date,
    checkOut?: Date
): { availableAdults: number; availableChildren: number } {
    const maxAdults = Math.max(1, Number(hotel.adultCount || 1));
    const maxChildren = Math.max(0, Number(hotel.childCount || 0));

    const now = new Date();
    const start =
        checkIn && !isNaN(checkIn.getTime())
            ? checkIn
            : new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end =
        checkOut && !isNaN(checkOut.getTime()) && checkOut > start
            ? checkOut
            : new Date(start.getTime() + 24 * 60 * 60 * 1000);

    let bookedAdults = 0;
    let bookedChildren = 0;

    for (const b of hotel.bookings || []) {
        if (b.status === "cancelled" || b.status === "refunded") {
            continue;
        }
        const bStart = new Date(b.checkIn);
        const bEnd = new Date(b.checkOut);
        if (bStart < end && bEnd > start) {
            bookedAdults += Number(b.adultCount || 0);
            bookedChildren += Number(b.childCount || 0);
        }
    }

    return {
        availableAdults: Math.max(0, maxAdults - bookedAdults),
        availableChildren: Math.max(0, maxChildren - bookedChildren),
    };
}

type MockRating = {
    userId: string;
    firstName: string;
    lastName: string;
    rating: number;
    comment?: string;
};

function upsertHotelRating(
    existingRatings: MockRating[],
    newEntry: MockRating
): { ratings: MockRating[]; starRating: number; ratingCount: number } {
    const list = [...existingRatings];
    const numericRating = Math.min(
        5,
        Math.max(1, Math.round(Number(newEntry.rating)))
    );
    const idx = list.findIndex((r) => r.userId === newEntry.userId);
    if (idx >= 0) {
        list[idx] = { ...newEntry, rating: numericRating };
    } else {
        list.push({ ...newEntry, rating: numericRating });
    }
    const ratingCount = list.length;
    const sum = list.reduce((acc, r) => acc + r.rating, 0);
    const starRating =
        ratingCount > 0 ? Number((sum / ratingCount).toFixed(1)) : 0;

    return { ratings: list, starRating, ratingCount };
}

function sanitizeNoSqlPayload(input: unknown): unknown {
    if (Array.isArray(input)) {
        return input.map(sanitizeNoSqlPayload);
    }
    if (input !== null && typeof input === "object") {
        const cleaned: Record<string, unknown> = {};
        for (const [key, val] of Object.entries(
            input as Record<string, unknown>
        )) {
            if (key.startsWith("$") || key.includes(".")) {
                continue;
            }
            cleaned[key] = sanitizeNoSqlPayload(val);
        }
        return cleaned;
    }
    return input;
}

function toIsoCountryCode(rawCountry: string): string {
    const trimmed = (rawCountry || "").trim();
    if (!trimmed) return "IN";
    if (trimmed.length === 2) return trimmed.toUpperCase();
    const lower = trimmed.toLowerCase();
    const map: Record<string, string> = {
        india: "IN",
        usa: "US",
        "united states": "US",
        "united states of america": "US",
        uk: "GB",
        "united kingdom": "GB",
        england: "GB",
        canada: "CA",
        australia: "AU",
        germany: "DE",
        france: "FR",
        singapore: "SG",
        uae: "AE",
        "united arab emirates": "AE",
        japan: "JP",
    };
    return map[lower] || "IN";
}

test.describe("Unit Tests — Core Business Logic & Algorithms", () => {
    test("1. Guest Capacity Limit: decreases availableAdults & availableChildren for overlapping active bookings", () => {
        const hotel: MockHotel = {
            adultCount: 10,
            childCount: 6,
            bookings: [
                {
                    adultCount: 4,
                    childCount: 2,
                    checkIn: new Date("2026-12-10T00:00:00.000Z"),
                    checkOut: new Date("2026-12-15T00:00:00.000Z"),
                    status: "confirmed",
                },
                {
                    adultCount: 3,
                    childCount: 1,
                    checkIn: new Date("2026-12-12T00:00:00.000Z"),
                    checkOut: new Date("2026-12-14T00:00:00.000Z"),
                    status: "checked_in",
                },
                {
                    // Cancelled booking on same dates must NOT reduce capacity
                    adultCount: 5,
                    childCount: 3,
                    checkIn: new Date("2026-12-11T00:00:00.000Z"),
                    checkOut: new Date("2026-12-13T00:00:00.000Z"),
                    status: "cancelled",
                },
            ],
        };

        // Overlapping window: Dec 11 - Dec 13 (both active bookings overlap: 4+3=7 adults, 2+1=3 children)
        const overlapCap = computeRemainingCapacity(
            hotel,
            new Date("2026-12-11T00:00:00.000Z"),
            new Date("2026-12-13T00:00:00.000Z")
        );
        expect(overlapCap.availableAdults).toBe(3); // 10 - 7
        expect(overlapCap.availableChildren).toBe(3); // 6 - 3

        // Non-overlapping window: Dec 20 - Dec 22 (full capacity available)
        const futureCap = computeRemainingCapacity(
            hotel,
            new Date("2026-12-20T00:00:00.000Z"),
            new Date("2026-12-22T00:00:00.000Z")
        );
        expect(futureCap.availableAdults).toBe(10);
        expect(futureCap.availableChildren).toBe(6);
    });

    test("2. Dynamic User Rating Algorithm: computes weighted average & updates existing user review without duplication", () => {
        let state = upsertHotelRating([], {
            userId: "user_1",
            firstName: "Aarav",
            lastName: "Sharma",
            rating: 5,
            comment: "Great stay",
        });
        expect(state.starRating).toBe(5);
        expect(state.ratingCount).toBe(1);

        // Second user rates 3 stars -> average = (5 + 3) / 2 = 4.0
        state = upsertHotelRating(state.ratings, {
            userId: "user_2",
            firstName: "Priya",
            lastName: "Patel",
            rating: 3,
            comment: "Good location",
        });
        expect(state.starRating).toBe(4);
        expect(state.ratingCount).toBe(2);

        // Third user rates 5 stars -> average = (5 + 3 + 5) / 3 = 4.3
        state = upsertHotelRating(state.ratings, {
            userId: "user_3",
            firstName: "Rohan",
            lastName: "Verma",
            rating: 5,
        });
        expect(state.starRating).toBe(4.3);
        expect(state.ratingCount).toBe(3);

        // Second user updates their rating from 3 to 5 -> average = (5 + 5 + 5) / 3 = 5.0, count stays 3
        state = upsertHotelRating(state.ratings, {
            userId: "user_2",
            firstName: "Priya",
            lastName: "Patel",
            rating: 5,
            comment: "Updated after management resolved issue!",
        });
        expect(state.starRating).toBe(5);
        expect(state.ratingCount).toBe(3);
    });

    test("3. NoSQL Injection Sanitizer: strips $-prefixed operators and dotted keys recursively", () => {
        const maliciousPayload = {
            email: { $gt: "" },
            password: "secret",
            "profile.role": "owner",
            nested: {
                $where: "this.isAdmin === true",
                safeField: "allowed",
            },
        };

        const sanitized = sanitizeNoSqlPayload(maliciousPayload) as Record<
            string,
            unknown
        >;
        expect(sanitized.email).toEqual({});
        expect(sanitized.password).toBe("secret");
        expect(sanitized["profile.role"]).toBeUndefined();
        expect(sanitized.nested).toEqual({ safeField: "allowed" });
    });

    test("4. Stripe India Compliance Helper: converts country names and codes to 2-letter ISO codes", () => {
        expect(toIsoCountryCode("India")).toBe("IN");
        expect(toIsoCountryCode("india")).toBe("IN");
        expect(toIsoCountryCode("IN")).toBe("IN");
        expect(toIsoCountryCode("United States")).toBe("US");
        expect(toIsoCountryCode("USA")).toBe("US");
        expect(toIsoCountryCode("United Kingdom")).toBe("GB");
        expect(toIsoCountryCode("")).toBe("IN");
    });

    test("5. Financial & Platform Commission Math: 10% platform fee and 90% net owner earnings", () => {
        const pricePerNight = 150;
        const nights = 4;
        const totalCost = Number((pricePerNight * nights).toFixed(2));
        const platformFee = Number((totalCost * 0.1).toFixed(2));
        const ownerEarnings = Number((totalCost - platformFee).toFixed(2));

        expect(totalCost).toBe(600);
        expect(platformFee).toBe(60);
        expect(ownerEarnings).toBe(540);
    });
});

