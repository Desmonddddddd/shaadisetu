import { test, expect } from "@playwright/test";

test("browse listing then open vendor profile", async ({ page }) => {
  await page.goto("/vendors/mumbai/photography");
  await expect(page.getByRole("heading", { name: /Photography/i })).toBeVisible();

  // Sort by price
  await page.getByRole("button", { name: /Sort/i }).click();
  await page.getByRole("menuitem", { name: /low to high/i }).click();
  await expect(page).toHaveURL(/sort=price-asc/);

  // Open first vendor
  const firstVendor = page.locator("article").first();
  await firstVendor.getByRole("link").first().click();
  await expect(page.getByRole("heading", { name: /Portfolio/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Packages/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Availability/i })).toBeVisible();
});
