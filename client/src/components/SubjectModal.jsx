import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';

const COLORS = ['#7c6ef7','#56cfb2','#f9a845','#e05c6e','#4da6ff','#c084fc','#34d399','#fb923c'];
const ICONS = ['bi-book','bi-calculator','bi-globe','bi-cpu','bi-flask','bi-music-note','bi-palette','bi-code-slash','bi-graph-up','bi-translate','bi-camera','bi-heart-pulse'];

export default function SubjectModal({ subject, onClose }) {
  const { createSubject, updateSubject } = useApp();
  const [name, setName] = useState(subject?.name || '');
  const [color, setColor] = useState(subject?.color || COLORS[0]);
  const [icon, setIcon] = useState(subject?.icon || ICONS[0]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (subject) { setName(subject.name); setColor(subject.color); setIcon(subject.icon); }
  }, [subject]);

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (subject) await updateSubject(subject._id, { name, color, icon });
      else await createSubject({ name, color, icon });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="modal-backdrop-custom" onClick={onClose} />
      <div style={{
        position: 'fixed', top: '50%', left: '50%',
        transform: 'translate(-50%,-50%)',
        background: 'var(--card)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius)', width: '420px', maxWidth: '90vw',
        zIndex: 1050, padding: '24px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h5 style={{ fontFamily: 'Syne', fontWeight: 700, margin: 0, color: 'var(--text)' }}>
            {subject ? 'Edit Subject' : 'New Subject'}
          </h5>
          <button className="icon-btn" onClick={onClose}><i className="bi bi-x" /></button>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label className="form-label-dark">Subject Name</label>
          <input
            className="form-control-dark"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. Mathematics, Physics..."
            autoFocus
            onKeyDown={e => e.key === 'Enter' && handleSave()}
          />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label className="form-label-dark">Color</label>
          <div className="color-options">
            {COLORS.map(c => (
              <button
                key={c}
                className={`color-dot-btn ${color === c ? 'selected' : ''}`}
                style={{ background: c }}
                onClick={() => setColor(c)}
              />
            ))}
          </div>
        </div>

        <div style={{ marginBottom: 24 }}>
          <label className="form-label-dark">Icon</label>
          <div className="icon-options">
            {ICONS.map(ic => (
              <button
                key={ic}
                className={`icon-opt-btn ${icon === ic ? 'selected' : ''}`}
                onClick={() => setIcon(ic)}
              >
                <i className={`bi ${ic}`} />
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary-custom" onClick={handleSave} disabled={saving || !name.trim()}>
            {saving ? <><i className="bi bi-hourglass-split" /> Saving…</> : <><i className="bi bi-check-lg" /> {subject ? 'Save Changes' : 'Create Subject'}</>}
          </button>
        </div>
      </div>
    </>
  );
}