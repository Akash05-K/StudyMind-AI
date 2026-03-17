import React, { useState } from 'react';
import axios from 'axios';

export default function FlashCard({ card, onDelete, onReviewed, isDue }) {
  const [flipped, setFlipped]   = useState(false);
  const [editing, setEditing]   = useState(false);
  const [front, setFront]       = useState(card.front);
  const [back, setBack]         = useState(card.back);
  const [difficulty, setDiff]   = useState(card.difficulty);
  const [saving, setSaving]     = useState(false);

  const diffColors = {
    Easy:   { bg: 'rgba(86,207,178,0.12)', color: '#56cfb2', border: 'rgba(86,207,178,0.25)' },
    Medium: { bg: 'rgba(249,168,69,0.12)', color: '#f9a845', border: 'rgba(249,168,69,0.25)' },
    Hard:   { bg: 'rgba(224,92,110,0.12)', color: '#e05c6e', border: 'rgba(224,92,110,0.25)' },
  };
  const dc = diffColors[card.difficulty] || diffColors.Medium;

  const handleReview = async (e, newDiff) => {
    e.stopPropagation();
    try {
      await axios.patch(`/api/flashcards/${card._id}/review`, { difficulty: newDiff });
      if (onReviewed) onReviewed();
    } catch {}
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`/api/flashcards/${card._id}`, { front, back, difficulty });
      setEditing(false);
      if (onReviewed) onReviewed();
    } catch {}
    setSaving(false);
  };

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this flashcard?')) return;
    try {
      await axios.delete(`/api/flashcards/${card._id}`);
      if (onDelete) onDelete(card._id);
    } catch {}
  };

  if (editing) {
    return (
      <div style={{
        background: 'var(--card)', border: '1px solid var(--accent)',
        borderRadius: 14, padding: 20, display: 'flex', flexDirection: 'column', gap: 12,
        minHeight: 260,
      }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
          Edit Card
        </div>
        <div>
          <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>FRONT</label>
          <textarea
            value={front}
            onChange={e => setFront(e.target.value)}
            style={{
              width: '100%', background: 'var(--bg)', border: '1px solid var(--border)',
              borderRadius: 8, padding: '8px 10px', color: 'var(--text)',
              fontFamily: 'DM Sans, sans-serif', fontSize: 13, resize: 'vertical', minHeight: 60,
            }}
          />
        </div>
        <div>
          <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>BACK</label>
          <textarea
            value={back}
            onChange={e => setBack(e.target.value)}
            style={{
              width: '100%', background: 'var(--bg)', border: '1px solid var(--border)',
              borderRadius: 8, padding: '8px 10px', color: 'var(--text)',
              fontFamily: 'DM Sans, sans-serif', fontSize: 13, resize: 'vertical', minHeight: 80,
            }}
          />
        </div>
        <div>
          <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 6 }}>DIFFICULTY</label>
          <div style={{ display: 'flex', gap: 6 }}>
            {['Easy', 'Medium', 'Hard'].map(d => (
              <button key={d} onClick={() => setDiff(d)} style={{
                padding: '4px 12px', borderRadius: 20, border: `1px solid ${diffColors[d].border}`,
                background: difficulty === d ? diffColors[d].bg : 'transparent',
                color: diffColors[d].color, fontSize: 12, cursor: 'pointer',
                fontWeight: difficulty === d ? 600 : 400,
              }}>
                {d}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
          <button onClick={() => setEditing(false)} style={{
            flex: 1, padding: '7px', borderRadius: 8, border: '1px solid var(--border)',
            background: 'transparent', color: 'var(--muted)', fontSize: 13, cursor: 'pointer',
          }}>Cancel</button>
          <button onClick={handleSave} disabled={saving} style={{
            flex: 1, padding: '7px', borderRadius: 8, border: 'none',
            background: 'var(--accent)', color: '#fff', fontSize: 13, cursor: 'pointer',
          }}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ perspective: '1000px', minHeight: 260, cursor: 'pointer' }} onClick={() => setFlipped(f => !f)}>
      <div style={{
        position: 'relative', width: '100%', height: '100%', minHeight: 260,
        transformStyle: 'preserve-3d',
        transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        transition: 'transform 0.45s cubic-bezier(0.4, 0, 0.2, 1)',
      }}>

        {/* FRONT */}
        <div style={{
          position: 'absolute', inset: 0, backfaceVisibility: 'hidden',
          background: 'var(--card)', border: `1px solid ${isDue ? 'rgba(124,110,247,0.4)' : 'var(--border)'}`,
          borderRadius: 14, padding: 20, display: 'flex', flexDirection: 'column',
        }}>
          {/* Top row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span style={{ fontSize: 10, color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              Question
            </span>
            <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
              {isDue && (
                <span style={{ fontSize: 10, background: 'rgba(124,110,247,0.15)', color: 'var(--accent)', padding: '2px 7px', borderRadius: 20, fontWeight: 600 }}>
                  Due
                </span>
              )}
              <span style={{ fontSize: 10, background: dc.bg, color: dc.color, padding: '2px 8px', borderRadius: 20, fontWeight: 600, border: `1px solid ${dc.border}` }}>
                {card.difficulty}
              </span>
            </div>
          </div>

          {/* Question text */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
            <p style={{ fontSize: 15, color: 'var(--text)', lineHeight: 1.6, margin: 0, fontWeight: 500 }}>
              {card.front}
            </p>
          </div>

          {/* Bottom hint */}
          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>
              <i className="bi bi-arrow-repeat" style={{ marginRight: 4 }} />
              Click to reveal answer
            </span>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: 6, marginTop: 10 }} onClick={e => e.stopPropagation()}>
            <button onClick={(e) => { e.stopPropagation(); setEditing(true); }} style={{
              flex: 1, padding: '6px', borderRadius: 8, border: '1px solid var(--border)',
              background: 'transparent', color: 'var(--muted)', fontSize: 12, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
            }}>
              <i className="bi bi-pencil" /> Edit
            </button>
            <button onClick={handleDelete} style={{
              padding: '6px 10px', borderRadius: 8, border: '1px solid rgba(224,92,110,0.2)',
              background: 'transparent', color: '#e05c6e', fontSize: 12, cursor: 'pointer',
            }}>
              <i className="bi bi-trash" />
            </button>
          </div>
        </div>

        {/* BACK */}
        <div style={{
          position: 'absolute', inset: 0, backfaceVisibility: 'hidden',
          transform: 'rotateY(180deg)',
          background: 'var(--card)', border: '1px solid rgba(124,110,247,0.3)',
          borderRadius: 14, padding: 20, display: 'flex', flexDirection: 'column',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span style={{ fontSize: 10, color: 'var(--accent)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              Answer
            </span>
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>
              <i className="bi bi-arrow-repeat" style={{ marginRight: 4 }} />
              Click to flip back
            </span>
          </div>

          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
            <p style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.7, margin: 0 }}>
              {card.back}
            </p>
          </div>

          {/* Spaced repetition buttons */}
          <div style={{ marginTop: 14 }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', marginBottom: 8 }}>
              How well did you know this?
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {[
                { label: 'Hard', icon: 'bi-emoji-frown', d: 'Hard' },
                { label: 'Medium', icon: 'bi-emoji-neutral', d: 'Medium' },
                { label: 'Easy', icon: 'bi-emoji-smile', d: 'Easy' },
              ].map(({ label, icon, d }) => (
                <button key={d} onClick={(e) => handleReview(e, d)} style={{
                  flex: 1, padding: '7px 4px', borderRadius: 8,
                  border: `1px solid ${diffColors[d].border}`,
                  background: diffColors[d].bg, color: diffColors[d].color,
                  fontSize: 12, cursor: 'pointer', fontWeight: 500,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                }}>
                  <i className={`bi ${icon}`} /> {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}