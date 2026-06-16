// Shared Playwright utilities: create a test user via API and log in through the UI.
const fetch = require('node-fetch');

const APP_URL = process.env.APP_URL || 'http://localhost:3000';
const API_URL = process.env.API_URL || 'http://localhost:3001';

// Register a unique test user via the backend API and return credentials + token.
// Faster than the UI registration flow; lets auth-dependent tests focus on what they test.
async function createTestUser(overrides = {}) {
  const email = `e2e_${Date.now()}@test.com`;
  const user = { name: 'E2E Tester', email, password: 'Password123!', ...overrides };

  const res = await fetch(`${API_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(user),
  });
  const data = await res.json();
  return { ...user, token: data.token, userId: data.user?.id };
}

// Fill the login form and wait for the redirect to the home page.
async function loginViaUI(page, email, password) {
  await page.goto('/login');
  await page.waitForSelector('input[type="email"]', { state: 'visible' });
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await Promise.all([
    page.waitForURL('**/', { timeout: 15000 }),
    page.click('button[type="submit"]'),
  ]);
}

module.exports = { createTestUser, loginViaUI, APP_URL, API_URL };
