// E2E tests for the chat workflow:
// page loads → input focused → message sent → AI response displayed →
// follow-up message stays in same session.
//
// test.describe.serial is required because all tests share a single authenticated
// page; each test continues from the DOM state left by the previous one.
const { test, expect } = require('@playwright/test');
const { createTestUser, loginViaUI, APP_URL } = require('../helpers/auth');

test.describe.serial('Chat workflow', () => {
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
  });

  test.afterAll(async () => {
    await page.context().close();
  });

  // Chat page must expose a text input so the user can type messages
  test('chat page renders a message input field', async () => {
    await page.goto('/chat');
    await expect(page.locator('input[type="text"]')).toBeVisible();
  });

  // Input should be auto-focused on load so the user can start typing immediately
  test('chat input is focused when the page loads', async () => {
    await page.goto('/chat');
    await expect(page.locator('input[type="text"]')).toBeFocused();
  });

  // Submitted message appears in the chat list after pressing Enter
  test('displays the sent message in a chat bubble after submission', async () => {
    const message = 'What is photosynthesis?';
    await page.fill('input[type="text"]', message);
    await page.keyboard.press('Enter');
    await expect(page.locator('body')).toContainText(message, { timeout: 10000 });
  });

  // AI Tutor label appears in a bubble after the user sends a message
  test('shows an AI Tutor response bubble after the message is sent', async () => {
    await expect(
      page.locator('li', { hasText: 'AI Tutor' }).first()
    ).toBeVisible({ timeout: 20000 });
  });

  // Second message also triggers an AI reply, growing the bubble list by at least 2
  test('receives an AI response for a follow-up message', async () => {
    const initialCount = await page.locator('li').count();

    await page.fill('input[type="text"]', 'What is algebra?');
    await page.keyboard.press('Enter');

    await page.waitForFunction(
      (prev) => document.querySelectorAll('li').length >= prev + 2,
      initialCount,
      { timeout: 20000 }
    );

    const finalCount = await page.locator('li').count();
    expect(finalCount).toBeGreaterThanOrEqual(initialCount + 2);
  });
});
