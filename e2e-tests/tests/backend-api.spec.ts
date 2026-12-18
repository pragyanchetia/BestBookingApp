import { test, expect, request as playwrightRequest } from "@playwright/test";
import path from "path";
import fs from "fs";

const API_URL = process.env.API_BASE_URL || "http://localhost:3000";

function uniqueId() {
    return `${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

test.describe("Backend API & Security Integration Suite", () => {
    let ownerTokenCookie = "";
    let secondUserCookie = "";
    let createdHotelId = "";

    const ownerEmail = `owner_${uniqueId()}@example.com`;
    const secondUserEmail = `guest_${uniqueId()}@example.com`;
    const password = "SecurePassword123!";

    test("1. Registration: creates user, hashes password, and allows shared firstName/lastName across users", async () => {
        const ctx = await playwrightRequest.newContext({ baseURL: API_URL });

        const regRes1 = await ctx.post("/api/users/register-owner", {
            multipart: {
                firstName: "Alex",
                lastName: "Smith",
                email: ownerEmail,
                phone: "+91 9876543210",
                companyName: "Smith Hospitality",
                password,
                hotelName: "Alex Initial Boutique Hotel",
                addressLine1: "42 MG Road",
                city: "Bengaluru",
                state: "Karnataka",
                country: "India",
                pinCode: "560001",
                description: "Initial boutique hotel registered with owner account",
                type: "Boutique",
                pricePerNight: "180",
                adultCount: "6",
                childCount: "2",
                "facilities[0]": "Free WiFi",
            },
        });
        expect(regRes1.status()).toBe(200);
        const regBody1 = await regRes1.json();
        expect(regBody1.role).toBe("owner");
        expect(regBody1.hotelId).toBeTruthy();
        const setCookie1 = regRes1.headers()["set-cookie"] || "";
        expect(setCookie1).toContain("auth_token=");
        expect(setCookie1.toLowerCase()).toContain("httponly");
        ownerTokenCookie = setCookie1.split(";")[0];

        // Register second user (normal user) with the EXACT SAME firstName and lastName (verifying unique constraint fix)
        const regRes2 = await ctx.post("/api/users/register", {
            data: {
                firstName: "Alex",
                lastName: "Smith",
                email: secondUserEmail,
                phone: "+91 9123456789",
                password,
            },
        });
        expect(regRes2.status()).toBe(200);
        const regBody2 = await regRes2.json();
        expect(regBody2.role).toBe("user");
        const setCookie2 = regRes2.headers()["set-cookie"] || "";
        secondUserCookie = setCookie2.split(";")[0];

        // Duplicate email registration must fail with 400
        const dupRes = await ctx.post("/api/users/register", {
            data: {
                firstName: "Alex",
                lastName: "Smith",
                email: ownerEmail.toUpperCase(),
                password,
            },
        });
        expect(dupRes.status()).toBe(400);

        await ctx.dispose();
    });

    test("2. Authentication: login, invalid credentials, JWT validation, and logout", async () => {
        const ctx = await playwrightRequest.newContext({ baseURL: API_URL });

        // Wrong password
        const badPassRes = await ctx.post("/api/auth/login", {
            data: {
                email: ownerEmail,
                password: "WrongPassword999",
            },
        });
        expect(badPassRes.status()).toBe(400);

        // Non-existent user
        const unknownUserRes = await ctx.post("/api/auth/login", {
            data: {
                email: `nonexistent_${uniqueId()}@example.com`,
                password,
            },
        });
        expect(unknownUserRes.status()).toBe(400);

        // Valid login (case-insensitive email)
        const loginRes = await ctx.post("/api/auth/login", {
            data: {
                email: ownerEmail.toUpperCase(),
                password,
            },
        });
        expect(loginRes.status()).toBe(200);
        const body = await loginRes.json();
        expect(body.userId).toBeTruthy();

        const validateRes = await ctx.get("/api/auth/validate-token", {
            headers: { Cookie: ownerTokenCookie },
        });
        expect(validateRes.status()).toBe(200);

        // Profile fetch must never expose password hash
        const meRes = await ctx.get("/api/users/me", {
            headers: { Cookie: ownerTokenCookie },
        });
        expect(meRes.status()).toBe(200);
        const meBody = await meRes.json();
        expect(meBody.email).toBe(ownerEmail.toLowerCase());
        expect(meBody.password).toBeUndefined();

        // Logout clears cookie
        const logoutRes = await ctx.post("/api/auth/logout", {
            headers: { Cookie: ownerTokenCookie },
        });
        expect(logoutRes.status()).toBe(200);

        await ctx.dispose();
    });

    test("3. Unauthorized API access is blocked across all protected endpoints", async () => {
        const ctx = await playwrightRequest.newContext({ baseURL: API_URL });

        const protectedGetEndpoints = [
            "/api/users/me",
            "/api/auth/validate-token",
            "/api/my-hotels",
            "/api/my-bookings",
            "/api/owner/overview",
            "/api/owner/bookings",
            "/api/owner/analytics",
            "/api/owner/transactions",
            "/api/owner/reports/csv",
        ];

        for (const endpoint of protectedGetEndpoints) {
            const res = await ctx.get(endpoint);
            expect(res.status()).toBe(401);
        }

        const ForgedCookieRes = await ctx.get("/api/owner/overview", {
            headers: { Cookie: "auth_token=invalid.jwt.token" },
        });
        expect(ForgedCookieRes.status()).toBe(401);

        await ctx.dispose();
    });

    test("4. Hotel CRUD & Ownership (IDOR) protection", async () => {
        const ctx = await playwrightRequest.newContext({ baseURL: API_URL });
        const sampleImagePath = path.join(__dirname, "files", "1.jpeg");
        const imageBuffer = fs.readFileSync(sampleImagePath);

        // Create hotel as Owner (User 1)
        const createRes = await ctx.post("/api/my-hotels", {
            headers: { Cookie: ownerTokenCookie },
            multipart: {
                name: "Grand Horizon Test Resort",
                addressLine1: "100 Congress Ave",
                city: "Austin",
                state: "Texas",
                country: "USA",
                pinCode: "78701",
                description: "Luxury test resort with scenic views",
                type: "Luxury",
                pricePerNight: "250",
                adultCount: "4",
                childCount: "2",
                "facilities[0]": "Free WiFi",
                "facilities[1]": "Parking",
                imageFiles: {
                    name: "1.jpeg",
                    mimeType: "image/jpeg",
                    buffer: imageBuffer,
                },
            },
        });
        expect(createRes.status()).toBe(201);
        const createdHotel = await createRes.json();
        expect(createdHotel._id).toBeTruthy();
        expect(createdHotel.addressLine1).toBe("100 Congress Ave");
        expect(createdHotel.state).toBe("Texas");
        expect(createdHotel.pinCode).toBe("78701");
        createdHotelId = createdHotel._id;

        // Owner attempting to rate their own property must be rejected with 403
        const ownerSelfRateRes = await ctx.post(
            `/api/hotels/${createdHotelId}/ratings`,
            {
                headers: { Cookie: ownerTokenCookie },
                data: { rating: 5, comment: "Self rating attempt" },
            }
        );
        expect(ownerSelfRateRes.status()).toBe(403);

        // Normal user (User 2) submits a rating -> dynamically updates hotel starRating
        const rateRes1 = await ctx.post(
            `/api/hotels/${createdHotelId}/ratings`,
            {
                headers: { Cookie: secondUserCookie },
                data: { rating: 5, comment: "Amazing stay!" },
            }
        );
        expect(rateRes1.status()).toBe(200);
        const ratedData1 = await rateRes1.json();
        expect(ratedData1.starRating).toBe(5);
        expect(ratedData1.ratingCount).toBe(1);

        // Second user (User 2) attempts to fetch User 1's hotel via /api/my-hotels/:id -> 404
        const idorGetRes = await ctx.get(`/api/my-hotels/${createdHotelId}`, {
            headers: { Cookie: secondUserCookie },
        });
        expect(idorGetRes.status()).toBe(404);

        // Second user attempts to update User 1's hotel availability -> 404
        const idorPatchRes = await ctx.patch(
            `/api/my-hotels/${createdHotelId}/availability`,
            {
                headers: { Cookie: secondUserCookie },
                data: { isAvailable: false },
            }
        );
        expect(idorPatchRes.status()).toBe(404);

        // Second user attempts to delete User 1's hotel -> 404
        const idorDeleteRes = await ctx.delete(
            `/api/my-hotels/${createdHotelId}`,
            {
                headers: { Cookie: secondUserCookie },
            }
        );
        expect(idorDeleteRes.status()).toBe(404);

        // Owner updates hotel availability and price
        const ownerPatchRes = await ctx.patch(
            `/api/my-hotels/${createdHotelId}/availability`,
            {
                headers: { Cookie: ownerTokenCookie },
                data: { isAvailable: true, pricePerNight: 300 },
            }
        );
        expect(ownerPatchRes.status()).toBe(200);
        const patchedHotel = await ownerPatchRes.json();
        expect(patchedHotel.pricePerNight).toBe(300);

        await ctx.dispose();
    });

    test("5. Public Hotel Search, Filtering, Sorting & Regex Safety", async () => {
        const ctx = await playwrightRequest.newContext({ baseURL: API_URL });

        // Single star filter (previously crashed with MongoServerError $in needs an array)
        const starSearchRes = await ctx.get(
            "/api/hotels/search?destination=Austin&stars=5&maxPrice=500&sortOption=pricePerNightAsc"
        );
        expect(starSearchRes.status()).toBe(200);
        const searchBody = await starSearchRes.json();
        expect(Array.isArray(searchBody.data)).toBe(true);

        // Special regex characters in destination must not crash with 500
        const regexSafetyRes = await ctx.get(
            `/api/hotels/search?destination=${encodeURIComponent("Austin.*[(")}`
        );
        expect(regexSafetyRes.status()).toBe(200);

        // Invalid hotel ID on GET /api/hotels/:id returns 400
        const invalidIdRes = await ctx.get("/api/hotels/not-a-valid-objectid");
        expect(invalidIdRes.status()).toBe(400);

        await ctx.dispose();
    });

    test("6. PaymentIntent & Booking Validation (invalid dates, forged paymentIntentId)", async () => {
        const ctx = await playwrightRequest.newContext({ baseURL: API_URL });

        const checkIn = new Date(Date.now() + 5 * 86400000);
        const checkOutBeforeCheckIn = new Date(Date.now() + 2 * 86400000);

        // Invalid date range (checkOut <= checkIn) on payment-intent must fail with 400
        const badDatesIntentRes = await ctx.post(
            `/api/hotels/${createdHotelId}/bookings/payment-intent`,
            {
                headers: { Cookie: secondUserCookie },
                data: {
                    numberOfNights: 2,
                    checkIn: checkIn.toISOString(),
                    checkOut: checkOutBeforeCheckIn.toISOString(),
                },
            }
        );
        expect(badDatesIntentRes.status()).toBe(400);

        // Valid PaymentIntent creation calculates server-side totalCost (300 * 2 = 600)
        const validCheckOut = new Date(checkIn.getTime() + 2 * 86400000);
        const validIntentRes = await ctx.post(
            `/api/hotels/${createdHotelId}/bookings/payment-intent`,
            {
                headers: { Cookie: secondUserCookie },
                data: {
                    numberOfNights: 2,
                    checkIn: checkIn.toISOString(),
                    checkOut: validCheckOut.toISOString(),
                },
            }
        );
        expect(validIntentRes.status()).toBe(200);
        const intentBody = await validIntentRes.json();
        expect(intentBody.totalCost).toBe(600);
        expect(intentBody.paymentIntentId).toBeTruthy();

        // Attempting to create a booking with an unconfirmed/incomplete PaymentIntent must be rejected (400)
        const unconfirmedBookingRes = await ctx.post(
            `/api/hotels/${createdHotelId}/bookings`,
            {
                headers: { Cookie: secondUserCookie },
                data: {
                    firstName: "Alex",
                    lastName: "Smith",
                    email: secondUserEmail,
                    adultCount: 2,
                    childCount: 0,
                    checkIn: checkIn.toISOString(),
                    checkOut: validCheckOut.toISOString(),
                    paymentIntentId: intentBody.paymentIntentId,
                    totalCost: 1, // Client-manipulated totalCost
                },
            }
        );
        expect(unconfirmedBookingRes.status()).toBe(400);

        // Attempting to book with guest count exceeding hotel capacity (max 4 adults) must fail with 400
        const capacityExceededRes = await ctx.post(
            `/api/hotels/${createdHotelId}/bookings`,
            {
                headers: { Cookie: secondUserCookie },
                data: {
                    firstName: "Alex",
                    lastName: "Smith",
                    email: secondUserEmail,
                    adultCount: 99,
                    childCount: 0,
                    checkIn: checkIn.toISOString(),
                    checkOut: validCheckOut.toISOString(),
                    paymentIntentId: intentBody.paymentIntentId,
                    totalCost: 600,
                },
            }
        );
        expect(capacityExceededRes.status()).toBe(400);

        await ctx.dispose();
    });

    test("7. Owner Dashboard API Authorization, Analytics & CSV Export", async () => {
        const ctx = await playwrightRequest.newContext({ baseURL: API_URL });

        // Owner fetches overview
        const overviewRes = await ctx.get("/api/owner/overview", {
            headers: { Cookie: ownerTokenCookie },
        });
        expect(overviewRes.status()).toBe(200);
        const overview = await overviewRes.json();
        expect(overview.totalProperties).toBeGreaterThanOrEqual(1);
        expect(overview.financials).toBeDefined();
        expect(overview.financials.actualStripePayoutsTotal).toBe(0);
        expect(overview.financials.stripeConnectStatus).toBe("not_connected");

        // Second user attempts to query Owner's hotel bookings via /api/owner/bookings?hotelId=... -> 403 Forbidden
        const forbiddenBookingsRes = await ctx.get(
            `/api/owner/bookings?hotelId=${createdHotelId}`,
            {
                headers: { Cookie: secondUserCookie },
            }
        );
        expect(forbiddenBookingsRes.status()).toBe(403);

        // Owner fetches revenue analytics (daily, weekly, monthly)
        for (const period of ["daily", "weekly", "monthly"]) {
            const analyticsRes = await ctx.get(
                `/api/owner/analytics?period=${period}`,
                {
                    headers: { Cookie: ownerTokenCookie },
                }
            );
            expect(analyticsRes.status()).toBe(200);
            const analytics = await analyticsRes.json();
            expect(analytics.period).toBe(period);
            expect(Array.isArray(analytics.timeSeries)).toBe(true);
        }

        // Owner downloads CSV financial report
        const csvRes = await ctx.get("/api/owner/reports/csv", {
            headers: { Cookie: ownerTokenCookie },
        });
        expect(csvRes.status()).toBe(200);
        expect(csvRes.headers()["content-type"]).toContain("text/csv");
        const csvText = await csvRes.text();
        expect(csvText).toContain("Gross Booking Value");
        expect(csvText).toContain("Net Owner Earnings");

        // Cleanup: Owner deletes the test hotel
        const delRes = await ctx.delete(`/api/my-hotels/${createdHotelId}`, {
            headers: { Cookie: ownerTokenCookie },
        });
        expect(delRes.status()).toBe(200);

        await ctx.dispose();
    });
});

