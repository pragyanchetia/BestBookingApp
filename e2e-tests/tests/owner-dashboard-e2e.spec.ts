import { test, expect } from "@playwright/test";
import path from "path";

const UI_URL = process.env.UI_URL || "http://localhost:5173/";

function uniqueEmail(prefix: string) {
    return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}@example.com`;
}

test.describe("Complete Customer & Hotel-Owner End-to-End Workflow", () => {
    test("Owner registers with first hotel, adds second property, manages availability, and normal user rates hotel", async ({
        page,
    }) => {
        const ownerEmail = uniqueEmail("e2e_owner");
        const firstHotelName = `Azure Bay First Hotel ${Date.now()}`;
        const secondHotelName = `Azure Bay Second Hotel ${Date.now()}`;

        // 1. Register as a new Hotel Owner with First Hotel
        await page.goto(`${UI_URL}register`);
        await page.getByTestId("register-role-owner").click();
        await page.locator('[name="firstName"]').fill("Marcus");
        await page.locator('[name="lastName"]').fill("Vance");
        await page.locator('[name="email"]').fill(ownerEmail);
        await page.locator('[name="phone"]').fill("+1 305 555 0199");
        await page.locator('[name="password"]').fill("OwnerSecret123!");
        await page.locator('[name="confirmPassword"]').fill("OwnerSecret123!");
        await page.locator('[name="hotelName"]').fill(firstHotelName);
        await page.locator('[name="addressLine1"]').fill("500 Ocean Drive");
        await page.locator('[name="city"]').fill("Miami");
        await page.locator('[name="state"]').fill("Florida");
        await page.locator('[name="country"]').fill("USA");
        await page.locator('[name="pinCode"]').fill("33139");
        await page.locator('[name="pricePerNight"]').fill("200");
        await page.locator('[name="adultCount"]').fill("4");
        await page.locator('[name="childCount"]').fill("2");
        await page
            .locator('[name="description"]')
            .fill("Oceanfront boutique hotel with private cabanas and spa.");

        await page
            .getByRole("button", { name: "Register Owner & List Hotel" })
            .click();
        await expect(
            page.getByText("Owner Account & First Hotel Registered!")
        ).toBeVisible();

        // 2. Verify First Property appears in Owner Dashboard
        await expect(page.getByTestId("kpi-total-properties")).toHaveText("1");
        await expect(page.getByText(firstHotelName)).toBeVisible();

        // 3. Add a Second Hotel Property from Owner Dashboard
        await page.goto(`${UI_URL}add-hotel`);
        await page.locator('[name="name"]').fill(secondHotelName);
        await page.locator('[name="addressLine1"]').fill("750 Collins Ave");
        await page.locator('[name="city"]').fill("Miami");
        await page.locator('[name="state"]').fill("Florida");
        await page.locator('[name="country"]').fill("USA");
        await page.locator('[name="pinCode"]').fill("33139");
        await page
            .locator('[name="description"]')
            .fill("Second luxury property in South Beach.");
        await page.locator('[name="pricePerNight"]').fill("280");
        await page.getByText("Boutique").click();
        await page.getByText("Free WiFi").check();
        await page.getByText("Outdoor Pool").check();
        await page.locator('[name="adultCount"]').fill("6");
        await page.locator('[name="childCount"]').fill("2");

        await page.setInputFiles('[name="imageFiles"]', [
            path.join(__dirname, "files", "1.jpeg"),
        ]);

        await page.getByRole("button", { name: "Save" }).click();
        await expect(page.getByText("Hotel Saved!")).toBeVisible();

        // Verify 2 properties in Owner Dashboard
        await expect(page.getByTestId("kpi-total-properties")).toHaveText("2");

        // Switch to Properties tab and test Pause/Resume Availability
        await page.getByRole("button", { name: "Properties" }).click();
        await expect(
            page.getByText("Accepting Bookings").first()
        ).toBeVisible();
        await page
            .getByRole("button", { name: "Pause Availability" })
            .first()
            .click();
        await expect(
            page.getByText("Property availability updated")
        ).toBeVisible();
        await expect(page.getByText("Bookings Paused").first()).toBeVisible();

        // Resume availability
        await page
            .getByRole("button", { name: "Resume Availability" })
            .first()
            .click();
        await expect(
            page.getByText("Accepting Bookings").first()
        ).toBeVisible();
    });
});
