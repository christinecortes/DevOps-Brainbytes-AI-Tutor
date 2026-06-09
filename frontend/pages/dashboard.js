import { useEffect, useState } from 'react';
import Link from 'next/link';
import { dashboardApi, loadPrefs } from '../lib/api';
import useRequireAuth from '../lib/useRequireAuth';

export default function DashboardPage() {
  const { ready, user } = useRequireAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ready) return;
    dashboardApi
      .stats()
      .then(setStats)
      .catch((e) => {
        const msg = e.response?.data?.message || 'Failed to load dashboard.';
        setError(msg);
      });
  }, [ready]);

  if (!ready) return null;
  if (error) return <div className="banner banner-danger">{error}</div>;
  if (!stats) return <p style={{ color: '#6b7280' }}>Loading your dashboard...</p>;

  const prefs = loadPrefs();
  const { kpis, weekly, subjectCounts, sentimentCounts } = stats;

  const insight = buildInsight({ kpis, weekly, sentimentCounts, prefs });

  // Goal progress: real minutes studied today / user's chosen target.
  // kpis.minutesStudiedToday comes from the server (real timestamps).
  const minsToday = kpis.minutesStudiedToday || 0;
  const goalPct =
    prefs.dailyMinutesGoal > 0
      ? Math.min(100, Math.round((minsToday / prefs.dailyMinutesGoal) * 100))
      : 0;

  return (
    <div>
      <h1 className="page-title">Dashboard</h1>
      <p className="page-subtitle">
        Here&apos;s how your learning is going{user && user.name ? ', ' + user.name : ''}.
      </p>

      {/* ===== Today's goal ===== */}
      <div className="card" style={{ marginBottom: 18 }}>
        <h3>&#127919; Today&apos;s goal</h3>
        {prefs.studyGoals && (
          <p style={{ color: '#4b5563', fontStyle: 'italic', margin: '0 0 12px 0' }}>
            &ldquo;{prefs.studyGoals}&rdquo;
          </p>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div className="bar-row-track" style={{ height: 14 }}>
              <div className="bar-row-fill" style={{ width: goalPct + '%' }} />
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: 6,
                fontSize: 13,
                color: '#6b7280',
              }}
            >
              <span>{minsToday} min studied today</span>
              <span>Goal: {prefs.dailyMinutesGoal} min</span>
            </div>
          </div>
          <Link href="/chat">
            <a className="btn btn-sm">Continue chatting &#8594;</a>
          </Link>
        </div>
      </div>

      {/* ===== KPI tiles ===== */}
      <div className="kpi-grid">
        <KPI
          icon="&#128172;"
          label="Questions asked"
          value={kpis.totalQuestions}
          sub={
            kpis.totalQuestions === 0
              ? 'Start chatting to fill this in'
              : kpis.sessions + ' session' + (kpis.sessions === 1 ? '' : 's')
          }
        />
        <KPI
          icon="&#127942;"
          label="Favorite subject"
          value={kpis.favoriteSubject}
          sub={
            kpis.favoriteSubject === 'None yet'
              ? 'Ask a few questions first'
              : kpis.favoriteCount + ' questions'
          }
          flavor="success"
        />
        <KPI
          icon="&#128293;"
          label="Streak"
          value={kpis.streak + ' ' + (kpis.streak === 1 ? 'day' : 'days')}
          sub={
            kpis.streak >= 3
              ? "You're on fire!"
              : kpis.streak === 0
                ? 'Start one today'
                : 'Keep it going'
          }
          flavor="warn"
        />
        <KPI
          icon="&#128218;"
          label="Topics explored"
          value={kpis.topicsExplored}
          sub="Unique question subjects"
          flavor="info"
        />
      </div>

      {/* ===== Insight ===== */}
      <div className="card" style={{ marginBottom: 18 }}>
        <h3>&#128161; Insight</h3>
        <div className="banner banner-info" style={{ margin: 0 }}>
          {insight}
        </div>
      </div>

      {/* ===== Weekly chart + Subject breakdown ===== */}
      <div className="card-grid" style={{ marginBottom: 18 }}>
        <div className="card" style={{ margin: 0 }}>
          <h3>&#128197; Last 7 days</h3>
          <p style={{ color: '#6b7280', fontSize: 13, margin: '0 0 12px 0' }}>
            Questions asked each day.
          </p>
          <WeeklyChart days={weekly} />
        </div>

        <div className="card" style={{ margin: 0 }}>
          <h3>&#129517; Subject breakdown</h3>
          {Object.keys(subjectCounts).length === 0 ? (
            <p style={{ color: '#6b7280', fontSize: 14, margin: 0 }}>
              Ask a few questions and they&apos;ll be sorted by subject here.
            </p>
          ) : (
            <SubjectBars counts={subjectCounts} />
          )}
        </div>
      </div>

      {/* ===== Sentiment ===== */}
      {kpis.totalQuestions > 0 && (
        <div className="card">
          <h3>&#128522; How studying feels</h3>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <SentimentTile
              label="Positive"
              count={sentimentCounts.Positive || 0}
              emoji="&#128522;"
              color="#10b981"
            />
            <SentimentTile
              label="Neutral"
              count={sentimentCounts.Neutral || 0}
              emoji="&#128528;"
              color="#9ca3af"
            />
            <SentimentTile
              label="Confused"
              count={sentimentCounts.Confused || 0}
              emoji="&#129300;"
              color="#3b82f6"
            />
            <SentimentTile
              label="Frustrated"
              count={sentimentCounts.Frustrated || 0}
              emoji="&#128543;"
              color="#f59e0b"
            />
          </div>
          {((sentimentCounts.Confused || 0) > 2 || (sentimentCounts.Frustrated || 0) > 1) && (
            <p style={{ marginTop: 12, color: '#6b7280', fontSize: 14 }}>
              Looks like you&apos;ve hit some tough spots recently — totally normal! Try breaking
              the hard question into smaller pieces, or take a short break.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* ================================================================
 *  Insight rules — pick the most relevant message from a small pool
 * ============================================================== */
function buildInsight({ kpis, weekly, sentimentCounts, prefs: _prefs }) {
  if (kpis.totalQuestions === 0) {
    return "You haven't asked any questions yet. Head over to the Chat page and try one!";
  }
  if (kpis.streak >= 5) {
    return (
      '\uD83D\uDD25 A ' +
      kpis.streak +
      '-day streak! Consistency is the #1 study habit — keep it going.'
    );
  }
  const totalThisWeek = weekly.reduce((s, d) => s + d.count, 0);
  if (totalThisWeek === 0 && kpis.totalQuestions > 0) {
    return "It's been a quiet week. Even one quick question gets your streak going again.";
  }
  if ((sentimentCounts.Confused || 0) > 3) {
    return "You've had a lot of 'I don't get it' moments lately. Try asking the same thing in a different way, or break it into a simpler sub-question.";
  }
  if (kpis.favoriteSubject !== 'None yet') {
    if (totalThisWeek >= 7) {
      return (
        "Great pace this week! You're focusing on " +
        kpis.favoriteSubject +
        '. Try sprinkling in another subject to broaden your knowledge.'
      );
    }
    return (
      "You've been focusing on " +
      kpis.favoriteSubject +
      '. A few questions on another subject this week would round things out.'
    );
  }
  return 'Nice start! Ask a few more questions to unlock personalized insights.';
}

/* ================================================================
 *  Sub-components
 * ============================================================== */
function KPI({ icon, label, value, sub, flavor }) {
  return (
    <div className={'kpi-card' + (flavor ? ' kpi-' + flavor : '')}>
      <span className="kpi-icon">{icon}</span>
      <p className="kpi-label">{label}</p>
      <p className="kpi-value">{value}</p>
      {sub && <p className="kpi-sub">{sub}</p>}
    </div>
  );
}

function WeeklyChart({ days }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <>
      <div className="weekly-grid">
        {days.map((d) => (
          <div
            key={d.key}
            className={'weekly-bar' + (d.count > 0 ? ' active' : '')}
            style={{ height: Math.max(8, (d.count / max) * 100) + '%' }}
            title={d.label + ': ' + d.count + ' question' + (d.count === 1 ? '' : 's')}
          />
        ))}
      </div>
      <div className="weekly-labels">
        {days.map((d) => (
          <span key={d.key}>{d.label}</span>
        ))}
      </div>
    </>
  );
}

function SubjectBars({ counts }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return (
    <div style={{ marginTop: 4 }}>
      {sorted.map(([subject, count]) => (
        <div key={subject} className="bar-row">
          <span className="bar-row-label">
            <span className={'badge badge-' + subject}>{subject}</span>
          </span>
          <div className="bar-row-track">
            <div className="bar-row-fill" style={{ width: (count / total) * 100 + '%' }} />
          </div>
          <span className="bar-row-value">{count}</span>
        </div>
      ))}
    </div>
  );
}

function SentimentTile({ label, count, emoji, color }) {
  return (
    <div
      style={{
        flex: '1 1 120px',
        background: '#fafafa',
        border: '1px solid #f3f4f6',
        borderRadius: 12,
        padding: '12px 14px',
      }}
    >
      <div style={{ fontSize: 22 }}>{emoji}</div>
      <div style={{ fontSize: 12, color: '#6b7280', textTransform: 'uppercase', marginTop: 4 }}>
        {label}
      </div>
      <div style={{ fontSize: 22, fontWeight: 600, color }}>{count}</div>
    </div>
  );
}
