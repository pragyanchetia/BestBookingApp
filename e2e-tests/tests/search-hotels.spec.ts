import { test, expect } from "@playwright/test";

const UI_URL = process.env.UI_URL || "http://localhost:5173/";
const TEST_USER_EMAIL =
    process.env.TEST_USER_EMAIL || "pragyanchetia22@gmail.com";
const TEST_USER_PASSWORD = process.env.TEST_USER_PASSWORD || "thisisnote";

test.beforeEach(async ({ page }) => {
    await page.goto(UI_URL);

    await page.getByRole("link", { name: "Sign In" }).click();

    await expect(page.getByRole("heading", { name: "Sign In" })).toBeVisible();

    await page.locator("[name=email]").fill(TEST_USER_EMAIL);
    await page.locator("[name=password]").fill(TEST_USER_PASSWORD);

    await page.getByRole("button", { name: "Login" }).click();

    await expect(page.getByText("Sign In Successful!")).toBeVisible();
});

test("should show hotel search results", async ({ page }) => {
    await page.goto(UI_URL);

    await page.getByPlaceholder("Where are you going?").fill("test city");
    await page.getByRole("button", { name: "Search" }).click();

    await expect(page.getByText(/Hotels found in test city/)).toBeVisible();
    await expect(page.getByText("test hotel").first()).toBeVisible();
});

test("should show hotel detail", async ({ page }) => {
    await page.goto(UI_URL);

    await page.getByPlaceholder("Where are you going?").fill("test city");
    await page.getByRole("button", { name: "Search" }).click();

    await page.getByText("test hotel").first().click();
    await expect(page).toHaveURL(/detail/);
    await expect(page.getByRole("button", { name: "Book Now" })).toBeVisible();
});

test("should book hotel", async ({ page }) => {
    await page.goto(UI_URL);

    await page.getByPlaceholder("Where are you going?").fill("test city");

    const date = new Date();
    date.setDate(date.getDate() + 3);
    const formattedDate = date.toISOString().split("T")[0];
    await page.getByPlaceholder("Check-out Date").fill(formattedDate);

    await page.getByRole("button", { name: "Search" }).click();

    await page.getByText("test hotel").first().click();
    await page.getByRole("button", { name: "Book Now" }).click();

    await expect(page.getByText("Total Cost: ₹ 2997.00")).toBeVisible();

    await page.locator('[name="phone"]').fill("+91 9876543210");
    await page.locator('[name="addressLine1"]').fill("12 MG Road");
    await page.locator('[name="city"]').fill("Guwahati");
    await page.locator('[name="state"]').fill("Assam");
    await page.locator('[name="postalCode"]').fill("781001");
    await page.locator('[name="country"]').fill("India");

    const stripeFrame = page.frameLocator("iframe").first();
    await stripeFrame
        .locator('[placeholder="Card number"]')
        .fill("4242424242424242");
    await stripeFrame.locator('[placeholder="MM / YY"]').fill("04/30");
    await stripeFrame.locator('[placeholder="CVC"]').fill("242");
    await stripeFrame.locator('[placeholder="ZIP"]').fill("24225");

    await page.getByRole("button", { name: "Confirm Booking" }).click();
    await expect(page.getByText("Booking Saved!")).toBeVisible();

    await page.getByRole("link", { name: "My Bookings" }).click();
    await expect(page.getByText("test hotel").first()).toBeVisible();
});
