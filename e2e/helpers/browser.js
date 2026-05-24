// Shared Puppeteer utilities: launch a headless browser, open a page,
// and register/login a test user via the API so UI tests start authenticated.
const puppeteer = require('puppeteer');
const fetch = require('node-fetch');

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:8080';
const API_URL      = process.env.API_URL      || 'http://localhost:3001';

async function launchBrowser() {
  return puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
}

async function newPage(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  return page;
}

// Create a user via the backend API and return their credentials + token.
// Faster and more reliable than going through the registration form in the UI.
async function createTestUser(overrides = {}) {
  const email = `e2e_${Date.now()}@test.com`;
  const user = { name: 'E2E Tester', email, password: 'password123', ...overrides };

  const res = await fetch(`${API_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(user),
  });
  const data = await res.json();
  return { ...user, token: data.token, userId: data.user?.id };
}

// Log the test user in through the browser login form.
async function loginViaUI(page, email, password) {
  await page.goto(`${FRONTEND_URL}/login`, { waitUntil: 'networkidle2', timeout: 45000 })
    .catch(() => {});
  // Ensure the form is actually present before typing
  await page.waitForSelector('input[type="email"]', { visible: true, timeout: 15000 });
  await page.type('input[type="email"]', email);
  await page.type('input[type="password"]', password);
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'load', timeout: 15000 }),
    page.click('button[type="submit"]'),
  ]);
}

module.exports = { launchBrowser, newPage, createTestUser, loginViaUI, FRONTEND_URL, API_URL };
