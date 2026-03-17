import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import SubjectModal from '../components/SubjectModal';

export default function Dashboard() {
  const { subjects, selectSubject } = useApp();
  const [showModal, setShowModal] = useState(false);
  const navigate = useNavigate();

  const handleSubjectClick = (subject) => {
    selectSubject(subject);
    navigate(`/subject/${subject._id}`);
  };

  const totalChats = subjects.reduce((sum, s) => sum + (s.chatCount || 0), 0);

  return (
    <>
      <div style={{ padding: '0 20px', height: 56, minHeight: 56, background: 'var(--sidebar)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 16, color: 'var(--text)' }}>Dashboard</span>
        <button className="btn-primary-custom" onClick={() => setShowModal(true)}>
          <i className="bi bi-plus-lg" /> New Subject
        </button>
      </div>

      <div className="page-content">
        {/* Stats Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 14, marginBottom: 28 }}>
          {[
            { icon: 'bi-journal-bookmark', color: 'var(--accent)', label: 'Subjects', value: subjects.length, bg: 'rgba(124,110,247,0.12)' },
            { icon: 'bi-chat-dots', color: 'var(--teal)', label: 'Total Chats', value: totalChats, bg: 'rgba(86,207,178,0.12)' },
            { icon: 'bi-lightning-charge', color: 'var(--warning)', label: 'Flashcards', value: '—', bg: 'rgba(249,168,69,0.12)' },
            { icon: 'bi-trophy', color: '#e05c6e', label: 'Quiz Score', value: '—', bg: 'rgba(224,92,110,0.12)' },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className="stat-icon" style={{ background: s.bg, color: s.color }}>
                <i className={`bi ${s.icon}`} />
              </div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Subjects Grid */}
        <div style={{ marginBottom: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h5 style={{ fontFamily: 'Syne', fontWeight: 700, color: 'var(--text)', margin: 0 }}>Your Subjects</h5>
        </div>

        {subjects.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><i className="bi bi-journal-plus" /></div>
            <div className="empty-title">No subjects yet</div>
            <div className="empty-desc">Create your first subject to start studying with AI.</div>
            <button className="btn-primary-custom" style={{ marginTop: 8 }} onClick={() => setShowModal(true)}>
              <i className="bi bi-plus-lg" /> Create Subject
            </button>
          </div>
        ) : (
          <div className="subject-grid">
            {subjects.map(subject => (
              <div
                key={subject._id}
                className="subject-card"
                style={{ '--subject-color': subject.color }}
                onClick={() => handleSubjectClick(subject)}
              >
                <div className="s-icon" style={{ background: subject.color }}>
                  <i className={`bi ${subject.icon}`} />
                </div>
                <div className="s-name">{subject.name}</div>
                <div className="s-count">{subject.chatCount || 0} chats</div>
              </div>
            ))}
            <div
              className="subject-card"
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: '1px dashed var(--border)' }}
              onClick={() => setShowModal(true)}
            >
              <i className="bi bi-plus-circle" style={{ fontSize: 28, color: 'var(--muted)', marginBottom: 8 }} />
              <span style={{ fontSize: 13, color: 'var(--muted)' }}>Add Subject</span>
            </div>
          </div>
        )}
      </div>

      {showModal && <SubjectModal onClose={() => setShowModal(false)} />}
    </>
  );
}