// Tests the localStorage utility functions in lib/api.js
// no mocks needed, jsdom provides localStorage.
import { loadAuth, saveAuth, clearUserData, isAuthed, loadPrefs, savePrefs } from '../../lib/api';

beforeEach(() => localStorage.clear());

describe('saveAuth / loadAuth', () => {
  // Empty storage returns null for both fields
  it('returns null token and user when nothing is stored', () => {
    const { token, user } = loadAuth();
    expect(token).toBeNull();
    expect(user).toBeNull();
  });

  // Saved values are read back correctly with the user object deserialized
  it('persists token and user object to localStorage and reads them back', () => {
    saveAuth('my-token', { name: 'Maria', email: 'maria@test.com' });
    const { token, user } = loadAuth();
    expect(token).toBe('my-token');
    expect(user).toEqual({ name: 'Maria', email: 'maria@test.com' });
  });
});

describe('isAuthed', () => {
  // No token in storage means unauthenticated
  it('returns false when there is no stored token', () => {
    expect(isAuthed()).toBe(false);
  });

  // A stored token means the user is authenticated
  it('returns true when a token has been saved', () => {
    saveAuth('tok', { name: 'Test' });
    expect(isAuthed()).toBe(true);
  });
});

describe('clearUserData', () => {
  // All bb_* keys are wiped; unrelated keys are left intact
  it('removes all bb_* keys without touching other localStorage entries', () => {
    saveAuth('tok', { name: 'Test' });
    localStorage.setItem('other_key', 'keep-me');
    clearUserData();
    expect(localStorage.getItem('bb_token')).toBeNull();
    expect(localStorage.getItem('bb_user')).toBeNull();
    expect(localStorage.getItem('other_key')).toBe('keep-me');
  });
});

describe('loadPrefs / savePrefs', () => {
  // Default prefs are returned when nothing has been saved for the current user
  it('returns defaults when no prefs are stored', () => {
    const prefs = loadPrefs();
    expect(prefs.avatarEmoji).toBe('🦊');
    expect(prefs.theme).toBe('light');
    expect(prefs.dailyMinutesGoal).toBe(30);
  });

  // Saved prefs are merged with defaults so any missing fields are filled in
  it('merges saved prefs with defaults, keeping unsaved fields at their default values', () => {
    saveAuth('tok', { _id: 'user1', name: 'Test' });
    savePrefs({ avatarEmoji: '🐶' });
    const prefs = loadPrefs();
    expect(prefs.avatarEmoji).toBe('🐶');
    expect(prefs.theme).toBe('light');
  });

  // Corrupt JSON in storage falls back to defaults without throwing
  it('returns defaults silently when stored prefs JSON is corrupt', () => {
    saveAuth('tok', { _id: 'user1', name: 'Test' });
    localStorage.setItem('bb_prefs:user1', 'not-valid-json{{{');
    const prefs = loadPrefs();
    expect(prefs.avatarEmoji).toBe('🦊');
  });
});
