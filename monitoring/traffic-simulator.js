// Sends fake traffic to the backend so Grafana panels show real data during demos
const http = require('http');

const BASE = 'http://localhost:3001';
let token = null; // stores the login token so protected routes can be called

// Makes an HTTP request to the backend and returns the status code and response body
function request(method, path, body) {
  return new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
    };
    const req = http.request(BASE + path, { method, headers }, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
        catch { resolve({ status: res.statusCode }); }
      });
    });
    req.on('error', () => resolve({ status: 0 }));
    if (data) req.write(data);
    req.end();
  });
}

// Logs in with a test account so the simulator can access protected endpoints
async function login() {
  const res = await request('POST', '/api/auth/login', {
    email: 'test@test.com', password: 'Password123!'
  });
  if (res.body?.token) { token = res.body.token; console.log('Logged in'); }
  else console.log('Login failed (no test user) — hitting public endpoints only');
}

// Sample questions used to drive /api/chat/send, cycled to populate the AI & UX metrics
const SAMPLE_QUESTIONS = [
  'What is a fraction?',
  'What is the pythagorean theorem?',
  'What is photosynthesis?',
  'What caused World War 1?',
  'What is a variable?',
  'What is gravity?',
];

let currentSessionId = null;
let questionsAskedInSession = 0;

// Sends one chat message, starting a new session every ~4 questions
// so brainbytes_tutoring_sessions_total, brainbytes_active_sessions and
// brainbytes_daily_active_users all get real data, not just request counts
async function askQuestion() {
  if (!currentSessionId || questionsAskedInSession >= 4) {
    currentSessionId = null;
    questionsAskedInSession = 0;
  }

  const text = SAMPLE_QUESTIONS[Math.floor(Math.random() * SAMPLE_QUESTIONS.length)];
  const res = await request('POST', '/api/chat/send', {
    text,
    sessionId: currentSessionId,
  });

  if (res.body?.sessionId) {
    currentSessionId = res.body.sessionId;
    questionsAskedInSession++;
  }
}

// Hits multiple endpoints every 2 seconds to generate traffic across all Grafana panels
async function runTraffic() {
  await login();
  let count = 0;
  setInterval(async () => {
    count++;
    await request('GET', '/api/health');
    if (token) await request('GET', '/api/dashboard/stats');
    if (token) await request('GET', '/api/chat/sessions');
    if (token) await askQuestion();
    if (count % 10 === 0) await request('GET', '/api/nonexistent'); // triggers a 404 every 10 ticks to populate the 4xx panel
    console.log(`Tick ${count} done`);
  }, 2000);
}

console.log('Starting traffic simulation (Ctrl+C to stop)...');
runTraffic();