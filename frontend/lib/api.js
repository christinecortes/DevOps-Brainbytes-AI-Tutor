import axios from 'axios';

const BASE_URL =
  (typeof window !== 'undefined' && window.__BB_API_URL__) ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:3001';

//  Storage keys
const TOKEN_KEY = 'bb_token';
const USER_KEY  = 'bb_user';
const PREFS_PREFIX = 'bb_prefs:';

// Returns every localStorage key that starts with bb_
function listBbKeys() {
  if (typeof window === 'undefined') return [];
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('bb_')) keys.push(k);
  }
  return keys;
}

// Nukes ALL bb_* keys. Called whenever the active user changes
// (login, register, logout) so accounts can't see each other's data.
export function clearUserData() {
  if (typeof window === 'undefined') return;
  for (const k of listBbKeys()) localStorage.removeItem(k);
}


//  Token + user helpers
export function saveAuth(token, user) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function loadAuth() {
  if (typeof window === 'undefined') return { token: null, user: null };
  const token = localStorage.getItem(TOKEN_KEY);
  const userStr = localStorage.getItem(USER_KEY);
  return {
    token,
    user: userStr ? JSON.parse(userStr) : null
  };
}

export function isAuthed() {
  return !!loadAuth().token;
}


//  Local preferences  (per-user)
const DEFAULT_PREFS = {
  avatarEmoji: '🦊',
  gradeLevel: 'College',
  dailyMinutesGoal: 30,
  theme: 'light',
  studyGoals: ''
};

// Build the prefs key for the currently logged-in user.
// Falls back to a stable anonymous key if somehow called pre-login.
function prefsKey() {
  const { user } = loadAuth();
  const id = user && user.id ? user.id : (user && user._id ? user._id : 'anon');
  return PREFS_PREFIX + id;
}

export function loadPrefs() {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(prefsKey());
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(prefsKey(), JSON.stringify(prefs));
}


//  Axios instance with JWT injection
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 20000
});

api.interceptors.request.use((config) => {
  const { token } = loadAuth();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});


//  Feature-grouped API helpers
export const authApi = {
  async login(email, password) {
    // Wipe any leftover state from a previous account on this browser
    // BEFORE saving the new token, so cached lists / prefs are gone.
    clearUserData();
    const { data } = await api.post('/api/auth/login', { email, password });
    if (data.success) {
      saveAuth(data.token, data.user);
      // Sync backend-persisted prefs to localStorage so dashboard and navbar
      // reflect the correct values immediately without requiring a profile visit.
      const u = data.user || {};
      savePrefs({
        ...DEFAULT_PREFS,
        avatarEmoji:      u.avatarEmoji      ?? DEFAULT_PREFS.avatarEmoji,
        dailyMinutesGoal: u.dailyMinutesGoal ?? DEFAULT_PREFS.dailyMinutesGoal,
        studyGoals:       u.studyGoals       ?? DEFAULT_PREFS.studyGoals,
      });
    }
    return data;
  },
  async register(name, email, password, preferredSubjects = []) {
    clearUserData();
    const { data } = await api.post('/api/auth/register', {
      name, email, password, preferredSubjects
    });
    if (data.success) saveAuth(data.token, data.user);
    return data;
  },
  logout() { clearUserData(); }
};

export const userApi = {
  getProfile:    ()        => api.get('/api/users/profile').then(r => r.data),
  updateProfile: (payload) => api.put('/api/users/profile', payload).then(r => r.data)
};

export const chatApi = {
  send: (text, sessionId) =>
    api.post('/api/chat/send', { text, sessionId }).then(r => r.data),
  history: (sessionId, page = 1, limit = 50) =>
    api.get(`/api/chat/history/${sessionId}`, { params: { page, limit } })
       .then(r => r.data),
  sessions: () =>
    api.get('/api/chat/sessions').then(r => r.data)
};

export const dashboardApi = {
  stats: () => api.get('/api/dashboard/stats').then(r => r.data)
};

export const materialApi = {
  list: (params = {}) => api.get('/api/materials', { params }).then(r => r.data),
  byId: (id)          => api.get(`/api/materials/${id}`).then(r => r.data)
};

export default api;
