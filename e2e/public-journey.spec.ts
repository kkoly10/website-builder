import { expect, test, type Page } from "@playwright/test";

test.use({ locale: "en-US", viewport: { width: 1280, height: 720 } });

const testEmail = "prospect@example.test";

async function fillBrief(page: Page) {
  await page.getByLabel(/describe the project/i).fill("A scheduling dashboard for our field operations team.");
  await page.getByLabel(/company \/ organization/i).fill("Example Field Services");
  await page.getByLabel(/your name/i).fill("Taylor Example");
}

async function fillCall(page: Page) {
  await page.getByLabel("Your name").fill("Taylor Example");
  await page.getByLabel("Email address").fill(testEmail);
  await page.getByLabel("What would you like to build or improve?").fill("Track field work in one tool.");
}

test.beforeEach(async ({ page }) => {
  await page.route("**/api/analytics/event", (route) => route.fulfill({ json: { ok: true } }));
});

test("a saved preference in another tab cannot change an open page's language", async ({ context, page }) => {
  await page.goto("/en/about");
  const other = await context.newPage();
  await other.goto("/fr/about");
  await expect(other.locator("html")).toHaveAttribute("lang", "fr");
  expect((await context.cookies()).find((cookie) => cookie.name === "NEXT_LOCALE")?.value).toBe("fr");

  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Work", exact: true }).click();
  await expect(page).toHaveURL(/\/work$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "Selected platform work" })).toBeVisible();
  await page.getByRole("contentinfo").getByRole("link", { name: "FAQ", exact: true }).click();
  await expect(page).toHaveURL(/\/faq$/);
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Language" })).toHaveValue("en");
  expect((await context.cookies()).find((cookie) => cookie.name === "NEXT_LOCALE")?.value).toBe("fr");
  await other.close();
});

test("header and footer switch the document together with the query, anchor and history", async ({ page }) => {
  await page.goto("/en?via=journey#capabilities");
  await page.getByRole("combobox", { name: "Language" }).selectOption("fr");
  await expect(page).toHaveURL(/\/fr\?via=journey#capabilities$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByRole("combobox", { name: "Langue" })).toHaveValue("fr");
  await expect(page.getByRole("heading", { name: "Des logiciels sur mesure pour vos opérations." })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Principale" }).getByRole("link", { name: "Réalisations" })).toHaveAttribute("href", "/fr/work");

  await page.getByRole("link", { name: "Español", exact: true }).click();
  await expect(page).toHaveURL(/\/es\?via=journey#capabilities$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await page.goBack();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Langue" })).toHaveValue("fr");

  await page.goto("/fr/login?next=%2Fportal");
  await page.getByRole("combobox", { name: "Langue" }).selectOption("en");
  await expect(page).toHaveURL(/\/login\?next=%2Fportal$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("initial navigation uses the saved language and English-only pages label their alternatives", async ({ page }) => {
  await page.goto("/es/about");
  await page.goto("/");
  await expect(page).toHaveURL(/\/es$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");

  await page.getByRole("link", { name: /blog.*en inglés/i }).click();
  await expect(page).toHaveURL(/\/blog$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const languages = page.getByRole("contentinfo").getByRole("navigation", { name: "Language" });
  await expect(languages.getByText("This page is available in English.")).toBeVisible();
  await expect(languages.getByRole("link", { name: "French homepage" })).toHaveAttribute("href", "/fr");
  await page.goto("/locations");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("a declined language switch preserves the draft and its step", async ({ page }) => {
  await page.goto("/custom-app-intake");
  await fillBrief(page);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const contextHeading = page.getByRole("heading", { name: "A bit more context." });
  await expect(contextHeading).toBeFocused();

  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("combobox", { name: "Language" }).selectOption("es");
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Language" })).toHaveValue("en");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByLabel(/company \/ organization/i)).toHaveValue("Example Field Services");

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("link", { name: "Español", exact: true }).click();
  await expect(page).toHaveURL(/\/es\/custom-app-intake$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.locator("textarea").first()).toHaveValue("");
});

test("known service intent and questionnaire answers reach the right forms", async ({ page }) => {
  await page.goto("/process");
  await page.getByRole("link", { name: "Start a website project", exact: true }).click();
  await expect(page.getByRole("heading", { name: /find the right website setup/i })).toBeVisible();
  await page.getByRole("button", { name: /book appointments/i }).click();
  await page.getByRole("button", { name: "4–5 pages", exact: true }).click();
  await page.getByRole("button", { name: "$5,000 – $10,000", exact: true }).click();
  const estimate = page.getByRole("link", { name: "Continue to full estimate" });
  await expect(estimate).toHaveAttribute("href", /intent=Booking.*pages=4-5.*budget=5k-10k/);
  await estimate.click();
  await expect(page).toHaveURL(/\/build\?mode=guided.*budget=5k-10k$/);

  await page.goto("/saas");
  await page.getByRole("link", { name: "Plan your SaaS product" }).click();
  await expect(page).toHaveURL(/\/custom-app-intake\?intent=saas$/);
  await expect(page.getByRole("heading", { name: "What SaaS product are you building?" })).toBeVisible();
});

test("unanswered scope is sent as unknown and the quote handoff requests a call", async ({ page }) => {
  await page.route("**/api/submit-estimate", (route) => {
    const payload = route.request().postDataJSON();
    expect(payload.intakeRaw).toMatchObject({ targetUsers: null, stage: null, scopePreference: null, timeline: null });
    expect(payload.pricing.estimatorSummary).toMatch(/^Indicative investment/);
    return route.fulfill({ json: { quoteId: "test-quote", quoteToken: "test-token" } });
  });
  await page.route(/\/api\/request-call\?quoteId=test-quote/, (route) => {
    expect(route.request().postDataJSON()).toMatchObject({ quoteId: "test-quote", quoteToken: "test-token", bestTimeToCall: "Morning" });
    return route.fulfill({ json: { ok: true, callRequestId: "test-call", nextUrl: "/portal/test-token" } });
  });

  await page.goto("/custom-app-intake");
  await fillBrief(page);
  for (const step of [2, 3, 4]) {
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page.getByText(`Step ${step} of 4`)).toBeVisible();
  }
  await expect(page.getByText("Not provided", { exact: true })).toHaveCount(4);
  await page.getByLabel("Email *", { exact: true }).fill(testEmail);
  await page.getByRole("button", { name: "Continue to call request" }).click();
  await expect(page).toHaveURL(/\/book\?quoteId=test-quote&token=test-token$/);
  await expect(page.getByRole("heading", { name: "Request a scoping call" })).toBeVisible();
  await page.locator("#scoping-time").selectOption("Morning");
  await page.getByRole("button", { name: "Send call request" }).click();
  await expect(page.getByText(/will confirm a time/i)).toBeVisible();
});

test("call booking rejects a taken slot and keeps the caller's details", async ({ page }) => {
  await page.route("**/api/book-discovery-call/slots", (route) => route.fulfill({
    json: { ok: true, slots: [{ date: "2030-04-04", times: ["09:00"] }] },
  }));
  await page.route("**/api/book-discovery-call", (route) => {
    const payload = route.request().postDataJSON();
    expect(payload.projectGoal).toBe("Track field work in one tool.");
    if (payload.selectedSlot) return route.fulfill({ status: 409, json: { ok: false } });
    expect(payload.availabilityNote).toBe("Tuesday mornings ET");
    return route.fulfill({ json: { ok: true, status: "pending" } });
  });
  await page.goto("/start");
  await fillCall(page);
  await page.getByRole("button", { name: "9:00 AM" }).click();
  await page.getByRole("button", { name: "Reserve this time" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("That time is no longer available");
  await expect(page.getByLabel("Email address")).toHaveValue(testEmail);
  await page.getByLabel(/when are you generally available/i).fill("Tuesday mornings ET");
  await page.getByRole("button", { name: "Request a discovery call" }).click();
  await expect(page.getByRole("heading", { name: "Request received." })).toBeVisible();
});

test("a calendar confirmation appears only for a confirmed response", async ({ page }) => {
  await page.route("**/api/book-discovery-call/slots", (route) => route.fulfill({
    json: { ok: true, slots: [{ date: "2030-04-04", times: ["09:00"] }] },
  }));
  await page.route("**/api/book-discovery-call", (route) => route.fulfill({ json: { ok: true, status: "confirmed" } }));
  await page.goto("/start");
  await fillCall(page);
  await page.getByRole("button", { name: "9:00 AM" }).click();
  await page.getByRole("button", { name: "Reserve this time" }).click();
  await expect(page.getByRole("heading", { name: "Your call is confirmed" })).toBeVisible();
});

test("the mobile menu exposes the same navigation destinations in the current language", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/fr/custom-web-apps");
  await expect(page.getByRole("banner").getByRole("link", { name: "Réserver un appel" })).toHaveAttribute("href", "/fr/start");
  await page.locator("summary.mobileMenuSummary").click();
  const mobile = page.getByRole("navigation", { name: "Principale" });
  await expect(mobile.getByRole("link", { name: "Réalisations" })).toHaveAttribute("href", "/fr/work");
  await expect(mobile.getByRole("link", { name: "Processus" })).toHaveAttribute("href", "/fr/process");
  await expect(mobile.getByRole("link", { name: "À propos" })).toHaveAttribute("href", "/fr/about");
  await mobile.locator("summary").click();
  await expect(mobile.getByRole("link", { name: "Applications web sur mesure" })).toHaveAttribute("href", "/fr/custom-web-apps");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
