// E2E tests for chat history persistence:
// messages survive navigating away and returning, survive a full page reload,
// and the view scrolls to the bottom on load.
const { test, expect } = require('@playwright/test');
const { createTestUser, loginViaUI, APP_URL } = require('../helpers/auth');

// Unique string used as a persistence marker across all tests in this suite
const MARKER = `Persist_${Date.now()}`;

test.describe.serial('Chat history persistence', () => {
  /** @type {import('@playwright/test').Page} */
  let page;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext({
      baseURL: APP_URL,
      viewport: { width: 1280, height: 800 },
    });
    page = await context.newPage();
    const user = await createTestUser();
    await loginViaUI(page, user.email, user.password);

    // Send a uniquely identifiable message so we can verify persistence across navigations
    await page.goto('/chat');
    await page.fill('input[type="text"]', MARKER);
    await page.keyboard.press('Enter');

    // Wait for the AI response so the message is fully saved before we navigate away
    await expect(
      page.locator('li', { hasText: 'AI Tutor' }).first()
    ).toBeVisible({ timeout: 20000 });
  });

  test.afterAll(async () => {
    await page.context().close();
  });

  // Messages persist after navigating away to another page and coming back
  test('shows previous messages after navigating away to dashboard and back', async () => {
    await page.goto('/dashboard');
    await page.goto('/chat');

    await expect(page.locator('body')).toContainText(MARKER, { timeout: 10000 });
  });

  // Messages persist across a hard browser reload
  test('shows previous messages after a full page reload', async () => {
    await page.reload();

    await expect(page.locator('body')).toContainText(MARKER, { timeout: 10000 });
  });

  // Chat auto-scrolls on load so the last message is within the visible viewport
  test('scrolls so the most recent message is visible in the viewport', async () => {
    await page.fill('input[type="text"]', 'What is gravity?');
    await page.keyboard.press('Enter');

    await page.waitForFunction(
      () => document.querySelectorAll('li').length >= 4,
      null,
      { timeout: 20000 }
    );

    await page.reload();

    await page.waitForFunction(
      () => document.querySelectorAll('li').length >= 4,
      null,
      { timeout: 10000 }
    );

    const isLastVisible = await page.evaluate(() => {
      const bubbles = document.querySelectorAll('li');
      if (!bubbles.length) return false;
      const rect = bubbles[bubbles.length - 1].getBoundingClientRect();
      return rect.top < window.innerHeight;
    });

    expect(isLastVisible).toBe(true);
  });
});
