import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const routes = [
  "/",
  "/about",
  "/services",
  "/campus",
  "/courses",
  "/verify",
  "/blog",
  "/contact",
  "/privacy-policy",
  "/terms",
];

test.describe("shell", () => {
  test("home has one heading, a skip link, and working primary navigation", async ({
    page,
    browserName,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Transform Your Business With Expert Consultancy",
      }),
    ).toBeVisible();

    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    if (browserName === "webkit") {
      // Playwright's WebKit does not deliver Tab until the view has OS focus.
      // The link is still in the tab order: programmatic focus and Enter work,
      // and Chromium/Firefox cover the real Tab sequence.
      await skip.focus();
    }
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();

    await expect(
      page.getByRole("heading", { level: 2, name: "Verify a student record" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Check record" }).click();
    await expect(page).toHaveURL(/\/verify$/);
    await page.goto("/");
    await page
      .getByRole("link", { name: "Courses", exact: true })
      .filter({ visible: true })
      .first()
      .click();
    await expect(page).toHaveURL(/\/courses$/);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Professional Training Courses & Executive Education",
      }),
    ).toBeVisible();
    await expect(page.locator("#hr-payroll-management")).toBeVisible();
  });

  test("student verification is reachable from header, main section, and footer", async ({
    page,
    viewport,
  }) => {
    await page.goto("/");
    if ((viewport?.width ?? 1280) < 1200) {
      await page.getByRole("button", { name: "Open menu" }).click();
      await page
        .getByRole("dialog", { name: "Menu" })
        .getByRole("link", { name: /Verify student/i })
        .click();
    } else {
      await page.locator(".header-verify").click();
    }
    await expect(page).toHaveURL(/\/verify$/);

    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 2, name: "Verify a student record" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Check record" }).click();
    await expect(page).toHaveURL(/\/verify$/);

    await page.goto("/");
    await page
      .locator(".footer-verify")
      .getByRole("link", { name: "Verify a student" })
      .click();
    await expect(page).toHaveURL(/\/verify$/);
  });

  test("contact is reachable from the home page", async ({ page, viewport }) => {
    await page.goto("/");
    if ((viewport?.width ?? 1280) < 768) {
      await page.getByRole("button", { name: "Open menu" }).click();
      await page
        .getByRole("dialog", { name: "Menu" })
        .getByRole("link", { name: "Enquire Now" })
        .click();
    } else {
      await page.locator(".header-cta a").click();
    }
    await expect(page).toHaveURL(/\/contact$/);
    await expect(page.getByRole("heading", { level: 1, name: "Contact" })).toBeVisible();
  });

  test("unknown routes use the custom not-found page", async ({ page }) => {
    await page.goto("/not-a-real-page");
    await expect(
      page.getByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Back to home" }).click();
    await expect(page).toHaveURL("/");
  });

  test("has no serious or critical accessibility violations", async ({ page }) => {
    // Audit the settled page — skip motion so GSAP opacity tweens do not fake-fail contrast.
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const route of routes) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const results = await new AxeBuilder({ page }).analyze();
      const blocking = results.violations.filter(
        (violation) => violation.impact === "serious" || violation.impact === "critical",
      );
      expect(blocking, `${route} ${JSON.stringify(blocking, null, 2)}`).toEqual([]);
    }
  });

  test("does not scroll horizontally at the shell breakpoints", async ({ page }) => {
    for (const width of [320, 390, 768, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `overflow at ${width}px`).toBeLessThanOrEqual(1);
    }
  });

  test("keeps content available with reduced motion and without a custom cursor", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator(".custom-cursor")).toHaveCount(0);
    await expect(page.locator("body")).not.toHaveClass(/has-custom-cursor/);
  });
});

test("student verification asks for consent and shows only a result", async ({
  page,
}) => {
  await page.goto("/verify");
  await expect(
    page.getByRole("heading", { level: 1, name: "Verify a student record" }),
  ).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);

  await page.getByRole("button", { name: "Check record" }).click();
  await expect(page.locator(".contact-form__error")).toHaveText(
    "Complete every field before submitting.",
  );

  await page.getByLabel("Your full name").fill("Amina Rahman");
  await page.getByLabel("Organisation").fill("Harbour College");
  await page.getByLabel("Work email").fill("amina@harbour.example");
  await page.getByLabel("Student full name").fill("Lina George");
  await page.getByLabel("Student ID").fill("TF-10428");
  await page.getByLabel("Date of birth").fill("2004-03-12");
  await page.getByRole("checkbox", { name: /privacy policy/i }).check();
  await page.getByRole("button", { name: "Check record" }).click();

  const result = page.getByRole("status");
  await expect(result).toContainText("Unable to process");
  await expect(result).not.toContainText("Lina George");
  await expect(result).not.toContainText("2004");

  const showResult = async (status: "verified" | "not_verified") => {
    await page.getByRole("button", { name: "Check another record" }).click();
    await page.unroute("**/api/verify");
    await page.route("**/api/verify", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          reference: "SV-2026-000123",
          status,
          checkedAt: "2026-11-30T12:00:00.000Z",
          address: "Must stay hidden",
          dateOfBirth: "2004-03-12",
        }),
      }),
    );
    await page.getByLabel("Student full name").fill("Lina George");
    await page.getByLabel("Student ID").fill("TF-10428");
    await page.getByLabel("Date of birth").fill("2004-03-12");
    await page.getByRole("button", { name: "Check record" }).click();
  };

  await showResult("verified");
  await expect(result).toContainText("Verified");
  await expect(result).toContainText("Lina George");
  await expect(result).toContainText("TF-10428");
  await expect(result).toContainText("SV-2026-000123");
  await expect(result).not.toContainText("2004-03-12");
  await expect(result).not.toContainText("Must stay hidden");

  await showResult("not_verified");
  await expect(result).toContainText("Not verified");
  await expect(result).not.toContainText("Lina George");
  await expect(result).not.toContainText("Must stay hidden");
});

test.describe("mobile menu", () => {
  test.skip(
    ({ viewport }) => (viewport?.width ?? 1280) >= 768,
    "desktop uses the inline nav",
  );

  test("traps focus, closes on Escape, and closes when the route changes", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const dialog = page.getByRole("dialog", { name: "Menu" });
    await expect(dialog).toBeVisible();
    await expect(page.getByRole("button", { name: "Close" })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    await page.getByRole("button", { name: "Open menu" }).click();
    await dialog.getByRole("link", { name: "About" }).click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(dialog).toBeHidden();
  });
});

test("readable without JavaScript", async ({ browser }, testInfo) => {
  test.skip(
    testInfo.project.name !== "chromium",
    "one browser is enough for the no-JS check",
  );
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Courses", exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Open menu" })).toHaveCount(0);
  await context.close();
});
