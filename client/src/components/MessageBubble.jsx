import React from 'react';
import ReactMarkdown from 'react-markdown';
import { useApp } from '../context/AppContext';

export default function MessageBubble({ message }) {
  const { showToast } = useApp();
  const isUser = message.role === 'user';

  const copyContent = () => {
    navigator.clipboard.writeText(message.content);
    showToast('Copied to clipboard', 'success');
  };

  const formatTime = (ts) => {
    if (!ts) return '';
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className={`message-row ${isUser ? 'user' : 'ai'}`}>
      <div className={`message-avatar ${isUser ? 'user' : 'ai'}`}>
        <i className={`bi ${isUser ? 'bi-person' : 'bi-stars'}`} />
      </div>
      <div className="message-bubble">
        <div className="bubble-content">
          {isUser ? (
            <span style={{ whiteSpace: 'pre-wrap' }}>{message.content}</span>
          ) : (
            <ReactMarkdown
              components={{
                code({ node, inline, className, children, ...props }) {
                  const lang = /language-(\w+)/.exec(className || '');
                  if (inline) {
                    return <code className="inline-code" {...props}>{children}</code>;
                  }
                  return (
                    <div className="code-block">
                      {lang && <div className="code-lang-label">{lang[1]}</div>}
                      <code {...props}>{children}</code>
                    </div>
                  );
                },
                p: ({ children }) => (
                  <p style={{ margin: '0 0 8px', lineHeight: 1.65 }}>{children}</p>
                ),
                ul: ({ children }) => (
                  <ul style={{ paddingLeft: 18, margin: '6px 0' }}>{children}</ul>
                ),
                ol: ({ children }) => (
                  <ol style={{ paddingLeft: 18, margin: '6px 0' }}>{children}</ol>
                ),
                li: ({ children }) => (
                  <li style={{ marginBottom: 4 }}>{children}</li>
                ),
                strong: ({ children }) => (
                  <strong style={{ fontWeight: 700 }}>{children}</strong>
                ),
                h1: ({ children }) => (
                  <h3 style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 16, margin: '10px 0 6px', color: 'var(--text)' }}>{children}</h3>
                ),
                h2: ({ children }) => (
                  <h4 style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 15, margin: '8px 0 5px', color: 'var(--text)' }}>{children}</h4>
                ),
                h3: ({ children }) => (
                  <h5 style={{ fontFamily: 'Syne', fontWeight: 600, fontSize: 14, margin: '6px 0 4px', color: 'var(--text)' }}>{children}</h5>
                ),
                blockquote: ({ children }) => (
                  <blockquote style={{
                    borderLeft: '3px solid var(--accent)',
                    paddingLeft: 12, margin: '8px 0',
                    color: 'var(--muted)', fontStyle: 'italic',
                  }}>{children}</blockquote>
                ),
              }}
            >
              {message.content}
            </ReactMarkdown>
          )}
        </div>
        <div className="bubble-time">{formatTime(message.timestamp)}</div>
        <div className="bubble-actions">
          <button className="bubble-action-btn" onClick={copyContent}>
            <i className="bi bi-copy" /> Copy
          </button>
          {!isUser && (
            <button className="bubble-action-btn">
              <i className="bi bi-arrow-clockwise" /> Retry
            </button>
          )}
        </div>
      </div>
    </div>
  );
}