import { type BrowserContext, expect, type Page, test } from "@playwright/test";

/** Goes through the page of the stand-in for GitHub, which the browser has to be on its way to */
async function chooseAtGitHub(page: Page, button: string) {
  await expect(page.getByRole("heading", { name: "This is not GitHub" })).toBeVisible();
  await page.getByRole("button", { name: button }).click();
}

async function signIn(page: Page, path = "/auth/signin") {
  await page.goto(path);
  await page.getByRole("button", { name: "Sign in with GitHub" }).click();
  await chooseAtGitHub(page, "Sign in as Ada");
}

/** Like somebody who comes back after a week, or who already signed out in another tab */
async function signOutWithoutSession({ page, context }: { page: Page; context: BrowserContext }) {
  await signIn(page);
  await expect(page).toHaveURL("/dashboard");
  await context.clearCookies();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Sign in with GitHub" })).toBeVisible();
}

test("the dashboard opens after the sign-in", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Open the dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page).toHaveURL(`/auth/signin?callbackURL=${encodeURIComponent("/dashboard")}`);

  await page.getByRole("button", { name: "Sign in with GitHub" }).click();
  await chooseAtGitHub(page, "Sign in as Ada");

  await expect(page).toHaveURL("/dashboard");
  await expect(page.getByRole("heading", { name: "Welcome, Ada Lovelace" })).toBeVisible();
  await expect(page.getByText("ada@example.com")).toBeVisible();
  const picture = page.locator("main img");
  await expect
    .poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .not.toBe(0);
});

test("somebody who cancels at GitHub can try again", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Sign in with GitHub" }).click();
  await chooseAtGitHub(page, "Cancel");

  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "The sign-in did not work. Please try again.",
  );
  await page.getByRole("button", { name: "Sign in with GitHub" }).click();
  await chooseAtGitHub(page, "Sign in as Ada");
  await expect(page).toHaveURL("/dashboard");
});

test("after the sign-out, the dashboard is closed again", async ({ page, context }) => {
  await signIn(page);
  await expect(page.getByText("ada@example.com")).toBeVisible();
  // Signed in, the page for the sign-in has nothing to offer
  await page.goto("/auth/signin");
  await expect(page).toHaveURL("/dashboard");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");
  const cookies = await context.cookies();
  expect(cookies.filter(({ name }) => name.includes("better-auth"))).toEqual([]);

  await page.goBack();
  await expect(page.getByRole("button", { name: "Sign in with GitHub" })).toBeVisible();
  await expect(page.getByText("ada@example.com")).toBeHidden();
});

test("a sign-out with a session that is over works too", signOutWithoutSession);

// Browsers read all of these as an address of another site
for (const callbackURL of ["https://example.org/", "//example.org/", "/\\example.org/"]) {
  test(`the sign-in does not go on to ${callbackURL}`, async ({ page }) => {
    await signIn(page, `/auth/signin?callbackURL=${encodeURIComponent(callbackURL)}`);
    await expect(page).toHaveURL("/dashboard");
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the sign-in and the sign-out work", async ({ page }) => {
    await signIn(page, "/dashboard");
    await expect(page.getByText("ada@example.com")).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL("/");
  });

  test("a sign-out with a session that is over works too", signOutWithoutSession);
});
