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
  await expect(page.getByRole("heading", { level: 1, name: "See the software at work" })).toBeVisible();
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
  await expect(page.getByRole("heading", { name: "Des logiciels sur mesure quand les tableurs ne suffisent plus." })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Principale" }).getByRole("link", { name: "Réalisations" })).toHaveAttribute("href", "/fr/work");

  const spanish = page.getByRole("link", { name: "Español", exact: true });
  await expect(spanish).toHaveAttribute("href", "/es?via=journey#capabilities");
  await spanish.click();
  await expect(page).toHaveURL(/\/es\?via=journey#capabilities$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await page.goBack();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Langue" })).toHaveValue("fr");

  await page.locator('a[href="#work"]').click();
  await expect(spanish).toHaveAttribute("href", "/es?via=journey#work");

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
  const spanish = page.getByRole("link", { name: "Español", exact: true });
  await expect(spanish).toHaveAttribute("href", "/es/custom-app-intake");
  await spanish.click();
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
    expect(payload).not.toHaveProperty("projectType");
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
  await page.route("**/api/book-discovery-call", (route) => {
    expect(route.request().postDataJSON()).toMatchObject({
      projectType: "web_app",
      projectGoal: "Track field work in one tool.",
    });
    return route.fulfill({ json: { ok: true, status: "confirmed" } });
  });
  await page.goto("/pricing#web-apps");
  await page.locator("#web-apps .btnPrimary").click();
  await expect(page).toHaveURL(/[/]start[?]type=web_app$/);
  await expect(page.locator('main a[href="/custom-app-intake"]')).toBeVisible();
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

test("each project shows a readable example and a three-step walkthrough", async ({ page }) => {
  await page.goto("/work");
  for (const key of ["korent", "couranr", "couranrmarket", "fleiko"]) {
    const project = page.locator(`article#${key}`);
    const image = project.locator("figure > img");
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    const open = project.locator('figure button[aria-haspopup="dialog"]');
    await open.click();
    const viewer = project.getByRole("dialog");
    await expect(viewer).toBeVisible();
    await expect(viewer.getByRole("img")).toHaveAttribute("alt", (await image.getAttribute("alt"))!);
    await viewer.getByRole("button", { name: "Actual size" }).click();
    await expect(viewer.getByRole("button", { name: "Fit to screen" })).toBeVisible();
    if (key !== "couranr") {
      const choices = viewer.getByRole("group").getByRole("button");
      await expect(choices).toHaveCount(2);
      await choices.last().click();
      await expect(choices.last()).toHaveAttribute("aria-pressed", "true");
      await expect(viewer.getByRole("img")).not.toHaveAttribute("alt", (await image.getAttribute("alt"))!);
      await expect.poll(() => viewer.getByRole("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
      await choices.first().click();
      await expect(viewer.getByRole("img")).toHaveAttribute("alt", (await image.getAttribute("alt"))!);
    }
    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();
    await expect(open).toBeFocused();
    await project.locator("summary").click();
    await expect(project.locator("li:visible")).toHaveCount(3);
  }
  await expect(page.locator("#korent details a")).toHaveAttribute("href", "https://demo.korent.app");
  await expect(page.locator("#fleiko details a")).toHaveAttribute("href", "https://fleiko.com/tools/dispatcher-time-calculator");
});

for (const [locale, prefix, paid, role] of [
  ["en", "", "Paid", "one user role"],
  ["fr", "/fr", "Payé", "un seul rôle"],
  ["es", "/es", "Pagado", "un solo rol"],
] as const) {
  test(`the mobile portfolio keeps the language and provides a Couranr walkthrough in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/${locale}`);
    await expect(page.locator("#korent dd")).toHaveCount(3);
    await expect(page.locator("#korent dd").first()).toHaveText(paid);
    const couranr = page.locator("#couranr a");
    await expect(couranr).toHaveAttribute("href", `${prefix}/work#couranr`);
    await couranr.click();
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator("#couranr summary")).toBeInViewport();
    await page.locator("#couranr summary").click();
    await expect(page.locator("#couranr li")).toHaveCount(3);
    await expect(page.locator("#couranr li").last()).toBeVisible();
    const demo = page.locator('#couranr a[target="_blank"]');
    await expect(demo).toHaveAttribute("href", "https://couranr-os.vercel.app");
    await expect(demo).toHaveAttribute("rel", "noopener noreferrer");
    await expect(page.locator('a[href*="//couranr.com"], a[href*="//www.couranr.com"]')).toHaveCount(0);
    const names = await page.locator('main article a[target="_blank"]:visible').allTextContents();
    expect(new Set(names).size).toBe(4);
    const project = page.locator("#couranr");
    await project.getByRole("button", { name: /Couranr/ }).click();
    const viewer = project.getByRole("dialog", { name: "Couranr" });
    await expect(viewer).toBeInViewport();
    const panel = viewer.getByRole("region");
    // Start at the handoff evidence on mobile. The visitor can pan back to earlier stages.
    await expect.poll(() => panel.evaluate(el => el.scrollLeft > el.scrollWidth / 2)).toBe(true);
    await viewer.getByRole("button", { name: /Fit to screen|Ajuster à l’écran|Ajustar a pantalla/ }).click();
    await expect.poll(() => panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await viewer.getByRole("button", { name: /Close|Fermer|Cerrar/ }).click();
    await expect(viewer).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.goto(`${prefix}/ai-integration`);
    await expect(page.locator("main figure a").first()).toHaveAttribute("href", `${prefix}/work/fleiko`);
  });

  test(`studio and case study pages omit personal attribution on small screens in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    for (const path of ["/about", "/process", "/contact?type=web_app", "/work/fleiko"]) {
      await page.goto(`${prefix}${path}`);
      const main = page.getByRole("main");
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(main).not.toContainText(/Komlan|Kouhiko|our founder|notre fondateur|nuestro fundador/i);
      await expect(page.locator('a[href*="linkedin.com/in/"]')).toHaveCount(0);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      if (path.includes("contact")) {
        await expect(main.locator('a[href$="/start?type=web_app"]')).toBeVisible();
        await expect(main.locator('a[href$="/custom-app-intake"]')).toBeVisible();
      }
    }
    const engineering = page.locator("main details");
    await expect(page.locator('main img[src*="fleiko-copilot"]')).toBeVisible();
    await expect(engineering).toHaveJSProperty("open", false);
    await engineering.locator("summary").click();
    await expect(engineering.locator("article")).toHaveCount(4);
    await expect(engineering.locator("article").last()).toBeVisible();
    await expect(page.locator('main a[href$="/start?type=web_app"]')).toBeVisible();
  });

  test(`mobile visitors can switch to each inside screen and return to the portfolio in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(`${prefix}/work`);
    await page.getByRole("button", { name: /Decline|Refuser|Rechazar/i }).click();
    for (const [id, file] of [["korent", "korent-hold"], ["couranrmarket", "market-returns"], ["fleiko", "fleiko-copilot"]]) {
      const article = page.locator(`#${id}`);
      const opener = article.locator('figure button[aria-haspopup="dialog"]');
      await opener.click();
      const viewer = article.getByRole("dialog");
      await viewer.getByRole("group").getByRole("button").last().click();
      const screen = viewer.getByRole("img");
      await expect(screen).toHaveAttribute("src", `/work-in-view/${file}.jpg`);
      await expect.poll(() => screen.evaluate((img: HTMLImageElement) =>
        img.naturalWidth === Number(img.getAttribute("width")) && img.naturalHeight === Number(img.getAttribute("height"))
      )).toBe(true);
      await expect(screen).toBeInViewport({ ratio: 0.98 });
      await expect.poll(() => viewer.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      await viewer.getByRole("button", { name: /Close|Fermer|Cerrar/ }).click();
      await expect(opener).toBeFocused();
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
    }
  });

  test(`portfolio demos load on demand and play in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    const requests: string[] = [];
    page.on("request", request => {
      if (request.url().includes("/work-in-view/demos/")) requests.push(request.url());
    });
    await page.goto(`${prefix}/work`);
    await page.getByRole("button", { name: /Decline|Refuser|Rechazar/i }).click();
    const name = { en: /^Watch demo/, fr: /^Voir la démo/, es: /^Ver demo/ }[locale];
    await expect(page.getByRole("button", { name })).toHaveCount(3);
    await expect(page.locator("video")).toHaveCount(0);
    expect(requests).toHaveLength(0);
    for (const [id, ...clips] of [
      ["korent", "korent-booking"],
      ["couranrmarket", "couranr-market-checkout"],
      ["fleiko", "fleiko-dispatch", "fleiko-maintenance"],
    ]) {
      const project = page.locator(`article#${id}`);
      const opener = project.getByRole("button", { name });
      await opener.click();
      const viewer = project.getByRole("dialog", { name });
      for (const [index, clip] of clips.entries()) {
        if (index > 0) await viewer.getByRole("group").getByRole("button").nth(index).click();
        const video = viewer.locator("video");
        await expect(video).toHaveAttribute("src", `/work-in-view/demos/${clip}.mp4`);
        await expect.poll(() => video.evaluate((el: HTMLVideoElement) =>
          el.controls && el.muted && el.currentTime > 0 && Math.round(el.duration) === 20
        )).toBe(true);
        await expect(video).toHaveAccessibleDescription(/.{50}/);
        await expect(video).toBeInViewport({ ratio: 0.98 });
        expect(await viewer.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      }
      await page.keyboard.press("Escape");
      await expect(page.locator("video")).toHaveCount(0);
      await expect(opener).toBeFocused();
    }
  });

  test(`custom app pricing and next steps match in ${locale}`, async ({ page }) => {
    await page.goto(`${prefix}/pricing#web-apps`);
    const packages = page.locator("#web-apps article");
    await expect(packages).toHaveCount(4);
    await expect(packages.nth(1)).toContainText(role);
    const pricing = await packages.allTextContents();
    await expect(page.locator("#web-apps .btnPrimary")).toHaveAttribute("href", `${prefix}/start?type=web_app`);
    await expect(page.locator("#web-apps .btnQuiet")).toHaveAttribute("href", `${prefix}/custom-app-intake`);
    await page.goto(`${prefix}/custom-web-apps`);
    await expect(page.locator("#pricing article")).toHaveText(pricing);
    await expect(page.locator('main a[href$="/start?type=web_app"]')).toHaveCount(2);
    await expect(page.locator('main a[href$="/custom-app-intake"]')).toHaveCount(2);
  });
}
