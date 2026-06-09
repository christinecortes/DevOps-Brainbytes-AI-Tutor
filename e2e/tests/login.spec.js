// E2E tests for the full login workflow:
// landing page visibility → login form renders → successful login redirect →
// error shown on bad credentials.
const { test, expect } = require('@playwright/test');
const { createTestUser, loginViaUI, APP_URL } = require('../helpers/auth');

test.describe.serial('Login workflow', () => {
  /** @type {import('@playwright/test').Page} */
  let page;
  let user;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext({
      baseURL: APP_URL,
      viewport: { width: 1280, height: 800 },
    });
    page = await context.newPage();
    // Create the test account via API so the UI tests can focus on login only
    user = await createTestUser();
  });

  test.afterAll(async () => {
    await page.context().close();
  });

  // Landing page renders and shows the BrainBytes brand name
  test('landing page loads and shows the BrainBytes name', async () => {
    await page.goto('/');
    await expect(page.locator('body')).toContainText(/brainbytes/i);
  });

  // Login form has both an email field and a password field
  test('login page renders an email input and a password input', async () => {
    await page.goto('/login');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });

  // Login form exposes a submit button the user can click
  test('login page has a submit button', async () => {
    await page.goto('/login');
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  // Valid credentials redirect the user to the home page
  test('redirects to the home page after a successful login', async () => {
    await loginViaUI(page, user.email, user.password);
    expect(page.url()).toBe(`${APP_URL}/`);
  });

  // Wrong password shows an error message in the page body
  test('shows an error message when credentials are invalid', async () => {
    await page.goto('/login');
    await page.fill('input[type="email"]', user.email);
    await page.fill('input[type="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');

    await page.waitForFunction(
      () => document.body.innerText.match(/invalid|incorrect|error|wrong/i),
      null,
      { timeout: 8000 }
    );

    await expect(page.locator('body')).toContainText(/invalid|incorrect|error|wrong/i);
  });
});
