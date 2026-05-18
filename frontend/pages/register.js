import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { authApi } from '../lib/api';

const SUBJECTS = ['Math', 'Science', 'History', 'General'];

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName]         = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  function toggleSubject(s) {
    setSubjects(prev =>
      prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.register(name, email, password, subjects);
      if (res.success) {
        router.push('/');
      } else {
        setError(res.message || 'Registration failed');
      }
    } catch (err) {
      const data = err.response?.data;
      const msg  = data?.errors?.[0]?.msg || data?.message || 'Could not reach the server.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1 className="auth-title">Create your account 🎓</h1>
        <p className="auth-sub">Join BrainBytes and start learning smarter.</p>

        {error && <div className="banner banner-danger">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <label className="label" htmlFor="name">Your name</label>
            <input
              id="name"
              className="input"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Juan dela Cruz"
            />
          </div>

          <div className="form-row">
            <label className="label" htmlFor="email">Email</label>
            <input
              id="email"
              className="input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="form-row">
            <label className="label" htmlFor="password">Password</label>
            <input
              id="password"
              className="input"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
            />
          </div>

          {/* <div className="form-row">
            <label className="label">Subjects you're interested in</label>
            <span className="label-hint">Optional — you can change this later in your profile.</span>
            <div className="chip-group">
              {SUBJECTS.map(s => (
                <button
                  key={s}
                  type="button"
                  className={`chip ${subjects.includes(s) ? 'active' : ''}`}
                  onClick={() => toggleSubject(s)}
                >
                  {subjects.includes(s) ? '✓ ' : ''}{s}
                </button>
              ))}
            </div>
          </div> */}

          <button
            type="submit"
            className="btn"
            style={{ width: '100%' }}
            disabled={loading}
          >
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account?{' '}
          <Link href="/login"><a>Log in</a></Link>
        </p>
      </div>
    </div>
  );
}
