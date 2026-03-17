import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useApp } from '../context/AppContext';
import FlashCard from '../components/FlashCard';

export default function FlashcardsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { subjects, currentSubject, selectSubject, showToast } = useApp();

  const [cards, setCards]             = useState([]);
  const [dueCount, setDueCount]       = useState(0);
  const [loading, setLoading]         = useState(false);
  const [generating, setGenerating]   = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [topicInput, setTopicInput]   = useState('');
  const [genCount, setGenCount]       = useState(10);
  const [showGenForm, setShowGenForm] = useState(false);
  const [filter, setFilter]           = useState('all'); // all | due | easy | medium | hard

  // New card form state
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack]   = useState('');
  const [newDiff, setNewDiff]   = useState('Medium');
  const [addSaving, setAddSaving] = useState(false);

  // Ensure subject is loaded
  useEffect(() => {
    if (!currentSubject || currentSubject._id !== id) {
      const found = subjects.find(s => s._id === id);
      if (found) selectSubject(found);
      else if (subjects.length > 0) navigate('/');
    }
  }, [id, subjects]);

  const fetchCards = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`/api/flashcards/${id}`);
      if (data.success) {
        setCards(data.data.cards);
        setDueCount(data.data.dueCount);
      }
    } catch {}
    setLoading(false);
  }, [id]);

  useEffect(() => { fetchCards(); }, [fetchCards]);

  const handleGenerate = async () => {
    if (!topicInput.trim()) return;
    setGenerating(true);
    try {
      const { data } = await axios.post('/api/flashcards/generate', {
        subjectId: id,
        topic: topicInput,
        count: genCount,
      });
      if (data.success) {
        showToast(`Generated ${data.data.length} flashcards!`, 'success');
        setTopicInput('');
        setShowGenForm(false);
        await fetchCards();
      }
    } catch (err) {
  const msg = err.response?.data?.message || err.message || 'Generation failed';
  showToast(msg, 'error');
  console.error('Flashcard error:', err.response?.data || err.message);
}
    setGenerating(false);
  };

  const handleAddCard = async () => {
    if (!newFront.trim() || !newBack.trim()) return;
    setAddSaving(true);
    try {
      const { data } = await axios.post('/api/flashcards', {
        subjectId: id, front: newFront, back: newBack, difficulty: newDiff,
      });
      if (data.success) {
        showToast('Flashcard added!', 'success');
        setNewFront(''); setNewBack(''); setNewDiff('Medium');
        setShowAddForm(false);
        await fetchCards();
      }
    } catch {}
    setAddSaving(false);
  };

  const handleDelete = (cardId) => {
    setCards(prev => prev.filter(c => c._id !== cardId));
    setDueCount(prev => Math.max(0, prev - 1));
  };

  const now = new Date();
  const filteredCards = cards.filter(c => {
    if (filter === 'due') return new Date(c.nextReview) <= now;
    if (filter === 'easy') return c.difficulty === 'Easy';
    if (filter === 'medium') return c.difficulty === 'Medium';
    if (filter === 'hard') return c.difficulty === 'Hard';
    return true;
  });

  const diffColors = {
    Easy:   '#56cfb2',
    Medium: '#f9a845',
    Hard:   '#e05c6e',
  };

  return (
    <>
      {/* Topbar */}
      <div style={{
        height: 56, minHeight: 56, background: 'var(--sidebar)',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', padding: '0 20px', gap: 12,
      }}>
        <button className="icon-btn" onClick={() => navigate(`/subject/${id}`)} title="Back to chat">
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
          Flashcards — {currentSubject?.name}
        </span>

        {dueCount > 0 && (
          <span className="badge-pill badge-accent" style={{ fontSize: 11 }}>
            <i className="bi bi-clock" /> {dueCount} due
          </span>
        )}

        <button className="btn-primary-custom" style={{ fontSize: 13, padding: '7px 14px' }}
          onClick={() => { setShowGenForm(v => !v); setShowAddForm(false); }}>
          <i className="bi bi-stars" /> Generate
        </button>
        <button className="icon-btn" title="Add card manually"
          onClick={() => { setShowAddForm(v => !v); setShowGenForm(false); }}>
          <i className="bi bi-plus-lg" />
        </button>
      </div>

      <div className="page-content" style={{ height: 'calc(100vh - 56px)', overflowY: 'auto' }}>

        {/* Generate form */}
        {showGenForm && (
          <div style={{
            background: 'var(--card)', border: '1px solid var(--border)',
            borderRadius: 12, padding: 20, marginBottom: 20,
          }}>
            <h6 style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 14, color: 'var(--text)', marginBottom: 14 }}>
              <i className="bi bi-stars" style={{ color: 'var(--accent)', marginRight: 7 }} />
              AI Generate Flashcards
            </h6>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Topic
                </label>
                <input
                  value={topicInput}
                  onChange={e => setTopicInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleGenerate()}
                  placeholder={`e.g. ${currentSubject?.name} fundamentals`}
                  style={{
                    width: '100%', background: 'var(--bg)', border: '1px solid var(--border)',
                    borderRadius: 8, padding: '9px 12px', color: 'var(--text)',
                    fontFamily: 'DM Sans, sans-serif', fontSize: 14, outline: 'none',
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Count
                </label>
                <select value={genCount} onChange={e => setGenCount(Number(e.target.value))} style={{
                  background: 'var(--bg)', border: '1px solid var(--border)',
                  borderRadius: 8, padding: '9px 12px', color: 'var(--text)',
                  fontFamily: 'DM Sans, sans-serif', fontSize: 14, outline: 'none',
                }}>
                  {[5, 10, 15, 20].map(n => <option key={n} value={n}>{n} cards</option>)}
                </select>
              </div>
              <button
                className="btn-primary-custom"
                onClick={handleGenerate}
                disabled={generating || !topicInput.trim()}
                style={{ padding: '9px 20px' }}
              >
                {generating
                  ? <><i className="bi bi-hourglass-split" /> Generating…</>
                  : <><i className="bi bi-stars" /> Generate</>
                }
              </button>
            </div>
            {generating && (
              <div style={{ marginTop: 12, fontSize: 13, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" />
                AI is creating your flashcards…
              </div>
            )}
          </div>
        )}

        {/* Add card form */}
        {showAddForm && (
          <div style={{
            background: 'var(--card)', border: '1px solid var(--border)',
            borderRadius: 12, padding: 20, marginBottom: 20,
          }}>
            <h6 style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 14, color: 'var(--text)', marginBottom: 14 }}>
              <i className="bi bi-plus-circle" style={{ color: 'var(--teal)', marginRight: 7 }} />
              Add Card Manually
            </h6>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Front (Question)</label>
                <textarea value={newFront} onChange={e => setNewFront(e.target.value)}
                  placeholder="Enter the question or term"
                  rows={2} style={{
                    width: '100%', background: 'var(--bg)', border: '1px solid var(--border)',
                    borderRadius: 8, padding: '9px 12px', color: 'var(--text)',
                    fontFamily: 'DM Sans, sans-serif', fontSize: 14, resize: 'vertical', outline: 'none',
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Back (Answer)</label>
                <textarea value={newBack} onChange={e => setNewBack(e.target.value)}
                  placeholder="Enter the answer or definition"
                  rows={3} style={{
                    width: '100%', background: 'var(--bg)', border: '1px solid var(--border)',
                    borderRadius: 8, padding: '9px 12px', color: 'var(--text)',
                    fontFamily: 'DM Sans, sans-serif', fontSize: 14, resize: 'vertical', outline: 'none',
                  }}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Difficulty</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {['Easy', 'Medium', 'Hard'].map(d => (
                      <button key={d} onClick={() => setNewDiff(d)} style={{
                        padding: '5px 14px', borderRadius: 20, border: '1px solid var(--border)',
                        background: newDiff === d ? 'rgba(124,110,247,0.15)' : 'transparent',
                        color: newDiff === d ? 'var(--accent)' : 'var(--muted)',
                        fontSize: 12, cursor: 'pointer', fontWeight: newDiff === d ? 600 : 400,
                        borderColor: newDiff === d ? 'var(--accent)' : 'var(--border)',
                      }}>
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                  <button className="btn-ghost" onClick={() => setShowAddForm(false)}>Cancel</button>
                  <button className="btn-primary-custom" onClick={handleAddCard}
                    disabled={addSaving || !newFront.trim() || !newBack.trim()}>
                    {addSaving ? 'Saving…' : <><i className="bi bi-plus" /> Add Card</>}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Stats row */}
        {cards.length > 0 && (
          <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
            {[
              { label: 'Total', value: cards.length, color: 'var(--accent)', icon: 'bi-collection' },
              { label: 'Due Today', value: dueCount, color: '#f9a845', icon: 'bi-clock' },
              { label: 'Easy', value: cards.filter(c => c.difficulty === 'Easy').length, color: '#56cfb2', icon: 'bi-emoji-smile' },
              { label: 'Medium', value: cards.filter(c => c.difficulty === 'Medium').length, color: '#f9a845', icon: 'bi-emoji-neutral' },
              { label: 'Hard', value: cards.filter(c => c.difficulty === 'Hard').length, color: '#e05c6e', icon: 'bi-emoji-frown' },
            ].map(s => (
              <div key={s.label} className="stat-card" style={{ flex: '1 1 100px', padding: '14px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <i className={`bi ${s.icon}`} style={{ color: s.color, fontSize: 16 }} />
                  <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 20, color: s.color }}>{s.value}</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Filter tabs */}
        {cards.length > 0 && (
          <div style={{ display: 'flex', gap: 6, marginBottom: 20, flexWrap: 'wrap' }}>
            {[
              { key: 'all', label: 'All Cards' },
              { key: 'due', label: `Due (${dueCount})` },
              { key: 'easy', label: 'Easy' },
              { key: 'medium', label: 'Medium' },
              { key: 'hard', label: 'Hard' },
            ].map(f => (
              <button key={f.key} onClick={() => setFilter(f.key)} style={{
                padding: '5px 14px', borderRadius: 20,
                border: `1px solid ${filter === f.key ? 'var(--accent)' : 'var(--border)'}`,
                background: filter === f.key ? 'rgba(124,110,247,0.12)' : 'transparent',
                color: filter === f.key ? 'var(--accent)' : 'var(--muted)',
                fontSize: 12, cursor: 'pointer', fontWeight: filter === f.key ? 600 : 400,
                transition: 'all 0.15s ease',
              }}>
                {f.label}
              </button>
            ))}
          </div>
        )}

        {/* Cards grid */}
        {loading ? (
          <div className="empty-state">
            <div className="typing-indicator"><div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" /></div>
            <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 10 }}>Loading flashcards…</div>
          </div>
        ) : filteredCards.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><i className="bi bi-card-text" /></div>
            <div className="empty-title">
              {cards.length === 0 ? 'No flashcards yet' : `No ${filter} cards`}
            </div>
            <div className="empty-desc">
              {cards.length === 0
                ? 'Click "Generate" to let AI create flashcards, or add them manually.'
                : 'Try a different filter.'}
            </div>
            {cards.length === 0 && (
              <button className="btn-primary-custom" style={{ marginTop: 12 }}
                onClick={() => setShowGenForm(true)}>
                <i className="bi bi-stars" /> Generate Flashcards
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {filteredCards.map(card => (
              <FlashCard
                key={card._id}
                card={card}
                isDue={new Date(card.nextReview) <= now}
                onDelete={handleDelete}
                onReviewed={fetchCards}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}