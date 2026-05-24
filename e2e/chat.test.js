// E2E tests for the chat workflow:
// page loads → input focused → message sent → AI response displayed →
// follow-up message stays in same session.
const { launchBrowser, newPage, createTestUser, loginViaUI, FRONTEND_URL } = require('./helpers/browser');

let browser;
let page;

beforeAll(async () => {
  browser = await launchBrowser();
  page    = await newPage(browser);
  const user = await createTestUser();
  await loginViaUI(page, user.email, user.password);
});

afterAll(async () => {
  await browser.close();
});

describe('Chat workflow', () => {
  // Chat page loads with an input field
  it('chat page renders a message input field', async () => {
    await page.goto(`${FRONTEND_URL}/chat`, { waitUntil: 'networkidle2' });
    expect(await page.$('input[type="text"]')).not.toBeNull();
  });

  // Input should be auto-focused so the user can type immediately
  it('chat input is focused when the page loads', async () => {
    await page.goto(`${FRONTEND_URL}/chat`, { waitUntil: 'networkidle2' });
    const focused = await page.evaluate(
      () => document.activeElement && document.activeElement.tagName === 'INPUT'
    );
    expect(focused).toBe(true);
  });

  // Sending a message shows the user's text in a bubble
  it('displays the sent message in a chat bubble after submission', async () => {
    const message = 'What is photosynthesis?';
    await page.type('input[type="text"]', message);
    await page.keyboard.press('Enter');

    await page.waitForFunction(
      (msg) => document.body.innerText.includes(msg),
      { timeout: 10000 },
      message
    );

    expect(await page.content()).toContain(message);
  });

  // An AI response bubble appears after the user message
  it('shows an AI Tutor response bubble after the message is sent', async () => {
    await page.waitForFunction(
      () => Array.from(document.querySelectorAll('li'))
              .some((el) => el.innerText.includes('AI Tutor')),
      { timeout: 20000 }
    );
    expect(await page.content()).toMatch(/AI Tutor/i);
  });

  // A second message can be sent and an AI response arrives
  it('receives an AI response for a follow-up message', async () => {
    await page.waitForSelector('input[type="text"]');
    const initialBubbles = await page.$$('li');
    const initialCount = initialBubbles.length;

    await page.type('input[type="text"]', 'What is algebra?');
    await page.keyboard.press('Enter');

    // Wait for at least 2 more bubbles (user + AI)
    await page.waitForFunction(
      (prev) => document.querySelectorAll('li').length >= prev + 2,
      { timeout: 20000 },
      initialCount
    );

    expect((await page.$$('li')).length).toBeGreaterThanOrEqual(initialCount + 2);
  });
});
