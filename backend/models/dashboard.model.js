/**
 * This is not a Mongoose schema. It's a data-access layer that
 * computes dashboard statistics by querying the Message and Session
 * collections, all scoped to a single user. Putting it in its own file
 * keeps the controller thin and makes the aggregation logic easy to
 * test in isolation.
 */

const Message = require('./message.model.js');
const Session = require('./session.model.js');

const IDLE_THRESHOLD_MIN = 5; // gaps longer than this don't count
const SINGLE_MESSAGE_MIN = 0.5; // a lone message counts as 30 seconds

function dayKey(d) {
  const dt = new Date(d);
  return (
    dt.getUTCFullYear() +
    '-' +
    String(dt.getUTCMonth() + 1).padStart(2, '0') +
    '-' +
    String(dt.getUTCDate()).padStart(2, '0')
  );
}

// Build 7 day-bucket objects ending today (UTC), oldest first
function buildWeekBuckets() {
  const buckets = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    buckets.push({
      key: dayKey(d),
      label: d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
      count: 0,
    });
  }
  return buckets;
}

// Compute "minutes studied" from a sorted list of user message dates
function computeMinutes(userMsgs, filterDayKey) {
  if (!userMsgs.length) return 0;

  // Filter first if a specific day requested
  const list = filterDayKey
    ? userMsgs.filter((m) => dayKey(m.createdAt) === filterDayKey)
    : userMsgs;

  if (list.length === 0) return 0;
  if (list.length === 1) return SINGLE_MESSAGE_MIN;

  let totalMs = 0;
  for (let i = 1; i < list.length; i++) {
    const gap = list[i].createdAt - list[i - 1].createdAt;
    const gapMin = gap / 60000;
    if (gapMin <= IDLE_THRESHOLD_MIN) {
      totalMs += gap;
    }
    // Else: the user was away; don't count this gap.
  }

  // Add SINGLE_MESSAGE_MIN to represent the "tail" — time spent
  // on the very last message that we can't otherwise measure.
  const minutes = totalMs / 60000 + SINGLE_MESSAGE_MIN;
  return Math.round(minutes * 10) / 10; // 1 decimal place
}

// Calculate consecutive-day streak ending today (UTC)
function computeStreak(userMsgs) {
  if (!userMsgs.length) return 0;
  const activeDays = new Set(userMsgs.map((m) => dayKey(m.createdAt)));

  let streak = 0;
  const cursor = new Date();
  while (activeDays.has(dayKey(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

// GET STATS FOR USER
const getStatsForUser = async (userId) => {
  // Fetch this user's messages (sorted oldest to newest)
  const messages = await Message.find({ userId }).sort({ createdAt: 1 }).lean();

  // Count sessions for this user
  const sessionCount = await Session.countDocuments({ userId });

  // Split into user vs. ai messages
  const userMsgs = messages.filter((m) => m.sender === 'user');
  const aiMsgs = messages.filter((m) => m.sender === 'ai');

  // Subject distribution (from AI replies, where the category is set)
  const subjectCounts = {};
  for (const m of aiMsgs) {
    const cat = m.category || 'General';
    subjectCounts[cat] = (subjectCounts[cat] || 0) + 1;
  }

  // Favorite subject
  let favoriteSubject = 'None yet';
  let favoriteCount = 0;
  for (const [sub, cnt] of Object.entries(subjectCounts)) {
    if (cnt > favoriteCount) {
      favoriteSubject = sub;
      favoriteCount = cnt;
    }
  }

  // Sentiment distribution (from AI replies)
  const sentimentCounts = {};
  for (const m of aiMsgs) {
    const s = m.sentiment || 'Neutral';
    sentimentCounts[s] = (sentimentCounts[s] || 0) + 1;
  }

  // Weekly activity
  const weekly = buildWeekBuckets();
  for (const m of userMsgs) {
    const k = dayKey(m.createdAt);
    const b = weekly.find((x) => x.key === k);
    if (b) b.count += 1;
  }

  // Minutes studied today + total
  const todayKey = dayKey(new Date());
  const minutesStudiedToday = computeMinutes(userMsgs, todayKey);
  const minutesStudiedTotal = computeMinutes(userMsgs);

  // Streak
  const streak = computeStreak(userMsgs);

  return {
    kpis: {
      totalQuestions: userMsgs.length,
      sessions: sessionCount,
      favoriteSubject,
      favoriteCount,
      streak,
      topicsExplored: Object.keys(subjectCounts).length,
      minutesStudiedToday,
      minutesStudiedTotal,
    },
    weekly,
    subjectCounts,
    sentimentCounts,
  };
};

module.exports = {
  getStatsForUser,
  // Exposed for unit tests
  _internals: { computeMinutes, computeStreak, dayKey },
};
