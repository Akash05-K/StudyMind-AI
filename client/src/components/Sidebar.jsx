import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import SubjectModal from './SubjectModal';

export default function Sidebar() {
  const { subjects, currentSubject, selectSubject, deleteSubject, theme, toggleTheme, user, logout } = useApp();
  const [showModal, setShowModal] = useState(false);
  const [editSubject, setEditSubject] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubjectClick = (subject) => {
    selectSubject(subject);
    navigate(`/subject/${subject._id}`);
  };

  const handleEdit = (e, subject) => {
    e.stopPropagation();
    setEditSubject(subject);
    setShowModal(true);
  };

  const handleDelete = (e, id) => {
    e.stopPropagation();
    if (window.confirm('Delete this subject and all its chats?')) deleteSubject(id);
  };

  const avatarColors = ['#7c6ef7','#56cfb2','#f9a845','#e05c6e','#4da6ff','#c084fc'];
  const avatarColor = user ? avatarColors[user.username.charCodeAt(0) % avatarColors.length] : '#7c6ef7';

  return (
    <>
      <aside className="sidebar">
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="brand-icon"><i className="bi bi-stars" /></div>
          <div className="brand-name">Study<span>Mind</span> AI</div>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          <div
            className={`nav-item ${location.pathname === '/' ? 'active' : ''}`}
            onClick={() => navigate('/')}
          >
            <i className="bi bi-grid-1x2" /> Dashboard
          </div>
        </nav>

        {/* Subjects */}
        <div className="sidebar-subjects">
          <div className="sidebar-subjects-header">
            <span>Subjects</span>
          </div>

          {subjects.map(subject => (
            <div
              key={subject._id}
              className={`subject-item ${currentSubject?._id === subject._id ? 'active' : ''}`}
              onClick={() => handleSubjectClick(subject)}
            >
              <div className="subject-dot" style={{ background: subject.color }} />
              <div className="subject-info">
                <div className="subject-name">{subject.name}</div>
                <div className="subject-count">{subject.chatCount || 0} chats</div>
              </div>
              <div className="subject-actions">
                <button className="subject-action-btn" onClick={(e) => handleEdit(e, subject)}>
                  <i className="bi bi-pencil" />
                </button>
                <button className="subject-action-btn" onClick={(e) => handleDelete(e, subject._id)}>
                  <i className="bi bi-trash" />
                </button>
              </div>
            </div>
          ))}

          <button className="btn-add-subject" onClick={() => { setEditSubject(null); setShowModal(true); }}>
            <i className="bi bi-plus-lg" /> New Subject
          </button>
        </div>

        {/* Bottom section */}
        <div style={{ borderTop: '1px solid var(--border)', padding: '12px' }}>

          {/* User profile */}
          {user && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '8px 10px', marginBottom: 8,
              background: 'rgba(255,255,255,0.03)', borderRadius: 8,
            }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%',
                background: avatarColor, display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                fontFamily: 'Syne', fontWeight: 700, fontSize: 12,
                color: '#fff', flexShrink: 0,
              }}>
                {user.avatar || user.username.slice(0, 2).toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user.username}
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user.email}
                </div>
              </div>
            </div>
          )}

          {/* Theme toggle */}
          <button onClick={toggleTheme} style={{
            width: '100%', padding: '8px 10px', borderRadius: 8,
            border: '1px solid var(--border)', background: 'transparent',
            color: 'var(--muted)', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 8,
            fontSize: 13, transition: 'var(--transition)',
            fontFamily: 'DM Sans, sans-serif', marginBottom: 6,
          }}>
            <i className={`bi ${theme === 'dark' ? 'bi-sun' : 'bi-moon-stars'}`} style={{ fontSize: 14 }} />
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>

          {/* Logout */}
          <button onClick={logout} style={{
            width: '100%', padding: '8px 10px', borderRadius: 8,
            border: '1px solid rgba(224,92,110,0.2)', background: 'transparent',
            color: '#e05c6e', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 8,
            fontSize: 13, transition: 'var(--transition)',
            fontFamily: 'DM Sans, sans-serif',
          }}>
            <i className="bi bi-box-arrow-right" style={{ fontSize: 14 }} />
            Sign Out
          </button>
        </div>
      </aside>

      {showModal && (
        <SubjectModal
          subject={editSubject}
          onClose={() => { setShowModal(false); setEditSubject(null); }}
        />
      )}
    </>
  );
}