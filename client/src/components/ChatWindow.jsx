import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useApp } from '../context/AppContext';
import MessageBubble from './MessageBubble';

const SUGGESTIONS = [
  'Explain a key concept',
  'Give me a practice problem',
  'Summarize this topic',
  'What are common mistakes?',
];

export default function ChatWindow() {
  const {
    messages, isTyping, streamingText,
    currentSubject, sendMessage, ollamaStatus, ragMode,
  } = useApp();

  const [input, setInput] = useState('');
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, streamingText]);

  const handleSend = async () => {
    const val = input.trim();
    if (!val || isTyping) return;
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    await sendMessage(val);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleInput = (e) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
  };

  if (!currentSubject) return (
    <div className="empty-state" style={{ flex: 1 }}>
      <div className="empty-icon"><i className="bi bi-chat-dots" /></div>
      <div className="empty-title">Select a Subject</div>
      <div className="empty-desc">Choose a subject from the sidebar to start chatting with your AI tutor.</div>
    </div>
  );

  return (
    <div className="chat-area">
      {/* Ollama warning */}
      {!ollamaStatus.running && (
        <div style={{
          background: 'rgba(249,168,69,0.1)', borderBottom: '1px solid rgba(249,168,69,0.2)',
          padding: '8px 20px', display: 'flex', alignItems: 'center', gap: 8,
          fontSize: 13, color: 'var(--warning)',
        }}>
          <i className="bi bi-exclamation-triangle-fill" />
          Ollama offline — run <code style={{ background: 'rgba(0,0,0,0.25)', padding: '1px 6px', borderRadius: 4 }}>ollama serve</code>
        </div>
      )}

      <div className="messages-container">
        {messages.length === 0 && !isTyping && (
          <div className="empty-state">
            <div className="empty-icon" style={{
              background: currentSubject.color + '20',
              borderColor: currentSubject.color + '40',
            }}>
              <i className={`bi ${currentSubject.icon}`} style={{ color: currentSubject.color }} />
            </div>
            <div className="empty-title">Chat about {currentSubject.name}</div>
            <div className="empty-desc">
              Ask questions, get explanations, or request examples.
              <span style={{ color: ollamaStatus.running ? 'var(--teal)' : 'var(--warning)', display: 'block', marginTop: 4 }}>
                <i className="bi bi-circle-fill" style={{ fontSize: 7, marginRight: 5 }} />
                {ollamaStatus.running ? 'AI ready' : 'AI offline'}
              </span>
            </div>
            <div className="welcome-grid" style={{ maxWidth: 400 }}>
              {SUGGESTIONS.map(q => (
                <div key={q} className="welcome-card" onClick={() => { setInput(q); textareaRef.current?.focus(); }}>
                  <i className="bi bi-lightning-charge" />
                  <span>{q}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => <MessageBubble key={i} message={msg} />)}

        {/* Streaming bubble */}
        {isTyping && streamingText && (
          <div className="message-row ai">
            <div className="message-avatar ai"><i className="bi bi-stars" /></div>
            <div className="message-bubble">
              <div className="bubble-content">
                <ReactMarkdown
                  components={{
                    code({ inline, className, children, ...props }) {
                      const lang = /language-(\w+)/.exec(className || '');
                      if (inline) return <code className="inline-code" {...props}>{children}</code>;
                      return (
                        <div className="code-block">
                          {lang && <div className="code-lang-label">{lang[1]}</div>}
                          <code {...props}>{children}</code>
                        </div>
                      );
                    },
                    p: ({ children }) => <p style={{ margin: '0 0 8px' }}>{children}</p>,
                    ul: ({ children }) => <ul style={{ paddingLeft: 18, margin: '6px 0' }}>{children}</ul>,
                    li: ({ children }) => <li style={{ marginBottom: 4 }}>{children}</li>,
                  }}
                >
                  {streamingText}
                </ReactMarkdown>
                <span style={{
                  display: 'inline-block', width: 8, height: 14,
                  background: 'var(--accent)', marginLeft: 2,
                  borderRadius: 2, animation: 'cursorBlink 0.8s infinite',
                  verticalAlign: 'middle',
                }} />
              </div>
            </div>
          </div>
        )}

        {/* Typing dots */}
        {isTyping && !streamingText && (
          <div className="message-row ai">
            <div className="message-avatar ai"><i className="bi bi-stars" /></div>
            <div className="typing-indicator">
              <div className="typing-dot" />
              <div className="typing-dot" />
              <div className="typing-dot" />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* RAG sources badge */}
      {ragMode && (
        <div style={{
          padding: '6px 20px', background: 'rgba(86,207,178,0.06)',
          borderTop: '1px solid rgba(86,207,178,0.15)',
          display: 'flex', alignItems: 'center', gap: 8,
          fontSize: 12, color: 'var(--teal)',
        }}>
          <i className="bi bi-file-earmark-check" />
          RAG mode active — answering from your uploaded notes
        </div>
      )}

      {/* Input area */}
      <div className="chat-input-area">
        <div className="chat-input-wrap">
          <textarea
            ref={textareaRef}
            className="chat-textarea"
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder={isTyping ? 'AI is responding…' : `Ask about ${currentSubject.name}…`}
            rows={1}
            disabled={isTyping}
          />
          <button className="send-btn" onClick={handleSend} disabled={!input.trim() || isTyping}>
            {isTyping
              ? <i className="bi bi-stop-circle" style={{ fontSize: 15 }} />
              : <i className="bi bi-send-fill" />
            }
          </button>
        </div>
        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6, textAlign: 'center' }}>
          Enter to send · Shift+Enter for new line
          {ollamaStatus.running && (
            <span style={{ marginLeft: 10, color: 'var(--teal)' }}>
              <i className="bi bi-circle-fill" style={{ fontSize: 7, marginRight: 4 }} />
              llama3.2
            </span>
          )}
          {ragMode && (
            <span style={{ marginLeft: 10, color: 'var(--teal)' }}>
              <i className="bi bi-file-earmark-text" style={{ marginRight: 4 }} />
              RAG
            </span>
          )}
        </div>
      </div>
    </div>
  );
}