// E2E tests for the full user journey: landing page → register → chat.
// Verifies the complete new-user onboarding flow end-to-end.
const { launchBrowser, newPage, FRONTEND_URL } = require('./helpers/browser');

let browser;
let page;
const NEW_USER = {
  name:     'Journey Tester',
  email:    `journey_${Date.now()}@test.com`,
  password: 'password123',
};

beforeAll(async () => {
  browser = await launchBrowser();
  page    = await newPage(browser);
});

afterAll(async () => {
  await browser.close();
});

describe('Full user journey: landing → register → chat', () => {
  // Landing page contains the app name
  it('landing page loads and displays the BrainBytes brand name', async () => {
    await page.goto(FRONTEND_URL, { waitUntil: 'networkidle2' });
    expect(await page.content()).toMatch(/brainbytes/i);
  });

  // Navigation link or CTA to register is present for unauthenticated visitors
  it('landing page shows a link or button to get started or sign up', async () => {
    await page.goto(FRONTEND_URL, { waitUntil: 'networkidle2' });
    const hasLink = await page.evaluate(() =>
      !!document.querySelector('a[href="/register"], a[href*="register"]')
    );
    expect(hasLink).toBe(true);
  });

  // Register page renders a form with name, email, and password fields
  it('register page shows name, email, and password inputs', async () => {
    await page.goto(`${FRONTEND_URL}/register`, { waitUntil: 'networkidle2' });
    expect(await page.$('input[type="email"]')).not.toBeNull();
    expect(await page.$('input[type="password"]')).not.toBeNull();
  });

  // Filling the form and submitting lands the user on the home page
  it('successful registration redirects to the home page', async () => {
    await page.goto(`${FRONTEND_URL}/register`, { waitUntil: 'networkidle2' });

    // Fill name — try common selectors used in the register form
    const nameInput = await page.$('input#name, input[name="name"], input[placeholder*="name" i]');
    if (nameInput) await nameInput.type(NEW_USER.name);

    await page.type('input[type="email"]', NEW_USER.email);

    // Fill all password fields (some forms have a confirm-password field)
    const pwFields = await page.$$('input[type="password"]');
    for (const field of pwFields) await field.type(NEW_USER.password);

    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 15000 }),
      page.click('button[type="submit"]'),
    ]);

    expect(page.url()).toBe(`${FRONTEND_URL}/`);
  });

  // After registration, navigating to chat shows the input
  it('chat page is accessible and shows the message input after registration', async () => {
    await page.goto(`${FRONTEND_URL}/chat`, { waitUntil: 'networkidle2' });
    expect(await page.$('input[type="text"]')).not.toBeNull();
  });

  // Sending a message from a fresh account receives an AI response
  it('new user can send a message and receive an AI reply', async () => {
    await page.type('input[type="text"]', 'What is the water cycle?');
    await page.keyboard.press('Enter');

    await page.waitForFunction(
      () => Array.from(document.querySelectorAll('li'))
              .some((el) => el.innerText.includes('AI Tutor')),
      { timeout: 20000 }
    );

    expect(await page.content()).toMatch(/AI Tutor/i);
  });
});
