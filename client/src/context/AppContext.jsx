import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../utils/axiosInstance';

const AppContext = createContext();
export const useApp = () => useContext(AppContext);

export function AppProvider({ children }) {
  const [theme, setTheme]               = useState(() => localStorage.getItem('sm-theme') || 'dark');
  const [user, setUser]                 = useState(() => {
    try { return JSON.parse(localStorage.getItem('sm-user') || 'null'); } catch { return null; }
  });
  const [subjects, setSubjects]         = useState([]);
  const [currentSubject, setCurrentSubject] = useState(null);
  const [currentSession, setCurrentSession] = useState(null);
  const [sessions, setSessions]         = useState([]);
  const [messages, setMessages]         = useState([]);
  const [isTyping, setIsTyping]         = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [toast, setToast]               = useState(null);
  const [ollamaStatus, setOllamaStatus] = useState({ running: false, modelFound: false });
  const [ragMode, setRagMode]           = useState(false);
  const [ragSources, setRagSources]     = useState([]);
  const [uploadCount, setUploadCount]   = useState(0);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('sm-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark');

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const logout = () => {
    localStorage.removeItem('sm-token');
    localStorage.removeItem('sm-user');
    setUser(null);
    setSubjects([]);
    setCurrentSubject(null);
    setSessions([]);
    setMessages([]);
    window.location.href = '/login';
  };

  useEffect(() => {
    API.get('/chat/health')
      .then(({ data }) => { if (data.success) setOllamaStatus(data.data); })
      .catch(() => {});
  }, []);

  // ── Subjects ──────────────────────────────────────────────────────────────
  const fetchSubjects = useCallback(async () => {
    try {
      const { data } = await API.get('/subjects');
      if (data.success) setSubjects(data.data);
    } catch {}
  }, []);

  useEffect(() => {
  if (user && localStorage.getItem('sm-token')) {
    fetchSubjects();
  }
}, [fetchSubjects, user]);

  const createSubject = async (payload) => {
    const { data } = await API.post('/subjects', payload);
    if (data.success) { await fetchSubjects(); showToast(`"${payload.name}" created!`, 'success'); return data.data; }
  };

  const updateSubject = async (id, payload) => {
    const { data } = await API.put(`/subjects/${id}`, payload);
    if (data.success) { await fetchSubjects(); showToast('Subject updated', 'success'); }
  };

  const deleteSubject = async (id) => {
    const { data } = await API.delete(`/subjects/${id}`);
    if (data.success) {
      await fetchSubjects();
      if (currentSubject?._id === id) { setCurrentSubject(null); setSessions([]); setMessages([]); }
      showToast('Subject deleted', 'info');
    }
  };

  // ── Upload count ───────────────────────────────────────────────────────────
  const refreshUploadCount = useCallback(async (subjectId) => {
    try {
      const { data } = await API.get(`/upload/${subjectId}`);
      const embedded = (data.data || []).filter(f => f.embedded).length;
      setUploadCount(embedded);
    } catch { setUploadCount(0); }
  }, []);

  // ── Sessions ──────────────────────────────────────────────────────────────
  const fetchSessions = useCallback(async (subjectId) => {
    try {
      const { data } = await API.get(`/chat/${subjectId}`);
      if (data.success) setSessions(data.data);
    } catch {}
  }, []);

  const selectSubject = async (subject) => {
    setCurrentSubject(subject);
    setCurrentSession(null);
    setMessages([]);
    setStreamingText('');
    setRagMode(false);
    setRagSources([]);
    await fetchSessions(subject._id);
    await refreshUploadCount(subject._id);
  };

  const selectSession = (session) => {
    setCurrentSession(session);
    setMessages(session.messages || []);
    setStreamingText('');
  };

  const newChat = () => {
    setCurrentSession(null);
    setMessages([]);
    setStreamingText('');
    setRagSources([]);
  };

  // ── SSE Streaming ─────────────────────────────────────────────────────────
  const sendMessage = async (content) => {
    if (!currentSubject || !content.trim() || isTyping) return;

    setMessages(prev => [...prev, { role: 'user', content, timestamp: new Date() }]);
    setIsTyping(true);
    setStreamingText('');
    setRagSources([]);

    let accText = '';
    let resolvedSessionId = currentSession?._id || null;
    const token = localStorage.getItem('sm-token');

    try {
      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          subjectId: currentSubject._id,
          sessionId: resolvedSessionId,
          message: content,
        }),
      });

      if (!response.ok) throw new Error('Stream failed');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const event = JSON.parse(line.slice(6));
            if (event.type === 'session') { resolvedSessionId = event.sessionId; }
            else if (event.type === 'mode') { setRagMode(event.ragMode); }
            else if (event.type === 'token') { accText += event.token; setStreamingText(accText); }
            else if (event.type === 'sources') { setRagSources(event.sources || []); }
            else if (event.type === 'title') {
              setSessions(prev => prev.map(s => s._id === resolvedSessionId ? { ...s, title: event.title } : s));
            }
            else if (event.type === 'done') {
              setMessages(prev => [...prev, { role: 'assistant', content: accText, timestamp: new Date() }]);
              setStreamingText('');
              if (currentSubject) await fetchSessions(currentSubject._id);
              if (!currentSession) setCurrentSession({ _id: resolvedSessionId, title: event.title });
            }
            else if (event.type === 'error') { showToast(event.message || 'AI error', 'error'); setStreamingText(''); }
          } catch (_) {}
        }
      }
    } catch (err) {
      showToast('Failed to connect to AI. Is Ollama running?', 'error');
      setStreamingText('');
    } finally {
      setIsTyping(false);
    }
  };

  const pinSession = async (sessionId) => {
    await API.patch(`/chat/session/${sessionId}/pin`);
    if (currentSubject) await fetchSessions(currentSubject._id);
  };

  const deleteSession = async (sessionId) => {
    await API.delete(`/chat/session/${sessionId}`);
    if (currentSession?._id === sessionId) { setCurrentSession(null); setMessages([]); }
    if (currentSubject) await fetchSessions(currentSubject._id);
  };

  return (
    <AppContext.Provider value={{
      theme, toggleTheme,
      user, logout,
      subjects, currentSubject, selectSubject,
      createSubject, updateSubject, deleteSubject,
      sessions, currentSession, messages, streamingText,
      isTyping, ragMode, ragSources, uploadCount,
      selectSession, newChat, sendMessage,
      pinSession, deleteSession,
      fetchSubjects, fetchSessions, refreshUploadCount,
      toast, showToast,
      ollamaStatus,
    }}>
      {children}
    </AppContext.Provider>
  );
}