// E2E tests for chat history persistence:
// messages survive navigating away and returning, survive a full page reload,
// and the view scrolls to the bottom on load.
const { launchBrowser, newPage, createTestUser, loginViaUI, FRONTEND_URL } = require('./helpers/browser');

let browser;
let page;
const MARKER = `Persist_${Date.now()}`;

beforeAll(async () => {
  browser = await launchBrowser();
  page    = await newPage(browser);
  const user = await createTestUser();
  await loginViaUI(page, user.email, user.password);

  // Send a uniquely identifiable message to serve as the persistence marker
  await page.goto(`${FRONTEND_URL}/chat`, { waitUntil: 'networkidle2' });
  await page.type('input[type="text"]', MARKER);
  await page.keyboard.press('Enter');

  // Wait for the AI response so the message is fully saved before we navigate
  await page.waitForFunction(
    () => Array.from(document.querySelectorAll('li'))
            .some((el) => el.innerText.includes('AI Tutor')),
    { timeout: 20000 }
  );
});

afterAll(async () => {
  await browser.close();
});

describe('Chat history persistence', () => {
  // Message is still visible after navigating to another page and back
  it('shows previous messages after navigating away to dashboard and back', async () => {
    await page.goto(`${FRONTEND_URL}/dashboard`, { waitUntil: 'networkidle2' });
    await page.goto(`${FRONTEND_URL}/chat`,      { waitUntil: 'networkidle2' });

    await page.waitForFunction(
      (msg) => document.body.innerText.includes(msg),
      { timeout: 10000 },
      MARKER
    );

    expect(await page.content()).toContain(MARKER);
  });

  // Message is still visible after a full browser reload
  it('shows previous messages after a full page reload', async () => {
    await page.reload({ waitUntil: 'networkidle2' });

    await page.waitForFunction(
      (msg) => document.body.innerText.includes(msg),
      { timeout: 10000 },
      MARKER
    );

    expect(await page.content()).toContain(MARKER);
  });

  // The last message is scrolled into view on load
  it('scrolls so the most recent message is visible in the viewport', async () => {
    // Send one more message to give the list enough height to actually scroll
    await page.type('input[type="text"]', 'What is gravity?');
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => document.querySelectorAll('li').length >= 4,
      { timeout: 20000 }
    );

    await page.reload({ waitUntil: 'networkidle2' });
    await page.waitForFunction(
      () => document.querySelectorAll('li').length >= 4,
      { timeout: 10000 }
    );

    // The last bubble must be within the viewport height
    const isLastVisible = await page.evaluate(() => {
      const bubbles = document.querySelectorAll('li');
      if (!bubbles.length) return false;
      const rect = bubbles[bubbles.length - 1].getBoundingClientRect();
      return rect.top < window.innerHeight;
    });

    expect(isLastVisible).toBe(true);
  });
});
