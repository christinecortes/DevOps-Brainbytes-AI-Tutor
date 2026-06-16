// E2E tests for the full user journey: landing page → register → chat.
// Verifies the complete new-user onboarding flow end-to-end.
//
// Tests are serial because each step builds on the authenticated state of the previous one.
const { test, expect } = require('@playwright/test');
const { APP_URL } = require('../helpers/auth');

const NEW_USER = {
  name: 'Journey Tester',
  email: `journey_${Date.now()}@test.com`,
  password: 'Password123!',
};

test.describe.serial('Full user journey: landing → register → chat', () => {
  /** @type {import('@playwright/test').Page} */
  let page;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext({
      baseURL: APP_URL,
      viewport: { width: 1280, height: 800 },
    });
    page = await context.newPage();
  });

  test.afterAll(async () => {
    await page.context().close();
  });

  // Landing page loads and shows the BrainBytes brand name
  test('landing page loads and displays the BrainBytes brand name', async () => {
    await page.goto('/');
    await expect(page.locator('body')).toContainText(/brainbytes/i);
  });

  // Unauthenticated visitors see a link leading to the registration page
  test('landing page shows a link or button to get started or sign up', async () => {
    await page.goto('/');
    await expect(
      page.locator('a[href="/register"], a[href*="register"]').first()
    ).toBeVisible();
  });

  // Registration form has email, password, and confirm password fields
  test('register page shows name, email, and password inputs', async () => {
    await page.goto('/register');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input#password')).toBeVisible();
    await expect(page.locator('input#confirmPassword')).toBeVisible();
  });

  // Completing the registration form redirects the new user to the home page
  test('successful registration redirects to the home page', async () => {
    await page.goto('/register');
    await page.locator('input#name').waitFor({ state: 'visible' });
    await page.fill('input#name', NEW_USER.name);
    await page.fill('input[type="email"]', NEW_USER.email);
    await page.fill('input#password', NEW_USER.password);
    await page.fill('input#confirmPassword', NEW_USER.password);

    await Promise.all([
      page.waitForURL('**/', { timeout: 15000 }),
      page.click('button[type="submit"]'),
    ]);

    expect(page.url()).toBe(`${APP_URL}/`);
  });

  // Newly registered user can reach the chat page and see the message input
  test('chat page is accessible and shows the message input after registration', async () => {
    await page.goto('/chat');
    await expect(page.locator('input[type="text"]')).toBeVisible();
  });

  // Fresh account can send a message and receive a response from the AI Tutor
  test('new user can send a message and receive an AI reply', async () => {
    await page.fill('input[type="text"]', 'What is the water cycle?');
    await page.keyboard.press('Enter');

    await expect(
      page.locator('li', { hasText: 'AI Tutor' }).first()
    ).toBeVisible({ timeout: 20000 });
  });
});
