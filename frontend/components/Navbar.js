import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { loadAuth, loadPrefs, authApi } from '../lib/api';
 
const PROTECTED_NAV = [
  { href: '/',          label: 'Home' },
  { href: '/chat',      label: 'Chat' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/profile',   label: 'Profile' }
];
 
const PUBLIC_NAV = [
  { href: '/',         label: 'Home' }
];
 
export default function Navbar() {
  const router = useRouter();
  const [authState, setAuthState] = useState({ user: null, prefs: null });
  const [menuOpen, setMenuOpen]   = useState(false);
 
  function syncAuth() {
    const { user } = loadAuth();
    const prefs    = loadPrefs();
    setAuthState({ user, prefs });
    setMenuOpen(false);
  }
 
  // Re-check auth on every route change so logout/login take effect
  useEffect(() => {
    syncAuth();
  }, [router.asPath]);
 
  // Re-read prefs immediately when the profile page fires bb_prefs_updated,
  // so the avatar in the top-right updates without requiring navigation
  useEffect(() => {
    window.addEventListener('bb_prefs_updated', syncAuth);
    return () => window.removeEventListener('bb_prefs_updated', syncAuth);
  }, []);
 
  const isAuthed = !!authState.user;
  const navItems = isAuthed ? PROTECTED_NAV : PUBLIC_NAV;
 
  function handleLogout() {
    authApi.logout();
    router.push('/login');
  }
 
  return (
    <nav style={styles.nav}>
      <div style={styles.inner}>
        <Link href="/"><a style={styles.brand}>🧠 BrainBytes</a></Link>
 
        <div style={styles.links}>
          {navItems.map(item => {
            const isActive = router.pathname === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <a style={{ ...styles.link, ...(isActive ? styles.linkActive : {}) }}>
                  {item.label}
                </a>
              </Link>
            );
          })}
 
          {!isAuthed && (
            <>
              <Link href="/login">
                <a style={{ ...styles.link, marginLeft: 4 }}>Log in</a>
              </Link>
              <Link href="/register">
                <a className="btn btn-sm" style={{ marginLeft: 4 }}>Sign up</a>
              </Link>
            </>
          )}
 
          {isAuthed && (
            <div style={{ position: 'relative', marginLeft: 6 }}>
              <button
                onClick={() => setMenuOpen(o => !o)}
                style={styles.avatarBtn}
                aria-label="Account menu"
              >
                <span style={styles.avatarEmoji}>
                  {authState.prefs?.avatarEmoji || '🦊'}
                </span>
              </button>
              {menuOpen && (
                <div style={styles.menu}>
                  <div style={styles.menuHeader}>
                    <div style={{ fontWeight: 500 }}>{authState.user.name}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>
                      {authState.user.email}
                    </div>
                  </div>
                  <Link href="/profile">
                    <a style={styles.menuItem} onClick={() => setMenuOpen(false)}>
                      ⚙️ Profile
                    </a>
                  </Link>
                  <button onClick={handleLogout} style={{ ...styles.menuItem, ...styles.menuItemDanger }}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24"
                      fill="none" stroke="currentColor" strokeWidth="2.2"
                      strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    Log out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
 
const styles = {
  nav: {
    background: '#ffffff',
    borderBottom: '1px solid #e5e7eb',
    position: 'sticky',
    top: 0,
    zIndex: 50
  },
  inner: {
    maxWidth: '1000px',
    margin: '0 auto',
    padding: '14px 20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  brand: { fontSize: 20, fontWeight: 600, color: '#4f46e5', cursor: 'pointer' },
  links: { display: 'flex', gap: 4, alignItems: 'center' },
  link: {
    padding: '8px 14px',
    borderRadius: 8,
    color: '#4b5563',
    fontWeight: 500,
    fontSize: 15,
    cursor: 'pointer',
    transition: 'background 0.15s ease, color 0.15s ease'
  },
  linkActive: { background: '#eef2ff', color: '#4f46e5' },
 
  avatarBtn: {
    width: 38, height: 38,
    border: '1px solid #e5e7eb',
    borderRadius: '50%',
    background: '#fff',
    cursor: 'pointer',
    fontSize: 18,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: 0
  },
  avatarEmoji: { lineHeight: 1 },
  menu: {
    position: 'absolute',
    top: 'calc(100% + 8px)',
    right: 0,
    minWidth: 220,
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: 12,
    boxShadow: '0 8px 24px rgba(17, 24, 39, 0.10)',
    overflow: 'hidden',
    zIndex: 51
  },
  menuHeader: { padding: '14px 16px', borderBottom: '1px solid #f3f4f6' },
  menuItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    textAlign: 'left',
    padding: '12px 16px',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: 14,
    color: '#374151'
  },
  menuItemDanger: { color: '#dc2626', borderTop: '1px solid #f3f4f6' }
};