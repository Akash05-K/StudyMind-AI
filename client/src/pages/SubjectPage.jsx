import React, { useEffect, useState } from 'react';
import { useParams, useNavigate }      from 'react-router-dom';
import { useApp }                      from '../context/AppContext';
import ChatWindow                      from '../components/ChatWindow';
import PDFUploader                     from '../components/PDFUploader';

export default function SubjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    subjects, currentSubject, selectSubject,
    sessions, currentSession, selectSession,
    newChat, pinSession, deleteSession,
    ollamaStatus, ragMode, uploadCount, refreshUploadCount,
  } = useApp();

  const [showUploader, setShowUploader] = useState(false);

  useEffect(() => {
    if (!currentSubject || currentSubject._id !== id) {
      const found = subjects.find(s => s._id === id);
      if (found) selectSubject(found);
      else if (subjects.length > 0) navigate('/');
    }
  }, [id, subjects]);

  if (!currentSubject) return (
    <div className="empty-state" style={{ flex: 1, height: '100vh' }}>
      <div className="empty-icon"><i className="bi bi-hourglass-split" /></div>
      <div className="empty-title">Loading…</div>
    </div>
  );

  return (
    <>
      {/* Topbar */}
      <div style={{
        height: 56, minHeight: 56, background: 'var(--sidebar)',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', padding: '0 16px', gap: 10,
        flexWrap: 'nowrap', overflow: 'hidden',
      }}>
        <div style={{
          width: 28, height: 28, borderRadius: 7, background: currentSubject.color,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff', fontSize: 13, flexShrink: 0,
        }}>
          <i className={`bi ${currentSubject.icon}`} />
        </div>

        <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 15, color: 'var(--text)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {currentSubject.name}
        </span>

        {/* RAG badge */}
        {uploadCount > 0 && (
          <span className={`badge-pill ${ragMode ? 'badge-teal' : 'badge-accent'}`} style={{ fontSize: 10, flexShrink: 0 }}>
            <i className="bi bi-file-earmark-text" />
            {ragMode ? 'RAG Active' : `${uploadCount} Note${uploadCount > 1 ? 's' : ''}`}
          </span>
        )}

        {/* AI status */}
        <span className={`badge-pill ${ollamaStatus.running ? 'badge-teal' : 'badge-warning'}`} style={{ fontSize: 10, flexShrink: 0 }}>
          <i className="bi bi-circle-fill" style={{ fontSize: 7 }} />
          {ollamaStatus.running ? 'AI Online' : 'AI Offline'}
        </span>

        {/* Upload notes button */}
        <button
          className="icon-btn"
          title="Upload Notes (PDF/TXT)"
          onClick={() => setShowUploader(v => !v)}
          style={{ borderColor: showUploader ? 'var(--accent)' : undefined, color: showUploader ? 'var(--accent)' : undefined, flexShrink: 0 }}
        >
          <i className="bi bi-file-earmark-arrow-up" />
        </button>

       <button className="icon-btn" title="Summarizer" onClick={() => navigate(`/subject/${id}/summarizer`)} style={{ flexShrink: 0 }}>
  <i className="bi bi-file-text" />
</button>
<button className="icon-btn" title="Flashcards" onClick={() => navigate(`/subject/${id}/flashcards`)} style={{ flexShrink: 0 }}>
  <i className="bi bi-card-text" />
</button>
<button className="icon-btn" title="Quiz" onClick={() => navigate(`/subject/${id}/quiz`)} style={{ flexShrink: 0 }}>
  <i className="bi bi-patch-question" />
</button>
<button className="icon-btn" title="Progress" onClick={() => navigate(`/subject/${id}/progress`)} style={{ flexShrink: 0 }}>
  <i className="bi bi-graph-up" />
</button>
      </div>

      {/* Main layout */}
      <div className="chat-layout" style={{ flex: 1, height: 'calc(100vh - 56px)' }}>

        {/* Sessions panel */}
        <div className="sessions-panel">
          <div className="sessions-panel-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h6>Chats</h6>
            <button className="icon-btn" style={{ width: 26, height: 26, fontSize: 13 }} onClick={newChat} title="New chat">
              <i className="bi bi-plus" />
            </button>
          </div>

          <div className="sessions-list">
            {sessions.length === 0 && (
              <div style={{ padding: '20px 8px', textAlign: 'center', color: 'var(--muted)', fontSize: 12 }}>
                No chats yet.<br />Start one below.
              </div>
            )}

            {!currentSession && sessions.length > 0 && (
              <div className="session-item active">
                <div className="session-title" style={{ color: 'var(--accent)' }}>
                  <i className="bi bi-plus-circle" style={{ marginRight: 5, fontSize: 11 }} />
                  New Chat
                </div>
              </div>
            )}

            {sessions.map(sess => (
              <div
                key={sess._id}
                className={`session-item ${currentSession?._id === sess._id ? 'active' : ''}`}
                onClick={() => selectSession(sess)}
              >
                {sess.pinned && <span className="pin-badge"><i className="bi bi-pin-fill" /></span>}
                <div className="session-title">{sess.title || 'New Chat'}</div>
                <div className="session-date">
                  {new Date(sess.createdAt).toLocaleDateString()}
                  <span style={{ marginLeft: 5, color: 'var(--muted)' }}>· {sess.messages?.length || 0} msgs</span>
                </div>
                <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                  <button className="subject-action-btn" onClick={(e) => { e.stopPropagation(); pinSession(sess._id); }} style={{ fontSize: 10 }}>
                    <i className={`bi ${sess.pinned ? 'bi-pin-angle-fill' : 'bi-pin-angle'}`} />
                  </button>
                  <button className="subject-action-btn" onClick={(e) => { e.stopPropagation(); deleteSession(sess._id); }} style={{ fontSize: 10 }}>
                    <i className="bi bi-trash" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right side: uploader panel + chat */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

          {/* PDF Uploader panel (collapsible) */}
          {showUploader && (
            <div style={{
              background: 'var(--card)', borderBottom: '1px solid var(--border)',
              padding: '16px 20px', maxHeight: '40vh', overflowY: 'auto',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <h6 style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 13, color: 'var(--text)', margin: 0, display: 'flex', alignItems: 'center', gap: 7 }}>
                  <i className="bi bi-file-earmark-text" style={{ color: 'var(--accent)' }} />
                  Study Notes (RAG)
                </h6>
                <button className="icon-btn" style={{ width: 24, height: 24, fontSize: 12 }} onClick={() => setShowUploader(false)}>
                  <i className="bi bi-x" />
                </button>
              </div>
              <PDFUploader
                subjectId={id}
                onUploaded={() => refreshUploadCount(id)}
              />
            </div>
          )}

          <ChatWindow />
        </div>
      </div>
    </>
  );
}