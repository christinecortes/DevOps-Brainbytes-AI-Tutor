import Link from 'next/link';
import { useEffect, useState } from 'react';
import { loadAuth, loadPrefs } from '../lib/api';

export default function Home() {
  const [state, setState] = useState({ user: null, prefs: null, ready: false });

  useEffect(() => {
    const { user } = loadAuth();
    const prefs    = loadPrefs();
    setState({ user, prefs, ready: true });
  }, []);

  if (!state.ready) return null;
  return state.user ? <SignedInHome user={state.user} prefs={state.prefs} />
                    : <SignedOutHome />;
}

// Signed-in version
function SignedInHome({ user, prefs }) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div>
      <section style={styles.heroSmall}>
        <div style={{ fontSize: 44 }}>{prefs?.avatarEmoji || '🦊'}</div>
        <h1 style={styles.heroTitle}>{greeting}, {user.name}!</h1>
        <p style={styles.heroSub}>What would you like to learn today?</p>
      </section>

      <section className="card-grid" style={{ marginBottom: 20 }}>
        <Link href="/chat">
          <a className="card" style={styles.actionCard}>
            <div style={styles.actionIcon}>💬</div>
            <h3 style={{ marginBottom: 4 }}>Start a chat</h3>
            <p style={styles.actionText}>Ask any question — math, science, history, or general.</p>
          </a>
        </Link>
        <Link href="/dashboard">
          <a className="card" style={styles.actionCard}>
            <div style={styles.actionIcon}>📈</div>
            <h3 style={{ marginBottom: 4 }}>See your progress</h3>
            <p style={styles.actionText}>KPIs, weekly activity, subject breakdown, and study tips.</p>
          </a>
        </Link>
        <Link href="/profile">
          <a className="card" style={styles.actionCard}>
            <div style={styles.actionIcon}>⚙️</div>
            <h3 style={{ marginBottom: 4 }}>Personalize</h3>
            <p style={styles.actionText}>Pick your avatar, subjects, and study goals.</p>
          </a>
        </Link>
      </section>

      <section className="card">
        <h3>Today's tip 💡</h3>
        <p style={{ margin: 0, color: '#4b5563', lineHeight: 1.6 }}>
          A 25-minute focused study burst followed by a 5-minute break (the Pomodoro Technique)
          is more effective than hours of distracted reading. Try one round before your next quiz!
        </p>
      </section>
    </div>
  );
}

// Signed-out version
function SignedOutHome() {
  return (
    <div>
      <section style={styles.hero}>
        <h1 style={styles.heroTitleBig}>Welcome to BrainBytes 🧠</h1>
        <p style={styles.heroLead}>
          Your friendly AI study buddy for Math, Science, and Philippine
          History. No judgment, no pressure — just ask.
        </p>
        <div style={styles.heroActions}>
          <Link href="/register"><a className="btn">Get started — it's free</a></Link>
          <Link href="/login"><a className="btn btn-secondary" style={{ marginLeft: 10 }}>I already have an account</a></Link>
        </div>
      </section>

      <section className="card-grid">
        <FeatureCard
          icon="💬"
          title="Ask anything"
          text="Type a question and get an instant, beginner-friendly explanation."
        />
        <FeatureCard
          icon="📈"
          title="Track progress"
          text="See how many questions you've asked, your favorite subject, and your study streak."
        />
        <FeatureCard
          icon="🎯"
          title="Personalize"
          text="Set your name, grade level, and the subjects you want to focus on."
        />
      </section>
    </div>
  );
}

function FeatureCard({ icon, title, text }) {
  return (
    <div className="card" style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 32, marginBottom: 6 }}>{icon}</div>
      <h3 style={{ margin: '4px 0' }}>{title}</h3>
      <p style={{ color: '#6b7280', margin: 0, fontSize: 14, lineHeight: 1.55 }}>{text}</p>
    </div>
  );
}

const styles = {
  hero: {
    textAlign: 'center',
    padding: '50px 20px 36px 20px',
    background: 'linear-gradient(135deg, #eef2ff 0%, #ffffff 100%)',
    borderRadius: 16,
    marginBottom: 24,
    boxShadow: '0 2px 8px rgba(17, 24, 39, 0.04)'
  },
  heroSmall: {
    textAlign: 'center',
    padding: '24px 20px 20px 20px',
    marginBottom: 20
  },
  heroTitleBig: { fontSize: 38, fontWeight: 600, margin: '0 0 10px 0' },
  heroTitle: { fontSize: 28, fontWeight: 600, margin: '8px 0 4px 0' },
  heroSub: { color: '#6b7280', fontSize: 15, margin: 0 },
  heroLead: {
    color: '#4b5563',
    fontSize: 16,
    maxWidth: 560,
    margin: '0 auto 22px auto',
    lineHeight: 1.6
  },
  heroActions: { display: 'flex', justifyContent: 'center', flexWrap: 'wrap' },

  actionCard: {
    display: 'block',
    textAlign: 'left',
    cursor: 'pointer',
    transition: 'transform 0.15s ease, box-shadow 0.15s ease'
  },
  actionIcon: { fontSize: 28, marginBottom: 6 },
  actionText: { color: '#6b7280', margin: 0, fontSize: 14, lineHeight: 1.5 }
};
