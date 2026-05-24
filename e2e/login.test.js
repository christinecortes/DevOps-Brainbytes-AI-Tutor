// E2E tests for the full login workflow:
// landing page visibility → login form renders → successful login redirect →
// error shown on bad credentials.
const { launchBrowser, newPage, createTestUser, loginViaUI, FRONTEND_URL } = require('./helpers/browser');

let browser;
let page;
let user;

beforeAll(async () => {
  browser = await launchBrowser();
  page    = await newPage(browser);
  // Create the test account via API so the UI test can focus on login only
  user = await createTestUser();
});

afterAll(async () => {
  await browser.close();
});

describe('Login workflow', () => {
  // Landing page loads with the app brand visible
  it('landing page loads and shows the BrainBytes name', async () => {
    await page.goto(FRONTEND_URL, { waitUntil: 'networkidle2' });
    const content = await page.content();
    expect(content).toMatch(/brainbytes/i);
  });

  // Login page has email and password inputs
  it('login page renders an email input and a password input', async () => {
    await page.goto(`${FRONTEND_URL}/login`, { waitUntil: 'networkidle2' });
    expect(await page.$('input[type="email"]')).not.toBeNull();
    expect(await page.$('input[type="password"]')).not.toBeNull();
  });

  // Submit button is present
  it('login page has a submit button', async () => {
    await page.goto(`${FRONTEND_URL}/login`, { waitUntil: 'networkidle2' });
    expect(await page.$('button[type="submit"]')).not.toBeNull();
  });

  // Valid credentials redirect to home
  it('redirects to the home page after a successful login', async () => {
    await loginViaUI(page, user.email, user.password);
    expect(page.url()).toBe(`${FRONTEND_URL}/`);
  });

  // Wrong password shows an error
  it('shows an error message when credentials are invalid', async () => {
    await page.goto(`${FRONTEND_URL}/login`, { waitUntil: 'networkidle2' });
    await page.type('input[type="email"]', user.email);
    await page.type('input[type="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');

    // Wait for an error indicator to appear in the DOM
    await page.waitForFunction(
      () => document.body.innerText.match(/invalid|incorrect|error|wrong/i),
      { timeout: 8000 }
    );

    const content = await page.content();
    expect(content).toMatch(/invalid|incorrect|error|wrong/i);
  });
});
