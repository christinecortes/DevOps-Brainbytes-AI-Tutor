import { useEffect, useRef, useState, useCallback } from 'react';
import useRequireAuth from '../lib/useRequireAuth';
import { chatApi } from '../lib/api';

const ACTIVE_KEY = 'bb_active_session';

function relativeTime(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return mins + 'm ago';
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + 'h ago';
  return Math.floor(hrs / 24) + 'd ago';
}

function sessionLabel(s) {
  if (s.title && s.title !== 'New Chat Session') {
    return s.title.length > 36 ? s.title.slice(0, 33) + '\u2026' : s.title;
  }
  if (s.firstMessageText) {
    return s.firstMessageText.length > 36
      ? s.firstMessageText.slice(0, 33) + '\u2026'
      : s.firstMessageText;
  }
  return s.title || 'Untitled chat';
}

export default function ChatPage() {
  const { ready } = useRequireAuth();

  const [sessions, setSessions] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Inline title editing state (sidebar)
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');
  const editInputRef = useRef(null);

  // Inline title editing state (top bar)
  const [titleEdit, setTitleEdit] = useState(false);
  const [titleEditText, setTitleEditText] = useState('');
  const titleEditRef = useRef(null);

  const msgEndRef = useRef(null);
  const inputRef = useRef(null);
  const initialScrollRef = useRef(true);

  // ---------- Load sessions from backend ----------
  const refreshSessions = useCallback(async () => {
    try {
      const res = await chatApi.sessions();
      const list = res.data || [];
      setSessions(list);
      return list;
    } catch (e) {
      return [];
    }
  }, []);

  // On mount: fetch sessions, pick the active one
  useEffect(() => {
    window.scrollTo(0, 0);
    const apply = () => {
      document.body.style.overflow = window.innerHeight >= 500 ? 'hidden' : '';
    };
    apply();
    window.addEventListener('resize', apply);
    return () => {
      window.removeEventListener('resize', apply);
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    (async () => {
      const list = await refreshSessions();
      const stored = localStorage.getItem(ACTIVE_KEY);
      const found = list.find((s) => s.sessionId === stored);
      if (found) {
        setActiveId(stored);
      } else if (list.length > 0) {
        setActiveId(list[0].sessionId);
      }
    })();
  }, [ready, refreshSessions]);

  // ---------- Load messages when active session changes ----------
  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    localStorage.setItem(ACTIVE_KEY, activeId);
    setLoadingMsgs(true);
    setMessages([]);
    chatApi
      .history(activeId, 1, 200)
      .then((res) => setMessages(res.data || []))
      .catch((_err) => {
        setActiveId(null);
        localStorage.removeItem(ACTIVE_KEY);
      })
      .finally(() => setLoadingMsgs(false));
  }, [activeId]);

  // Focus the chat input
  useEffect(() => {
    if (ready && !loadingMsgs && inputRef.current) {
      inputRef.current.focus();
    }
  }, [ready, loadingMsgs]);

  // Auto-focus the sidebar title input when editing starts
  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  // Auto-focus the top bar title input when editing starts
  useEffect(() => {
    if (titleEdit && titleEditRef.current) {
      titleEditRef.current.focus();
      titleEditRef.current.select();
    }
  }, [titleEdit]);

  useEffect(() => {
    initialScrollRef.current = true;
  }, [activeId]);

  useEffect(() => {
    if (messages.length === 0) return;
    const instant = initialScrollRef.current;
    initialScrollRef.current = false;
    requestAnimationFrame(() => {
      msgEndRef.current?.scrollIntoView({ behavior: instant ? 'auto' : 'smooth' });
    });
  }, [messages, isTyping]);

  // ---------- Send a message ----------
  async function send(text) {
    const trimmed = (text || '').trim();
    if (!trimmed) return;
    setInput('');
    setIsTyping(true);

    const tempId = 'tmp-' + Date.now();
    setMessages((prev) => [
      ...prev,
      {
        _id: tempId,
        text: trimmed,
        sender: 'user',
        createdAt: new Date().toISOString(),
      },
    ]);

    try {
      const res = await chatApi.send(trimmed, activeId);
      const newId = res.sessionId;

      if (newId && newId !== activeId) {
        setActiveId(newId);
      }

      setMessages((prev) => [
        ...prev.filter((m) => m._id !== tempId),
        res.userMessage,
        res.aiMessage,
      ]);
      refreshSessions();
    } catch (err) {
      setMessages((prev) => [
        ...prev.filter((m) => m._id !== tempId),
        {
          _id: 'err-' + Date.now(),
          text: "Couldn't reach the server. Check your connection and try again.",
          sender: 'ai',
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsTyping(false);
      if (inputRef.current) inputRef.current.focus();
    }
  }

  function startNew() {
    localStorage.removeItem(ACTIVE_KEY);
    setActiveId(null);
    setMessages([]);
    setInput('');
    if (typeof window !== 'undefined' && window.innerWidth < 768) setSidebarOpen(false);
  }

  function switchSession(id) {
    if (editingId) return;
    setActiveId(id);
    if (typeof window !== 'undefined' && window.innerWidth < 768) setSidebarOpen(false);
  }

  // ---------- Inline title editing ----------
  function startEdit(e, s) {
    e.stopPropagation(); // don't trigger switchSession
    setEditingId(s.sessionId);
    setEditingTitle(sessionLabel(s));
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingTitle('');
  }

  async function commitEdit(sessionId) {
    const newTitle = editingTitle.trim();
    if (!newTitle) {
      cancelEdit();
      return;
    }

    setSessions((prev) =>
      prev.map((s) => (s.sessionId === sessionId ? { ...s, title: newTitle } : s))
    );
    cancelEdit();

    try {
      await chatApi.renameSession(sessionId, newTitle);
    } catch (err) {
      // rename failed silently — optimistic update already applied
    }
  }

  // ---------- Top-bar title editing ----------
  function startTitleEdit() {
    const active = sessions.find((s) => s.sessionId === activeId);
    if (!active) return;
    setTitleEditText(sessionLabel(active));
    setTitleEdit(true);
  }

  function cancelTitleEdit() {
    setTitleEdit(false);
    setTitleEditText('');
  }

  async function commitTitleEdit() {
    const newTitle = titleEditText.trim();
    setTitleEdit(false);
    if (!newTitle || !activeId) return;

    setSessions((prev) =>
      prev.map((s) => (s.sessionId === activeId ? { ...s, title: newTitle } : s))
    );

    try {
      await chatApi.renameSession(activeId, newTitle);
    } catch (err) {
      // rename failed silently — optimistic update already applied
    }
  }

  if (!ready) return <p style={{ color: '#6b7280' }}>Loading...</p>;

  return (
    <div style={styles.wrap} className="chat-wrap">
      {/* ============ Sidebar ============ */}
      <aside
        className="chat-sidebar"
        style={{ ...styles.sidebar, display: sidebarOpen ? 'flex' : 'none' }}
      >
        <div style={styles.sidebarHead}>
          <span style={{ fontWeight: 600, fontSize: 15 }}>Chats</span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button className="btn btn-sm" onClick={startNew}>
              + New
            </button>
            <button
              className="btn btn-ghost btn-sm sidebar-close-btn"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              ✕
            </button>
          </div>
        </div>
        <div style={styles.sessionList}>
          {sessions.length === 0 && (
            <p style={styles.emptyNote}>Send a message to start your first chat.</p>
          )}
          {sessions.map((s) => {
            const isActive = s.sessionId === activeId;
            const isBeingEdited = editingId === s.sessionId;

            return (
              <div
                key={s.sessionId}
                onClick={() => switchSession(s.sessionId)}
                style={{
                  ...styles.sessionBtn,
                  ...(isActive ? styles.sessionBtnActive : {}),
                }}
              >
                <div style={styles.sessionTop}>
                  {isBeingEdited ? (
                    /* ---- Inline edit input ---- */
                    <input
                      ref={editInputRef}
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitEdit(s.sessionId);
                        if (e.key === 'Escape') cancelEdit();
                      }}
                      onBlur={() => commitEdit(s.sessionId)}
                      onClick={(e) => e.stopPropagation()}
                      style={styles.titleInput}
                    />
                  ) : (
                    /* ---- Normal label + edit button ---- */
                    <>
                      <span style={styles.sessionLabel}>{sessionLabel(s)}</span>
                      <button
                        onClick={(e) => startEdit(e, s)}
                        style={styles.editBtn}
                        title="Rename session"
                        aria-label="Rename session"
                      >
                        ✏️
                      </button>
                    </>
                  )}
                </div>
                <div style={styles.sessionSub}>
                  {s.messageCount} Q{' \u00b7 '}
                  {relativeTime(s.lastActivity)}
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* ============ Conversation ============ */}
      <section style={styles.main}>
        <div style={styles.topBar}>
          <button className="btn btn-ghost btn-sm" onClick={() => setSidebarOpen((o) => !o)}>
            {sidebarOpen ? '\u2715 Hide' : '\u2630 Sessions'}
          </button>

          {activeId &&
            (() => {
              const active = sessions.find((s) => s.sessionId === activeId);
              if (!active) return null;
              return titleEdit ? (
                <input
                  ref={titleEditRef}
                  value={titleEditText}
                  onChange={(e) => setTitleEditText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitTitleEdit();
                    if (e.key === 'Escape') cancelTitleEdit();
                  }}
                  onBlur={commitTitleEdit}
                  style={styles.topBarTitleInput}
                  className="topbar-title-input"
                />
              ) : (
                <div style={styles.topBarTitle}>
                  <span style={styles.topBarTitleSpan}>{sessionLabel(active)}</span>
                  <button
                    onClick={startTitleEdit}
                    style={styles.editBtn}
                    title="Rename session"
                    aria-label="Rename session"
                  >
                    ✏️
                  </button>
                </div>
              );
            })()}

          <div className="topbar-spacer" style={{ width: 80, flexShrink: 0 }} />
        </div>

        <div style={styles.window}>
          {loadingMsgs ? (
            <div style={styles.center}>Loading conversation...</div>
          ) : !activeId ? (
            <div style={styles.center}>
              <div style={{ fontSize: 44, marginBottom: 8 }}>&#128172;</div>
              <h3 style={{ margin: '0 0 6px' }}>Start chatting</h3>
              <p style={{ color: '#6b7280', maxWidth: 340, margin: '0 auto' }}>
                Type a question below. Try <em>&ldquo;Who is Jose Rizal?&rdquo;</em>,{' '}
                <em>&ldquo;what is 5 + 10?&rdquo;</em>, or{' '}
                <em>&ldquo;convert 10 km to miles&rdquo;</em>.
              </p>
            </div>
          ) : messages.length === 0 ? (
            <div style={styles.center}>
              <div style={{ fontSize: 44, marginBottom: 8 }}>&#128172;</div>
              <p style={{ color: '#6b7280' }}>
                This session is empty. Ask your first question below.
              </p>
            </div>
          ) : (
            <ul style={styles.list}>
              {messages.map((m) => (
                <Bubble key={m._id} m={m} />
              ))}
              {isTyping && (
                <li style={{ ...styles.bubble, ...styles.aiBubble }}>
                  <em style={{ color: '#6b7280' }}>AI tutor is typing...</em>
                </li>
              )}
              <div ref={msgEndRef} />
            </ul>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          style={styles.form}
        >
          <input
            ref={inputRef}
            className="input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question..."
            disabled={isTyping}
            style={{ flex: 1 }}
          />
          <button type="submit" className="btn" disabled={isTyping || !input.trim()}>
            {isTyping ? 'Sending...' : 'Send'}
          </button>
        </form>
      </section>
    </div>
  );
}

function Bubble({ m }) {
  const isUser = m.sender === 'user';
  return (
    <li style={{ ...styles.bubble, ...(isUser ? styles.userBubble : styles.aiBubble) }}>
      <div style={styles.bubbleText}>{m.text}</div>
      <div style={styles.bubbleMeta}>
        <span>{isUser ? 'You' : 'AI Tutor'}</span>
        <span>·</span>
        <span>
          {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
        {!isUser && m.category && (
          <span className={'badge badge-' + m.category} style={{ fontSize: 10 }}>
            {m.category}
          </span>
        )}
      </div>
    </li>
  );
}

const styles = {
  wrap: {
    display: 'flex',
    height: 'calc(100vh - 140px)',
    minHeight: 520,
    background: '#fff',
    borderRadius: 16,
    border: '1px solid #e5e7eb',
    boxShadow: '0 2px 8px rgba(17,24,39,0.08)',
    overflow: 'hidden',
    position: 'relative',
  },
  sidebar: {
    width: 240,
    flexShrink: 0,
    borderRight: '1px solid #f3f4f6',
    flexDirection: 'column',
    background: '#fafafa',
  },
  sidebarHead: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '13px 14px',
    borderBottom: '1px solid #f3f4f6',
  },
  sessionList: { flex: 1, overflowY: 'auto', padding: '6px 0' },
  emptyNote: { color: '#9ca3af', fontSize: 13, padding: '12px 14px', margin: 0 },
  sessionBtn: {
    display: 'block',
    width: '100%',
    textAlign: 'left',
    padding: '10px 14px',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    fontFamily: 'inherit',
    transition: 'background 0.12s',
  },
  sessionBtnActive: { background: '#eef2ff' },
  sessionTop: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    marginBottom: 3,
  },
  sessionLabel: {
    fontSize: 13,
    fontWeight: 500,
    color: '#1f2937',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    flex: 1,
  },
  // Pencil edit button — only visible on hover via parent :hover in globals,
  // but shown inline here so it's always accessible (small + unobtrusive)
  editBtn: {
    flexShrink: 0,
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '0 2px',
    fontSize: 12,
    lineHeight: 1,
    opacity: 0.45,
    transition: 'opacity 0.15s',
  },
  titleInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: 500,
    color: '#1f2937',
    border: '1px solid #a5b4fc',
    borderRadius: 6,
    padding: '2px 6px',
    outline: 'none',
    fontFamily: 'inherit',
    background: '#fff',
    width: '100%',
  },
  sessionSub: { fontSize: 11, color: '#9ca3af' },

  main: { flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 },
  topBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 14px',
    borderBottom: '1px solid #f3f4f6',
    gap: 8,
  },
  topBarTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  topBarTitleSpan: {
    fontSize: 14,
    fontWeight: 600,
    color: '#1f2937',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  topBarTitleInput: {
    flex: 1,
    minWidth: 0,
    width: '100%',
    fontSize: 14,
    fontWeight: 600,
    color: '#1f2937',
    border: '1px solid #a5b4fc',
    borderRadius: 6,
    padding: '3px 8px',
    outline: 'none',
    fontFamily: 'inherit',
    background: '#fff',
    textAlign: 'center',
  },
  window: { flex: 1, overflowY: 'auto', padding: 16 },
  center: { textAlign: 'center', padding: '40px 16px', color: '#6b7280' },
  list: { listStyle: 'none', padding: 0, margin: 0 },
  bubble: {
    padding: '10px 14px',
    margin: '6px 0',
    borderRadius: 14,
    maxWidth: '80%',
    wordBreak: 'break-word',
  },
  userBubble: { background: '#eef2ff', color: '#3730a3', marginLeft: 'auto' },
  aiBubble: {
    background: '#f9fafb',
    color: '#1f2937',
    marginRight: 'auto',
    border: '1px solid #f3f4f6',
  },
  bubbleText: { lineHeight: 1.55, whiteSpace: 'pre-wrap' },
  bubbleMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    fontSize: 11,
    color: '#9ca3af',
    marginTop: 5,
    flexWrap: 'wrap',
  },
  form: { display: 'flex', gap: 10, padding: '12px 14px', borderTop: '1px solid #f3f4f6' },
};
