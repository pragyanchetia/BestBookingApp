import { test, expect } from "@playwright/test";
import path from "path";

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

test("Should allow owner to add a hotel with full address and guest capacity limits", async ({
    page,
}) => {
    await page.goto(`${UI_URL}add-hotel`);

    await page.locator('[name="name"]').fill("test hotel");
    await page.locator('[name="addressLine1"]').fill("123 Ocean Drive");
    await page.locator('[name="city"]').fill("test city");
    await page.locator('[name="state"]').fill("test state");
    await page.locator('[name="country"]').fill("test country");
    await page.locator('[name="pinCode"]').fill("10001");
    await page
        .locator('[name="description"]')
        .fill(
            "test descript test description test descript test description test descript test description"
        );
    await page.locator('[name="pricePerNight"]').fill("999");

    await page.getByText("Budget").click();

    await page.getByText("Free WiFi").check();
    await page.getByText("Parking").check();

    await page.locator('[name="adultCount"]').fill("23");
    await page.locator('[name="childCount"]').fill("2");

    await page.setInputFiles('[name="imageFiles"]', [
        path.join(__dirname, "files", "1.jpeg"),
        path.join(__dirname, "files", "2.jpg"),
        path.join(__dirname, "files", "3.jpeg"),
    ]);

    await page.getByRole("button", { name: "Save" }).click();

    await expect(page.getByText("Hotel Saved!")).toBeVisible();
});

test("Should allow owner to view and edit properties from Owner Dashboard", async ({
    page,
}) => {
    await page.goto(`${UI_URL}owner-dashboard`);
    await page.getByRole("button", { name: "Properties" }).click();

    await expect(
        page.getByRole("link", { name: "Edit Property" }).first()
    ).toBeVisible();
    await expect(
        page.getByRole("link", { name: "+ Add New Property" })
    ).toBeVisible();

    await page.getByRole("link", { name: "Edit Property" }).first().click();

    await page.waitForSelector('[name="name"]', { state: "attached" });
    const originalName = await page.locator('[name="name"]').inputValue();
    await page.locator('[name="name"]').fill(`${originalName} UPDATED`);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Hotel Saved!")).toBeVisible();
});
