import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useApp } from '../context/AppContext';
import { QuizLineChart, StudyBarChart } from '../components/ProgressChart';

export default function ProgressPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { subjects, currentSubject, selectSubject } = useApp();

  const [stats, setStats]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentSubject || currentSubject._id !== id) {
      const found = subjects.find(s => s._id === id);
      if (found) selectSubject(found);
      else if (subjects.length > 0) navigate('/');
    }
  }, [id, subjects]);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`/api/progress/${id}`);
      if (data.success) setStats(data.data);
    } catch {}
    setLoading(false);
  }, [id]);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  const scoreColor = (pct) => {
    if (pct >= 70) return '#56cfb2';
    if (pct >= 40) return '#f9a845';
    return '#e05c6e';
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
          Progress — {currentSubject?.name}
        </span>
        <button className="icon-btn" onClick={fetchStats} title="Refresh">
          <i className="bi bi-arrow-clockwise" />
        </button>
      </div>

      <div className="page-content" style={{ height: 'calc(100vh - 56px)', overflowY: 'auto' }}>
        {loading ? (
          <div className="empty-state">
            <div className="typing-indicator">
              <div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" />
            </div>
            <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 10 }}>Loading progress…</div>
          </div>
        ) : !stats ? (
          <div className="empty-state">
            <div className="empty-icon"><i className="bi bi-graph-up" /></div>
            <div className="empty-title">No data yet</div>
            <div className="empty-desc">Start chatting, taking quizzes, and reviewing flashcards to see your progress.</div>
          </div>
        ) : (
          <div style={{ maxWidth: 900, margin: '0 auto' }}>

            {/* Stat cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14, marginBottom: 28 }}>
              {[
                {
                  icon: 'bi-chat-dots', color: 'var(--accent)',
                  bg: 'rgba(124,110,247,0.12)',
                  label: 'Total Chats', value: stats.totalChats,
                },
                {
                  icon: 'bi-trophy', color: scoreColor(stats.avgQuizScore),
                  bg: `${scoreColor(stats.avgQuizScore)}20`,
                  label: 'Avg Quiz Score', value: stats.avgQuizScore + '%',
                },
                {
                  icon: 'bi-card-text', color: 'var(--teal)',
                  bg: 'rgba(86,207,178,0.12)',
                  label: 'Cards Due', value: stats.flashcardsDue,
                  sub: `of ${stats.totalFlashcards} total`,
                },
                {
                  icon: 'bi-fire', color: '#f9a845',
                  bg: 'rgba(249,168,69,0.12)',
                  label: 'Study Streak', value: stats.streak + (stats.streak === 1 ? ' day' : ' days'),
                },
                {
                  icon: 'bi-patch-question', color: '#c084fc',
                  bg: 'rgba(192,132,252,0.12)',
                  label: 'Quizzes Taken', value: stats.totalQuizzes,
                },
                {
                  icon: 'bi-collection', color: 'var(--teal)',
                  bg: 'rgba(86,207,178,0.12)',
                  label: 'Flashcards', value: stats.totalFlashcards,
                },
              ].map(s => (
                <div key={s.label} className="stat-card">
                  <div className="stat-icon" style={{ background: s.bg, color: s.color }}>
                    <i className={`bi ${s.icon}`} />
                  </div>
                  <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                  {s.sub && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{s.sub}</div>}
                </div>
              ))}
            </div>

            {/* Charts row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>

              {/* Quiz score line chart */}
              <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div>
                    <h6 style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 13, color: 'var(--text)', margin: 0 }}>
                      Quiz Score Trend
                    </h6>
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>Last 10 quizzes</div>
                  </div>
                  <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 22, color: scoreColor(stats.avgQuizScore) }}>
                    {stats.avgQuizScore}%
                  </span>
                </div>
                <QuizLineChart data={stats.quizScores} />
              </div>

              {/* Study minutes bar chart */}
              <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div>
                    <h6 style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 13, color: 'var(--text)', margin: 0 }}>
                      Study Minutes
                    </h6>
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>This week</div>
                  </div>
                  <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 22, color: 'var(--teal)' }}>
                    {stats.weekMinutes.reduce((s, d) => s + d.minutes, 0)}m
                  </span>
                </div>
                <StudyBarChart data={stats.weekMinutes} />
              </div>
            </div>

            {/* Weak topics */}
            {stats.weakTopics?.length > 0 && (
              <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: 20, marginBottom: 24 }}>
                <h6 style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 13, color: 'var(--text)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <i className="bi bi-exclamation-triangle" style={{ color: 'var(--warning)' }} />
                  Weak Topics
                  <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 400 }}>— from wrong quiz answers</span>
                </h6>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {stats.weakTopics.map(({ topic, count }, i) => {
                    const maxCount = stats.weakTopics[0].count;
                    const pct = (count / maxCount) * 100;
                    return (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 20, fontSize: 11, color: 'var(--muted)', textAlign: 'right', flexShrink: 0 }}>
                          #{i + 1}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 13, color: 'var(--text)', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {topic}
                          </div>
                          <div style={{ height: 4, background: 'var(--border)', borderRadius: 4 }}>
                            <div style={{ height: '100%', borderRadius: 4, background: 'var(--warning)', width: `${pct}%`, transition: 'width 0.5s ease' }} />
                          </div>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--warning)', fontWeight: 600, flexShrink: 0 }}>
                          ×{count}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Recent activity */}
            {stats.entries?.length > 0 && (
              <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: 20 }}>
                <h6 style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 13, color: 'var(--text)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <i className="bi bi-clock-history" style={{ color: 'var(--accent)' }} />
                  Recent Activity
                </h6>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {stats.entries.slice(0, 8).map((e, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', gap: 14, padding: '10px 14px',
                      background: 'var(--bg)', borderRadius: 10, border: '1px solid var(--border)',
                    }}>
                      <div style={{ width: 36, height: 36, borderRadius: 9, background: 'rgba(124,110,247,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <i className="bi bi-calendar-check" style={{ color: 'var(--accent)', fontSize: 15 }} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 12.5, color: 'var(--text)', fontWeight: 500 }}>
                          {new Date(e.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2, display: 'flex', gap: 10 }}>
                          {e.quizScore > 0 && <span>Quiz: <strong style={{ color: scoreColor(e.quizScore) }}>{e.quizScore}%</strong></span>}
                          {e.studyMinutes > 0 && <span>{e.studyMinutes}m studied</span>}
                          {e.flashcardsReviewed > 0 && <span>{e.flashcardsReviewed} cards reviewed</span>}
                          {e.weakTopics?.length > 0 && <span style={{ color: 'var(--warning)' }}>{e.weakTopics.length} weak topics</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Empty state if no activity yet */}
            {stats.totalChats === 0 && stats.totalQuizzes === 0 && stats.totalFlashcards === 0 && (
              <div className="empty-state" style={{ marginTop: 20 }}>
                <div className="empty-icon"><i className="bi bi-graph-up-arrow" /></div>
                <div className="empty-title">Start studying to see progress</div>
                <div className="empty-desc">Chat with AI, take quizzes, and review flashcards to track your learning journey.</div>
                <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                  <button className="btn-primary-custom" onClick={() => navigate(`/subject/${id}`)}>
                    <i className="bi bi-chat-dots" /> Start Chatting
                  </button>
                  <button className="btn-ghost" onClick={() => navigate(`/subject/${id}/quiz`)}>
                    <i className="bi bi-patch-question" /> Take a Quiz
                  </button>
                </div>
              </div>
            )}

          </div>
        )}
      </div>
    </>
  );
}