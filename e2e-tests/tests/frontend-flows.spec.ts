import { test, expect } from "@playwright/test";

const UI_URL = process.env.UI_URL || "http://localhost:5173/";

function randomEmail() {
    return `frontend_test_${Date.now()}_${Math.floor(Math.random() * 9999)}@example.com`;
}

test.describe("Frontend UI, Validation, Protected Routes & Dashboard Flows", () => {
    test("1. Protected routes redirect unauthenticated users to Sign In", async ({
        page,
    }) => {
        const protectedPaths = ["my-bookings", "add-hotel", "owner-dashboard"];

        for (const route of protectedPaths) {
            await page.goto(`${UI_URL}${route}`);
            await expect(
                page.getByRole("heading", { name: "Sign In" })
            ).toBeVisible();
        }
    });

    test("2. Registration & Sign-In form client-side validation", async ({
        page,
    }) => {
        await page.goto(`${UI_URL}register`);

        await page.getByRole("button", { name: "Create Account" }).click();
        await expect(
            page.getByText("*This field is required").first()
        ).toBeVisible();

        // Password mismatch check
        await page.locator('[name="firstName"]').fill("Jane");
        await page.locator('[name="lastName"]').fill("Doe");
        await page.locator('[name="email"]').fill(randomEmail());
        await page.locator('[name="phone"]').fill("+91 98765 43210");
        await page.locator('[name="password"]').fill("password123");
        await page.locator('[name="confirmPassword"]').fill("different123");
        await page.getByRole("button", { name: "Create Account" }).click();

        await expect(
            page.getByText("*Your passwords do not match")
        ).toBeVisible();
    });

    test("3. SearchBar Clear button resets inputs without navigating, and Search filters/sorting update query", async ({
        page,
    }) => {
        await page.goto(UI_URL);

        const destInput = page.getByPlaceholder("Where are you going?");
        await destInput.fill("Paris");
        await expect(destInput).toHaveValue("Paris");

        // Clicking Clear must reset destination and stay on home page
        await page.getByRole("button", { name: "Clear" }).click();
        await expect(destInput).toHaveValue("");
        await expect(page).toHaveURL(UI_URL);

        // Search and test filter controls
        await destInput.fill("Tokyo");
        await page.getByRole("button", { name: "Search" }).click();
        await expect(page).toHaveURL(/\/search/);
        await expect(page.getByText(/Hotels found/)).toBeVisible();

        // Select Star Rating, Facility, Hotel Type, Max Price, and Sort Option
        await page.getByLabel("5 Stars").check();
        await page.getByLabel("Free WiFi").check();
        await page.getByLabel("Luxury").check();
        await page.getByLabel("Select Max Price").selectOption("500");
        await page.getByLabel("Sort By").selectOption("pricePerNightAsc");

        // Reset All filters button appears and clears filters
        await expect(
            page.getByRole("button", { name: "Reset All" })
        ).toBeVisible();
        await page.getByRole("button", { name: "Reset All" }).click();
        await expect(page.getByLabel("5 Stars")).not.toBeChecked();
    });

    test("4. Hotel Owner registration with first hotel & Owner Dashboard navigation", async ({
        page,
    }) => {
        const email = randomEmail();
        await page.goto(`${UI_URL}register`);

        // Switch to Hotel Owner Registration
        await page.getByTestId("register-role-owner").click();

        await page.locator('[name="firstName"]').fill("Elena");
        await page.locator('[name="lastName"]').fill("Rostova");
        await page.locator('[name="email"]').fill(email);
        await page.locator('[name="phone"]').fill("+1 555 234 5678");
        await page.locator('[name="password"]').fill("ValidPass123!");
        await page.locator('[name="confirmPassword"]').fill("ValidPass123!");

        // Fill first hotel details required for owner registration
        await page
            .locator('[name="hotelName"]')
            .fill("Rostova Grand Boutique");
        await page
            .locator('[name="addressLine1"]')
            .fill("240 Park Avenue");
        await page.locator('[name="city"]').fill("New York");
        await page.locator('[name="state"]').fill("NY");
        await page.locator('[name="country"]').fill("USA");
        await page.locator('[name="pinCode"]').fill("10017");
        await page.locator('[name="pricePerNight"]').fill("220");
        await page.locator('[name="adultCount"]').fill("6");
        await page.locator('[name="childCount"]').fill("3");
        await page
            .locator('[name="description"]')
            .fill("A refined boutique hotel in midtown Manhattan.");

        await page
            .getByRole("button", { name: "Register Owner & List Hotel" })
            .click();

        await expect(
            page.getByText("Owner Account & First Hotel Registered!")
        ).toBeVisible();

        // Owner is navigated directly to Owner Dashboard
        await expect(
            page.getByRole("heading", { name: "Hotel Owner Dashboard" })
        ).toBeVisible();

        // Verify KPI cards on Overview tab
        await expect(page.getByTestId("kpi-total-properties")).toHaveText("1");
        await expect(page.getByTestId("kpi-total-bookings")).toBeVisible();
        await expect(page.getByTestId("kpi-gross-booking-value")).toBeVisible();
        await expect(page.getByTestId("kpi-net-owner-earnings")).toBeVisible();

        // Verify My Bookings link is hidden for Hotel Owner
        await expect(
            page.getByRole("link", { name: "My Bookings" })
        ).toHaveCount(0);

        // Navigate through all Owner Dashboard sidebar sections
        await page.getByRole("button", { name: "Booking Management" }).click();
        await expect(
            page.getByRole("heading", { name: "Guest Bookings Management" })
        ).toBeVisible();

        await page.getByRole("button", { name: "Properties" }).click();
        await expect(
            page.getByRole("heading", {
                name: /Property Portfolio Management/,
            })
        ).toBeVisible();

        await page.getByRole("button", { name: "Revenue Analytics" }).click();
        await expect(
            page.getByRole("heading", { name: "Revenue & Financial Analytics" })
        ).toBeVisible();

        await page.getByRole("button", { name: "Transaction History" }).click();
        await expect(
            page.getByRole("heading", {
                name: "Stripe Transaction & Settlement History",
            })
        ).toBeVisible();

        await page.getByRole("button", { name: "Account Settings" }).click();
        await expect(
            page.getByRole("heading", {
                name: "Owner Account & Business Profile",
            })
        ).toBeVisible();

        // Sign Out
        await page.getByRole("button", { name: "Sign Out" }).click();
        await expect(page.getByText("Sign Out!")).toBeVisible();
    });
});
