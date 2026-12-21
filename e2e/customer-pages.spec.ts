import { expect, test } from "@playwright/test";
import { allPostSlugs } from "../lib/blog/posts";
import { allLocationSlugs } from "../lib/seo/locations";

const customerPages = [
  "/", "/about", "/websites", "/custom-web-apps", "/client-portals", "/systems",
  "/ecommerce", "/website-rescue", "/care-plans", "/ai-integration", "/saas",
  "/work", "/work/fleiko", "/work/proveo", "/work/techdesk", "/process",
  "/contact", "/pricing", "/faq", "/blog", "/locations",
  "/privacy", "/terms", "/security", "/aup", "/refunds",
  "/start", "/build", "/build/intro", "/build/ai-intake", "/custom-app-intake",
  "/portal-intake", "/rescue-intake", "/ops-intake", "/ecommerce/intake", "/coming-soon",
  "/book", "/ops-book", "/ecommerce/book", "/estimate",
  "/deposit/cancel?quoteId=customer-page-check", "/deposit/success",
  "/ops-thank-you", "/ecommerce/success",
  "/login", "/signup", "/forgot-password", "/reset-password",
  "/auth/login", "/auth/create-account", "/portal/ops",
  "/ai", "/ai/builder", "/ai/preview", "/search",
  ...allPostSlugs().map((slug) => `/blog/${slug}`),
  ...allLocationSlugs().map((slug) => `/locations/${slug}`),
];

for (const path of customerPages) {
  test(`customer layout at desktop and mobile widths: ${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 1280, height: 800 });
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe(new URL(path, page.url()).pathname);
    const main = page.getByRole("main");
    await expect(main).toHaveCount(1);
    await expect(main.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
    // Check published attribution as well as the names shown in the page.
    expect(await main.innerText()).not.toMatch(/Komlan|Kouhiko|our founder|the founder of CrecyStudio/i);
    await expect(page.locator('a[href*="linkedin.com/in/"], img[src*="komlan"]')).toHaveCount(0);
    const schema = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(schema.join(" ")).not.toMatch(/#founder|"founder"|Komlan|Kouhiko/i);
    const pageWidth = () => page.evaluate(() => document.documentElement.scrollWidth);
    expect(await pageWidth()).toBeLessThanOrEqual(1280);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(pageWidth).toBeLessThanOrEqual(390);
    expect(errors).toEqual([]);
  });
}

test("localized pricing links scroll to the same-language section and FAQ answers expand", async ({ page }) => {
  await page.goto("/fr/pricing");
  await page.locator('main a[href="#ecommerce"]').click();
  await expect(page).toHaveURL(/\/fr\/pricing#ecommerce$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.locator("#ecommerce")).toBeInViewport();
  await page.goto("/es/faq");
  const answer = page.locator("main details").first();
  await expect(answer).toHaveJSProperty("open", false);
  await answer.locator("summary").click();
  await expect(answer).toHaveJSProperty("open", true);
  await expect(answer.locator("p")).toBeVisible();
});

test("the privacy link in the cookie prompt keeps the page language and decline persists", async ({ page }) => {
  await page.goto("/fr/about");
  const consent = page.getByRole("dialog");
  await expect(consent.getByRole("link")).toHaveAttribute("href", "/fr/privacy");
  await consent.getByRole("link").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page).toHaveURL(/\/fr\/privacy$/);
  await consent.getByRole("button", { name: /refuser/i }).click();
  await expect(consent).toHaveCount(0);
  await page.reload();
  await expect(consent).toHaveCount(0);
});

test("the portal intake labels and step controls keep focus and the customer's draft", async ({ page }) => {
  await page.goto("/portal-intake");
  const heading = page.getByRole("heading", { level: 1 });
  const next = page.getByRole("button", { name: /continue/i });
  const name = page.getByLabel("Your name");
  await expect(next).toBeDisabled();
  await name.fill("Taylor Fixture");
  await next.click();
  await expect(heading).toBeFocused();
  await expect(page.locator("main progress")).toHaveJSProperty("value", 2);
  await page.getByRole("button", { name: /back/i }).click();
  await expect(name).toHaveValue("Taylor Fixture");
});

test("the classic website brief shows its complete step count", async ({ page }) => {
  await page.goto("/build");
  await page.locator("main .customerChoice").first().click();
  await expect(page.getByText("Step 1 of 8", { exact: true })).toBeVisible();
  await expect(page.locator("main progress")).toHaveJSProperty("max", 8);
});

test("payment cancellation shows the referenced quote and the legacy invite protects account creation", async ({ page }) => {
  await page.goto("/deposit/cancel?quoteId=customer-page-check");
  await expect(page.getByText("customer-page-check", { exact: true })).toBeVisible();
  await page.goto("/auth/create-account");
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(page.getByRole("button", { name: "Create account" })).toBeDisabled();
});

test("portal links and the editor preserve sign-in destinations", async ({ page }) => {
  for (const path of ["/portal", "/portal/test-project", "/portal/ops/test-intake", "/portal/ecommerce/test-store", "/editor"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login\?/);
    const url = new URL(page.url());
    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("next")).toBe(path);
  }
});

test("an unknown page gives the customer clear ways to continue", async ({ page }) => {
  const response = await page.goto("/customer-page-that-does-not-exist");
  expect(response?.status()).toBe(404);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(main.getByRole("link", { name: /contact/i })).toHaveAttribute("href", "/contact");
});
