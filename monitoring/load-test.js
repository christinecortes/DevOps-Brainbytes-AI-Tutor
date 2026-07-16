// load-test.js — a k6 load test for the BrainBytes API (https://k6.io/)
//
// What this does: pretends to be up to 100 students using BrainBytes at the
// same time, so we can see how the backend holds up under real load.
//
// How to run it — see docs/performance.md for the exact commands (Docker is
// the easiest way, no local k6 install needed). You can point it at a
// different target with -e BASE_URL=https://brainbytes-ai.up.railway.app
//
// One shared test account is used for the whole test (created automatically
// below in setup()) instead of a separate account per fake user — see the
// comment on setup() for why that matters, not just for convenience.

import http from 'k6/http';
import { sleep, check } from 'k6';

export const options = {
  stages: [
    { duration: '2m', target: 10 }, // Ramp up to 10 users
    { duration: '5m', target: 10 }, // Stay at 10 users
    { duration: '2m', target: 50 }, // Ramp up to 50 users
    { duration: '5m', target: 50 }, // Stay at 50 users
    { duration: '2m', target: 100 }, // Ramp up to 100 users
    { duration: '5m', target: 100 }, // Stay at 100 users
    { duration: '5m', target: 0 }, // Ramp down to 0 users
  ],
  thresholds: {
    // Fail the test if 95% of requests aren't faster than 2 seconds.
    // Same 2-second number as the Slow P95 Response Time alert in
    // monitoring/alerts.md, so "healthy" means the same thing in both places.
    http_req_duration: ['p(95)<2000'],
    // Fail the test if more than 5% of all requests fail.
    // (Different measurement than the High Error Rate alert in alerts.md —
    // that one tracks errors per second, this tracks percent failed overall.)
    http_req_failed: ['rate<0.05'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';

const TEST_USER = {
  name: 'Load Test User',
  email: 'test@test.com',
  password: 'Password123!',
};

const SAMPLE_QUESTIONS = [
  'What is a fraction?',
  'What is the pythagorean theorem?',
  'What is photosynthesis?',
  'What caused World War 1?',
  'What is a variable?',
  'What is gravity?',
];

// Runs ONCE before the test starts (not once per fake user). It creates the
// test account and logs in, then hands that same login token to every
// simulated user below.
//
// Why every user shares one login instead of logging in themselves: all
// 100 fake users run from the same computer, so to the backend they all
// look like they're coming from the same IP address. And login is capped
// at 10 attempts per 15 minutes per IP (see rateLimiter.middleware.js) to
// stop password guessing. If every fake user tried to log in separately,
// we'd hit that cap almost instantly and the test would just be testing
// the login limiter instead of what we actually want to measure: how the
// chat/AI side of the app holds up under load.
export function setup() {
  http.post(`${BASE_URL}/api/auth/register`, JSON.stringify(TEST_USER), {
    headers: { 'Content-Type': 'application/json' },
    // If the account already exists from a previous run, this returns 400 —
    // that's expected, not a failure, so we tell k6 not to count it as one.
    responseCallback: http.expectedStatuses(201, 400),
  });

  const loginRes = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: TEST_USER.email, password: TEST_USER.password }),
    { headers: { 'Content-Type': 'application/json' } }
  );

  check(loginRes, { 'setup login succeeded': (r) => r.status === 200 });

  return { token: loginRes.json('token') };
}

// This is what each simulated user actually does, over and over, for the
// whole test: ask 3-5 questions in one tutoring session (pausing between
// each like a real person reading the answer), then leave for a bit before
// starting another session. Uses the one shared login token from setup()
// above instead of logging in itself.
export default function (data) {
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${data.token}`,
  };

  let sessionId = null;
  const questionCount = Math.floor(Math.random() * 3) + 3; // 3-5 questions

  for (let i = 0; i < questionCount; i++) {
    const question = SAMPLE_QUESTIONS[Math.floor(Math.random() * SAMPLE_QUESTIONS.length)];

    const res = http.post(
      `${BASE_URL}/api/chat/send`,
      JSON.stringify({ text: question, sessionId }),
      { headers }
    );

    check(res, {
      'question answered': (r) => r.status === 201,
      'response time OK': (r) => r.timings.duration < 2000,
    });

    sessionId = res.json('sessionId');
    sleep(Math.random() * 5 + 3); // 3-8 second think time
  }

  sleep(Math.random() * 10 + 5); // 5-15 seconds between sessions
}
