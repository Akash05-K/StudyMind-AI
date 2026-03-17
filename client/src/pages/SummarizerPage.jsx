import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useApp } from '../context/AppContext';

const MODES = [
  { key: 'bullets',   icon: 'bi-list-ul',        label: 'Bullet Points',  desc: 'Key ideas as bullets' },
  { key: 'paragraph', icon: 'bi-text-paragraph',  label: 'Paragraph',      desc: 'Concise paragraph' },
  { key: 'keyterms',  icon: 'bi-key',             label: 'Key Terms',      desc: 'Terms + definitions' },
];

export default function SummarizerPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentSubject, subjects, selectSubject, showToast } = useApp();

  const [inputText, setInputText]   = useState('');
  const [mode, setMode]             = useState('bullets');
  const [eli5, setEli5]             = useState(false);
  const [loading, setLoading]       = useState(false);
  const [result, setResult]         = useState(null);
  const [savedNotes, setSavedNotes] = useState([]);
  const [copied, setCopied]         = useState(false);

  React.useEffect(() => {
    if (!currentSubject || currentSubject._id !== id) {
      const found = subjects.find(s => s._id === id);
      if (found) selectSubject(found);
    }
  }, [id, subjects]);

  const wordCount = inputText.trim().split(/\s+/).filter(Boolean).length;
  const charCount = inputText.length;

  const handleSummarize = async () => {
    if (!inputText.trim() || inputText.trim().length < 10) {
      showToast('Please enter at least 10 characters', 'error');
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const { data } = await axios.post('/api/summarize', {
        text: inputText,
        mode: eli5 ? 'bullets' : mode,
        eli5,
        subjectId: id,
      });
      if (data.success) setResult(data.data);
   } catch (err) {
  const msg = err.response?.data?.message || err.message || 'Summarization failed';
  showToast(msg, 'error');
  console.error('Summarizer error:', err.response?.data || err.message);
}
    setLoading(false);
  };

  const handleCopy = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.summary);
    setCopied(true);
    showToast('Copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveNote = () => {
    if (!result) return;
    const note = {
      id: Date.now(),
      summary: result.summary,
      mode: eli5 ? 'ELI5' : mode,
      inputPreview: inputText.slice(0, 80) + (inputText.length > 80 ? '…' : ''),
      savedAt: new Date().toLocaleTimeString(),
    };
    setSavedNotes(prev => [note, ...prev]);
    showToast('Summary saved as note!', 'success');
  };

  const handleClear = () => {
    setInputText('');
    setResult(null);
  };

  // Render summary with markdown-like formatting
  const renderSummary = (text) => {
    return text.split('\n').map((line, i) => {
      if (!line.trim()) return <div key={i} style={{ height: 8 }} />;

      // Bold text **word**
      const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, j) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={j} style={{ color: 'var(--text)', fontWeight: 700 }}>{part.slice(2, -2)}</strong>;
        }
        return part;
      });

      // Bullet point
      if (line.trim().startsWith('•') || line.trim().startsWith('-')) {
        return (
          <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 8, alignItems: 'flex-start' }}>
            <span style={{ color: 'var(--accent)', fontWeight: 700, flexShrink: 0, marginTop: 1 }}>•</span>
            <span style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.65 }}>{parts}</span>
          </div>
        );
      }

      return (
        <p key={i} style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.7, marginBottom: 6 }}>
          {parts}
        </p>
      );
    });
  };

  return (
    <>
      {/* Topbar */}
      <div style={{
        height: 56, minHeight: 56, background: 'var(--sidebar)',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', padding: '0 20px', gap: 12,
      }}>
        <button className="icon-btn" onClick={() => navigate(`/subject/${id}`)}>
          <i className="bi bi-arrow-left" />
        </button>
        <div style={{
          width: 26, height: 26, borderRadius: 6,
          background: currentSubject?.color || 'var(--accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff', fontSize: 12,
        }}>
          <i className={`bi ${currentSubject?.icon || 'bi-book'}`} />
        </div>
        <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 15, color: 'var(--text)', flex: 1 }}>
          Smart Summarizer — {currentSubject?.name}
        </span>
        <span className="badge-pill badge-accent" style={{ fontSize: 11 }}>
          <i className="bi bi-stars" /> AI Powered
        </span>
      </div>

      <div className="page-content" style={{ height: 'calc(100vh - 56px)', overflowY: 'auto' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, alignItems: 'start' }}>

          {/* LEFT — Input panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Mode selector */}
            <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 12 }}>
                Summary Style
              </div>

              {/* ELI5 Toggle */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 14px', borderRadius: 10,
                background: eli5 ? 'rgba(249,168,69,0.1)' : 'var(--bg)',
                border: `1px solid ${eli5 ? 'rgba(249,168,69,0.3)' : 'var(--border)'}`,
                marginBottom: 10, cursor: 'pointer', transition: 'all 0.15s ease',
              }} onClick={() => setEli5(v => !v)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 20 }}>🧒</span>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: eli5 ? '#f9a845' : 'var(--text)' }}>
                      Explain Like I'm 5
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>Simple words, fun analogies</div>
                  </div>
                </div>
                {/* Toggle switch */}
                <div style={{
                  width: 40, height: 22, borderRadius: 11,
                  background: eli5 ? '#f9a845' : 'var(--border)',
                  position: 'relative', transition: 'background 0.2s ease', flexShrink: 0,
                }}>
                  <div style={{
                    width: 16, height: 16, borderRadius: '50%', background: '#fff',
                    position: 'absolute', top: 3,
                    left: eli5 ? 21 : 3,
                    transition: 'left 0.2s ease',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                  }} />
                </div>
              </div>

              {/* Mode options */}
              {!eli5 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {MODES.map(m => (
                    <div key={m.key}
                      onClick={() => setMode(m.key)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        padding: '9px 14px', borderRadius: 10, cursor: 'pointer',
                        background: mode === m.key ? 'rgba(124,110,247,0.1)' : 'var(--bg)',
                        border: `1px solid ${mode === m.key ? 'rgba(124,110,247,0.3)' : 'var(--border)'}`,
                        transition: 'all 0.15s ease',
                      }}>
                      <i className={`bi ${m.icon}`} style={{ color: mode === m.key ? 'var(--accent)' : 'var(--muted)', fontSize: 16 }} />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: mode === m.key ? 600 : 400, color: mode === m.key ? 'var(--accent)' : 'var(--text)' }}>
                          {m.label}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{m.desc}</div>
                      </div>
                      {mode === m.key && (
                        <i className="bi bi-check-circle-fill" style={{ color: 'var(--accent)', marginLeft: 'auto', fontSize: 14 }} />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Text input */}
            <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                  Paste Your Text
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                  {wordCount} words · {charCount} chars
                </div>
              </div>

              <textarea
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                placeholder="Paste any text here — lecture notes, textbook excerpts, articles, or any content you want to summarize…"
                style={{
                  width: '100%', minHeight: 220, background: 'var(--bg)',
                  border: '1px solid var(--border)', borderRadius: 10,
                  padding: '12px 14px', color: 'var(--text)',
                  fontFamily: 'DM Sans, sans-serif', fontSize: 13.5,
                  lineHeight: 1.7, resize: 'vertical', outline: 'none',
                  transition: 'border-color 0.15s ease',
                }}
                onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                onBlur={e => e.target.style.borderColor = 'var(--border)'}
              />

              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button
                  className="btn-primary-custom"
                  onClick={handleSummarize}
                  disabled={loading || !inputText.trim()}
                  style={{ flex: 1, justifyContent: 'center', padding: '11px' }}
                >
                  {loading
                    ? <><i className="bi bi-hourglass-split" /> Summarizing…</>
                    : <><i className="bi bi-stars" /> {eli5 ? 'Explain Simply' : 'Summarize'}</>
                  }
                </button>
                {inputText && (
                  <button className="btn-ghost" onClick={handleClear} style={{ padding: '11px 16px' }}>
                    <i className="bi bi-x" />
                  </button>
                )}
              </div>

              {loading && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, color: 'var(--muted)', fontSize: 13 }}>
                  <div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" />
                  AI is reading your text…
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — Output panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Summary result */}
            <div style={{
              background: 'var(--card)', border: `1px solid ${result ? 'rgba(124,110,247,0.3)' : 'var(--border)'}`,
              borderRadius: 14, padding: 20, minHeight: 300,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div>
                  <h6 style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 14, color: 'var(--text)', margin: 0 }}>
                    {result
                      ? eli5 ? '🧒 Simple Explanation' : MODES.find(m => m.key === mode)?.label
                      : 'Summary will appear here'
                    }
                  </h6>
                  {result && (
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>
                      From {result.wordCount} words
                    </div>
                  )}
                </div>

                {result && (
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="icon-btn" onClick={handleCopy} title="Copy" style={{ borderColor: copied ? 'var(--teal)' : undefined, color: copied ? 'var(--teal)' : undefined }}>
                      <i className={`bi ${copied ? 'bi-check-lg' : 'bi-copy'}`} />
                    </button>
                    <button className="icon-btn" onClick={handleSaveNote} title="Save as note">
                      <i className="bi bi-bookmark-plus" />
                    </button>
                  </div>
                )}
              </div>

              {!result && !loading && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 200, gap: 10 }}>
                  <div style={{ width: 52, height: 52, borderRadius: 14, background: 'rgba(124,110,247,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <i className="bi bi-file-text" style={{ fontSize: 22, color: 'var(--accent)' }} />
                  </div>
                  <div style={{ fontSize: 13.5, color: 'var(--muted)', textAlign: 'center' }}>
                    Paste text on the left and<br />click Summarize
                  </div>
                </div>
              )}

              {loading && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 200, gap: 12 }}>
                  <div className="typing-indicator">
                    <div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" />
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--muted)' }}>Reading and summarizing…</div>
                </div>
              )}

              {result && !loading && (
                <div style={{ lineHeight: 1.7 }}>
                  {renderSummary(result.summary)}
                </div>
              )}
            </div>

            {/* Saved notes */}
            {savedNotes.length > 0 && (
              <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: 20 }}>
                <h6 style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 13, color: 'var(--text)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <i className="bi bi-bookmark-check" style={{ color: 'var(--teal)' }} />
                  Saved Summaries ({savedNotes.length})
                </h6>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {savedNotes.map(note => (
                    <div key={note.id} style={{
                      background: 'var(--bg)', border: '1px solid var(--border)',
                      borderRadius: 10, padding: '12px 14px',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontSize: 11, background: 'rgba(124,110,247,0.12)', color: 'var(--accent)', padding: '2px 8px', borderRadius: 20, fontWeight: 600 }}>
                          {note.mode}
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--muted)' }}>{note.savedAt}</span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6, fontStyle: 'italic' }}>
                        "{note.inputPreview}"
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--text)', lineHeight: 1.6, maxHeight: 80, overflow: 'hidden' }}>
                        {note.summary.slice(0, 200)}…
                      </div>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(note.summary);
                          showToast('Copied!', 'success');
                        }}
                        style={{ marginTop: 8, fontSize: 11, color: 'var(--muted)', background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                      >
                        <i className="bi bi-copy" /> Copy full summary
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}