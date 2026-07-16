const client = require('prom-client');

const register = new client.Registry();

client.collectDefaultMetrics({ register });

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.05, 0.1, 0.3, 0.5, 1, 2, 5],
  registers: [register],
});

const httpRequestTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

const aiResponseDuration = new client.Histogram({
  name: 'brainbytes_ai_response_time_seconds',
  help: 'Time taken to generate a tutoring response (knowledge base or Groq)',
  buckets: [0.1, 0.3, 0.5, 1, 2, 3, 5, 8],
  registers: [register],
});

const questionsTotal = new client.Counter({
  name: 'brainbytes_questions_total',
  help: 'Total number of questions sent by users',
  registers: [register],
});

const tutoringSessionsTotal = new client.Counter({
  name: 'brainbytes_tutoring_sessions_total',
  help: 'Total number of new tutoring sessions created',
  registers: [register],
});

// Session is required lazily inside the collect() callbacks (not at module load)
// to avoid establishing a hard import-order dependency between metrics.js and the model.
const activeSessions = new client.Gauge({
  name: 'brainbytes_active_sessions',
  help: 'Number of sessions with activity in the last 5 minutes',
  registers: [register],
  async collect() {
    const Session = require('./models/session.model.js');
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const count = await Session.countDocuments({ lastActivity: { $gte: fiveMinutesAgo } });
    this.set(count);
  },
});

const dailyActiveUsers = new client.Gauge({
  name: 'brainbytes_daily_active_users',
  help: 'Number of distinct users with session activity in the last 24 hours',
  registers: [register],
  async collect() {
    const Session = require('./models/session.model.js');
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const userIds = await Session.distinct('userId', { lastActivity: { $gte: oneDayAgo } });
    this.set(userIds.filter(Boolean).length);
  },
});

module.exports = {
  register,
  httpRequestDuration,
  httpRequestTotal,
  aiResponseDuration,
  questionsTotal,
  tutoringSessionsTotal,
  activeSessions,
  dailyActiveUsers,
};
