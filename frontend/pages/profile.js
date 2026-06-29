/*
 *   1. Identity card     -- avatar emoji picker, display name
 *   2. Study goals       -- daily-minutes target + free-text goal
 *   3. Account info      -- email (read-only) + change password notice (soon?)
 *   4. Danger zone       -- log out
 *
 * Where the data lives (will revise soon so that the avatar, grade level, and goals will also be persisted):
 *   - name, email, preferredSubjects -> backend (/api/users/profile)
 *   - avatarEmoji, gradeLevel, dailyMinutesGoal, studyGoals -> browser localStorage (frontend-only personalization)
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { userApi, authApi, loadPrefs, savePrefs, loadAuth } from '../lib/api';
import useRequireAuth from '../lib/useRequireAuth';

const AVATAR_CHOICES = ['🦊', '🐱', '🐼', '🐧', '🦉', '🐨', '🦁', '🐯', '🐸', '🦄', '🐙'];
const MINUTE_GOALS = [15, 30, 45, 60, 90];

export default function ProfilePage() {
  const { ready } = useRequireAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [preferredSubjects, setPS] = useState([]);
  const [avatarEmoji, setAvatar] = useState('🦊');
  const [gradeLevel, setGrade] = useState('College');
  const [dailyMinutesGoal, setMins] = useState(30);
  const [studyGoals, setStudyGoals] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!ready) return;
    (async () => {
      try {
        const res = await userApi.getProfile();
        const user = res.user || {};
        setName(user.name || '');
        setEmail(user.email || '');
        setPS(user.preferredSubjects || []);

        const avatar = user.avatarEmoji || '🦊';
        const mins = user.dailyMinutesGoal ?? 30;
        const goals = user.studyGoals || '';
        setAvatar(avatar);
        setMins(mins);
        setStudyGoals(goals);

        const prefs = loadPrefs();
        setGrade(prefs.gradeLevel);

        savePrefs({
          avatarEmoji: avatar,
          gradeLevel: prefs.gradeLevel,
          dailyMinutesGoal: mins,
          studyGoals: goals,
        });
      } catch (err) {
        setErrorMsg('Could not load your profile. Please refresh.');
      } finally {
        setLoading(false);
      }
    })();
  }, [ready]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    const delay = new Promise((resolve) => setTimeout(resolve, 2000));
    try {
      await userApi.updateProfile({
        name,
        preferredSubjects,
        avatarEmoji,
        dailyMinutesGoal,
        studyGoals,
      });
      await delay;

      savePrefs({ avatarEmoji, gradeLevel, dailyMinutesGoal, studyGoals });

      // Update the cached user (for navbar greeting, etc.)
      const { user } = loadAuth();
      if (user) {
        const merged = { ...user, name, preferredSubjects };
        localStorage.setItem('bb_user', JSON.stringify(merged));
      }

      // Notify Navbar (same tab) that prefs changed so avatar
      // updates immediately without requiring a page navigation
      window.dispatchEvent(new Event('bb_prefs_updated'));

      setSavedAt(new Date());
      setTimeout(() => setSavedAt(null), 2500);
    } catch (err) {
      await delay;
      const msg = err.response?.data?.message || 'Could not save your preferences.';
      setErrorMsg(msg);
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    if (!window.confirm('Log out of BrainBytes?')) return;
    authApi.logout();
    router.push('/login');
  }

  if (!ready || loading) {
    return <p style={{ color: '#6b7280' }}>Loading your profile…</p>;
  }

  return (
    <div>
      <h1 className="page-title">Your preferences</h1>
      <p className="page-subtitle">
        Make BrainBytes feel like yours. These settings shape your dashboard, greetings, and
        recommendations.
      </p>

      {savedAt && (
        <div className="banner banner-success">✅ Saved! Your preferences are up to date.</div>
      )}
      {errorMsg && <div className="banner banner-danger">{errorMsg}</div>}

      <form onSubmit={handleSave}>
        <div className="card">
          <h3>Identity</h3>

          {/* Big avatar preview */}
          <div style={styles.identityRow}>
            <div style={styles.avatarBig}>{avatarEmoji}</div>
            <div style={{ flex: 1 }}>
              <div className="form-row">
                <label className="label" htmlFor="name">
                  Display name
                </label>
                <input
                  id="name"
                  className="input"
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Avatar emoji picker */}
          <label className="label" style={{ marginTop: 6 }}>
            Choose your avatar
          </label>
          <span className="label-hint">Pick whatever fits your vibe.</span>
          <div style={styles.avatarGrid}>
            {AVATAR_CHOICES.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setAvatar(e)}
                className={`chip ${avatarEmoji === e ? 'active' : ''}`}
                style={styles.avatarChip}
                aria-label={`Pick ${e}`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        {/* Study goals */}
        <div className="card">
          <h3>Study goals</h3>

          <div className="form-row">
            <label className="label">Daily study target</label>
            <span className="label-hint">A bite-sized goal you can actually hit.</span>
            <div className="chip-group">
              {MINUTE_GOALS.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`chip ${dailyMinutesGoal === m ? 'active' : ''}`}
                  onClick={() => setMins(m)}
                >
                  {m} min
                </button>
              ))}
            </div>
          </div>

          <div className="form-row">
            <label className="label" htmlFor="goals">
              What do you want to achieve?
            </label>
            <span className="label-hint">
              A short note to yourself. Shows up on your dashboard.
            </span>
            <textarea
              id="goals"
              className="textarea"
              value={studyGoals}
              onChange={(e) => setStudyGoals(e.target.value)}
              placeholder="e.g. Pass my Algebra midterms and finally understand photosynthesis."
              maxLength={240}
            />
            <div style={{ textAlign: 'right', fontSize: 12, color: '#9ca3af', marginTop: 4 }}>
              {studyGoals.length}/240
            </div>
          </div>
        </div>

        {/* Account info */}
        <div className="card">
          <h3>Account</h3>
          <div className="form-row">
            <label className="label">Email</label>
            <input
              className="input"
              type="email"
              value={email}
              disabled
              style={{ background: '#f9fafb', color: '#6b7280' }}
            />
            <span className="label-hint" style={{ marginTop: 6 }}>
              Your sign-in email can&apos;t be modified.
            </span>
          </div>
        </div>

        {/* Save button + cancel */}
        <div style={styles.saveBar}>
          <button
            type="submit"
            className="btn"
            disabled={saving}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 160 }}
          >
            {saving ? (
              <>
                <span className="btn-spinner" />
                Saving…
              </>
            ) : (
              <>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ flexShrink: 0 }}
                >
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                  <polyline points="17 21 17 13 7 13 7 21" />
                  <polyline points="7 3 7 8 15 8" />
                </svg>
                Save preferences
              </>
            )}
          </button>
        </div>
      </form>

      {/* Danger zone */}
      <div className="card" style={{ marginTop: 24, borderTop: '3px solid #fee2e2' }}>
        <h3 style={{ color: '#991b1b' }}>Danger zone</h3>
        <p style={{ color: '#6b7280', fontSize: 14, margin: '0 0 14px 0' }}>
          Logging out will sign you out of BrainBytes on this device.
        </p>
        <button onClick={handleLogout} className="btn btn-danger" style={styles.logoutBtn}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ flexShrink: 0 }}
          >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          Log out
        </button>
      </div>
    </div>
  );
}

const styles = {
  identityRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 18,
    marginBottom: 14,
  },
  avatarBig: {
    width: 84,
    height: 84,
    fontSize: 44,
    background: '#eef2ff',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  avatarChip: {
    fontSize: 26,
    width: 56,
    height: 56,
    padding: 0,
    borderRadius: 12,
    justifyContent: 'center',
  },
  logoutBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    fontSize: 15,
    padding: '10px 22px',
  },
  saveBar: {
    position: 'sticky',
    bottom: 12,
    background: 'rgb(238, 242, 255)',
    backdropFilter: 'blur(6px)',
    padding: '12px',
    borderRadius: 12,
    boxShadow: '0 -2px 8px rgba(17, 24, 39, 0.04)',
    display: 'flex',
    justifyContent: 'flex-end',
    margin: '8px 0 0 0',
  },
};
