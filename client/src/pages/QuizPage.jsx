import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useApp } from '../context/AppContext';

const QUESTION_TIME = 30; // seconds per question

export default function QuizPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { subjects, currentSubject, selectSubject, showToast } = useApp();

  // Setup state
  const [topic, setTopic]           = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [count, setCount]           = useState(10);
  const [generating, setGenerating] = useState(false);

  // Quiz state
  const [quiz, setQuiz]             = useState(null);
  const [phase, setPhase]           = useState('setup'); // setup | active | result
  const [currentQ, setCurrentQ]     = useState(0);
  const [answers, setAnswers]       = useState({});
  const [selected, setSelected]     = useState(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [timeLeft, setTimeLeft]     = useState(QUESTION_TIME);
  const [startTime, setStartTime]   = useState(null);

  // Result state
  const [result, setResult]         = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // History
  const [history, setHistory]       = useState([]);

  const timerRef = useRef(null);

  useEffect(() => {
    if (!currentSubject || currentSubject._id !== id) {
      const found = subjects.find(s => s._id === id);
      if (found) selectSubject(found);
      else if (subjects.length > 0) navigate('/');
    }
  }, [id, subjects]);

  useEffect(() => {
    fetchHistory();
  }, [id]);

  const fetchHistory = async () => {
    try {
      const { data } = await axios.get(`/api/quiz/${id}`);
      if (data.success) setHistory(data.data);
    } catch {}
  };

  // Timer logic
  useEffect(() => {
    if (phase !== 'active') return;
    clearInterval(timerRef.current);
    setTimeLeft(QUESTION_TIME);

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          // Auto advance on timeout
          handleNext(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [currentQ, phase]);

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setGenerating(true);
    try {
      const { data } = await axios.post('/api/quiz/generate', {
        subjectId: id, topic, difficulty, count,
      });
      if (data.success) {
        setQuiz(data.data);
        setAnswers({});
        setSelected(null);
        setCurrentQ(0);
        setShowExplanation(false);
        setStartTime(Date.now());
        setPhase('active');
      }
    } catch (err) {
  const msg = err.response?.data?.message || err.message || 'Quiz generation failed';
  showToast(msg, 'error');
  console.error('Quiz error:', err.response?.data || err.message);
}
    setGenerating(false);
  };

  const handleSelect = (optionIndex) => {
    if (showExplanation) return;
    setSelected(optionIndex);
    setAnswers(prev => ({ ...prev, [currentQ]: optionIndex }));
    setShowExplanation(true);
    clearInterval(timerRef.current);
  };

  const handleNext = useCallback((timeout = false) => {
    clearInterval(timerRef.current);
    if (timeout && selected === null) {
      setAnswers(prev => ({ ...prev, [currentQ]: -1 }));
    }

    const isLast = currentQ >= quiz.questions.length - 1;
    if (isLast) {
      handleSubmit();
      return;
    }

    setCurrentQ(prev => prev + 1);
    setSelected(null);
    setShowExplanation(false);
    setTimeLeft(QUESTION_TIME);
  }, [currentQ, quiz, selected]);

  const handleSubmit = async () => {
    clearInterval(timerRef.current);
    setSubmitting(true);
    const timeTaken = startTime ? Math.round((Date.now() - startTime) / 1000) : 0;
    const answersArr = quiz.questions.map((_, i) => answers[i] ?? -1);

    try {
      const { data } = await axios.post('/api/quiz/submit', {
        quizId: quiz._id,
        answers: answersArr,
        timeTaken,
        subjectId: id,
      });
      if (data.success) {
        setResult(data.data);
        setPhase('result');
        await fetchHistory();
      }
    } catch {
      showToast('Failed to submit quiz', 'error');
    }
    setSubmitting(false);
  };

  const resetQuiz = () => {
    setPhase('setup');
    setQuiz(null);
    setResult(null);
    setAnswers({});
    setSelected(null);
    setCurrentQ(0);
    setShowExplanation(false);
    clearInterval(timerRef.current);
  };

  const diffColors = { Easy: '#56cfb2', Medium: '#f9a845', Hard: '#e05c6e' };

  // ── SETUP PHASE ────────────────────────────────────────────────────────
  if (phase === 'setup') return (
    <>
      <div style={{
        height: 56, minHeight: 56, background: 'var(--sidebar)',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', padding: '0 20px', gap: 12,
      }}>
        <button className="icon-btn" onClick={() => navigate(`/subject/${id}`)}>
          <i className="bi bi-arrow-left" />
        </button>
        <div style={{ width: 26, height: 26, borderRadius: 6, background: currentSubject?.color || 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 12 }}>
          <i className={`bi ${currentSubject?.icon || 'bi-book'}`} />
        </div>
        <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 15, color: 'var(--text)', flex: 1 }}>
          Quiz — {currentSubject?.name}
        </span>
      </div>

      <div className="page-content" style={{ height: 'calc(100vh - 56px)', overflowY: 'auto' }}>
        <div style={{ maxWidth: 600, margin: '0 auto' }}>

          {/* Quiz setup card */}
          <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 16, padding: 28, marginBottom: 24 }}>
            <h5 style={{ fontFamily: 'Syne', fontWeight: 700, color: 'var(--text)', marginBottom: 6 }}>
              <i className="bi bi-patch-question" style={{ color: 'var(--accent)', marginRight: 10 }} />
              Generate Quiz
            </h5>
            <p style={{ color: 'var(--muted)', fontSize: 13.5, marginBottom: 24 }}>
              AI will generate MCQ questions with explanations.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Topic */}
              <div>
                <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 6, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Topic
                </label>
                <input
                  value={topic}
                  onChange={e => setTopic(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleGenerate()}
                  placeholder={`e.g. ${currentSubject?.name} concepts`}
                  style={{
                    width: '100%', background: 'var(--bg)', border: '1px solid var(--border)',
                    borderRadius: 10, padding: '11px 14px', color: 'var(--text)',
                    fontFamily: 'DM Sans, sans-serif', fontSize: 14, outline: 'none',
                  }}
                />
              </div>

              {/* Difficulty */}
              <div>
                <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Difficulty
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['Easy', 'Medium', 'Hard'].map(d => (
                    <button key={d} onClick={() => setDifficulty(d)} style={{
                      flex: 1, padding: '10px', borderRadius: 10,
                      border: `1px solid ${difficulty === d ? diffColors[d] : 'var(--border)'}`,
                      background: difficulty === d ? `${diffColors[d]}18` : 'transparent',
                      color: difficulty === d ? diffColors[d] : 'var(--muted)',
                      fontSize: 13, cursor: 'pointer', fontWeight: difficulty === d ? 600 : 400,
                      transition: 'all 0.15s ease',
                    }}>
                      {d === 'Easy' && '😊 '}
                      {d === 'Medium' && '🤔 '}
                      {d === 'Hard' && '🔥 '}
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              {/* Question count */}
              <div>
                <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Number of Questions
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[5, 10, 15].map(n => (
                    <button key={n} onClick={() => setCount(n)} style={{
                      flex: 1, padding: '10px', borderRadius: 10,
                      border: `1px solid ${count === n ? 'var(--accent)' : 'var(--border)'}`,
                      background: count === n ? 'rgba(124,110,247,0.12)' : 'transparent',
                      color: count === n ? 'var(--accent)' : 'var(--muted)',
                      fontSize: 14, cursor: 'pointer', fontWeight: count === n ? 700 : 400,
                      transition: 'all 0.15s ease',
                    }}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <button
                className="btn-primary-custom"
                onClick={handleGenerate}
                disabled={generating || !topic.trim()}
                style={{ padding: '12px', fontSize: 15, justifyContent: 'center', borderRadius: 10 }}
              >
                {generating
                  ? <><i className="bi bi-hourglass-split" /> Generating Quiz…</>
                  : <><i className="bi bi-stars" /> Generate Quiz</>
                }
              </button>

              {generating && (
                <div style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" />
                  AI is crafting your questions…
                </div>
              )}
            </div>
          </div>

          {/* Quiz history */}
          {history.length > 0 && (
            <div>
              <h6 style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 13, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 12 }}>
                Recent Quizzes
              </h6>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {history.slice(0, 5).map(h => {
                  const pct = Math.round((h.score / h.totalQuestions) * 100);
                  return (
                    <div key={h._id} style={{
                      background: 'var(--card)', border: '1px solid var(--border)',
                      borderRadius: 10, padding: '12px 16px',
                      display: 'flex', alignItems: 'center', gap: 12,
                    }}>
                      <div style={{
                        width: 44, height: 44, borderRadius: '50%',
                        background: pct >= 70 ? 'rgba(86,207,178,0.15)' : pct >= 40 ? 'rgba(249,168,69,0.15)' : 'rgba(224,92,110,0.15)',
                        border: `2px solid ${pct >= 70 ? '#56cfb2' : pct >= 40 ? '#f9a845' : '#e05c6e'}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontFamily: 'Syne', fontWeight: 700, fontSize: 13,
                        color: pct >= 70 ? '#56cfb2' : pct >= 40 ? '#f9a845' : '#e05c6e',
                      }}>
                        {pct}%
                      </div>
                      <div>
                        <div style={{ fontSize: 13.5, color: 'var(--text)', fontWeight: 500 }}>
                          {h.score}/{h.totalQuestions} correct
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                          {new Date(h.createdAt).toLocaleDateString()} · {Math.round(h.timeTaken / 60)}m {h.timeTaken % 60}s
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );

  // ── ACTIVE QUIZ PHASE ──────────────────────────────────────────────────
  if (phase === 'active') {
    const q = quiz.questions[currentQ];
    const isLast = currentQ === quiz.questions.length - 1;

    return (
      <>
        <div style={{
          height: 56, minHeight: 56, background: 'var(--sidebar)',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', padding: '0 20px', gap: 12,
        }}>
          <button className="icon-btn" onClick={resetQuiz} title="Quit quiz">
            <i className="bi bi-x-lg" />
          </button>
          <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 15, color: 'var(--text)', flex: 1 }}>
            Quiz — {currentSubject?.name}
          </span>
          <span className="badge-pill badge-accent">
            {Object.keys(answers).length}/{quiz.questions.length} answered
          </span>
        </div>

        <div className="page-content" style={{ height: 'calc(100vh - 56px)', overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: '100%', maxWidth: 680 }}>

            {/* Question card */}
            <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 16, padding: 28, marginBottom: 16 }}>
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
                      Question {currentQ + 1} of {quiz.questions.length}
                    </span>
                    <span style={{ fontSize: 11, background: `${diffColors[difficulty]}18`, color: diffColors[difficulty], padding: '2px 8px', borderRadius: 20, fontWeight: 600 }}>
                      {difficulty}
                    </span>
                  </div>
                  {/* Progress bar */}
                  <div style={{ height: 4, background: 'var(--border)', borderRadius: 4 }}>
                    <div style={{ height: '100%', borderRadius: 4, background: 'var(--accent)', width: `${((currentQ + 1) / quiz.questions.length) * 100}%`, transition: 'width 0.3s ease' }} />
                  </div>
                </div>

                {/* Timer */}
                <div style={{
                  marginLeft: 20, width: 48, height: 48, borderRadius: '50%',
                  border: `3px solid ${timeLeft > 15 ? 'var(--teal)' : timeLeft > 8 ? 'var(--warning)' : '#e05c6e'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: 'Syne', fontWeight: 700, fontSize: 15,
                  color: timeLeft > 15 ? 'var(--teal)' : timeLeft > 8 ? 'var(--warning)' : '#e05c6e',
                  transition: 'border-color 0.3s, color 0.3s',
                  flexShrink: 0,
                }}>
                  {timeLeft}
                </div>
              </div>

              {/* Question text */}
              <div style={{ fontSize: 17, fontWeight: 600, color: 'var(--text)', lineHeight: 1.6, marginBottom: 24, fontFamily: 'Syne, sans-serif' }}>
                {q.question}
              </div>

              {/* Options */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {q.options.map((opt, i) => {
                  let bg = 'var(--bg)', border = 'var(--border)', color = 'var(--text)', fw = 400;
                  if (showExplanation) {
                    if (i === q.correct) { bg = 'rgba(86,207,178,0.12)'; border = '#56cfb2'; color = '#56cfb2'; fw = 600; }
                    else if (i === selected && selected !== q.correct) { bg = 'rgba(224,92,110,0.12)'; border = '#e05c6e'; color = '#e05c6e'; fw = 600; }
                    else { color = 'var(--muted)'; }
                  } else if (selected === i) {
                    bg = 'rgba(124,110,247,0.12)'; border = 'var(--accent)'; color = 'var(--accent)'; fw = 500;
                  }

                  return (
                    <button key={i} onClick={() => handleSelect(i)} disabled={showExplanation} style={{
                      width: '100%', padding: '12px 16px', borderRadius: 10,
                      border: `1px solid ${border}`, background: bg, color, fontWeight: fw,
                      fontSize: 14, cursor: showExplanation ? 'default' : 'pointer',
                      textAlign: 'left', transition: 'all 0.15s ease',
                      display: 'flex', alignItems: 'center', gap: 12,
                      fontFamily: 'DM Sans, sans-serif',
                    }}>
                      <span style={{
                        width: 26, height: 26, borderRadius: '50%', flexShrink: 0,
                        background: showExplanation
                          ? i === q.correct ? 'rgba(86,207,178,0.2)'
                          : i === selected && i !== q.correct ? 'rgba(224,92,110,0.2)' : 'rgba(255,255,255,0.04)'
                          : selected === i ? 'rgba(124,110,247,0.2)' : 'rgba(255,255,255,0.04)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 11, fontWeight: 700,
                      }}>
                        {showExplanation
                          ? i === q.correct ? '✓' : i === selected ? '✗' : String.fromCharCode(65 + i)
                          : selected === i ? '●' : String.fromCharCode(65 + i)
                        }
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>

              {/* Explanation */}
              {showExplanation && q.explanation && (
                <div style={{ marginTop: 16, padding: '12px 16px', background: 'rgba(124,110,247,0.08)', borderRadius: 10, border: '1px solid rgba(124,110,247,0.2)' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    <i className="bi bi-lightbulb" style={{ marginRight: 5 }} /> Explanation
                  </div>
                  <div style={{ fontSize: 13.5, color: 'var(--text)', lineHeight: 1.6 }}>
                    {q.explanation}
                  </div>
                </div>
              )}
            </div>

            {/* Next button */}
            {showExplanation && (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button className="btn-primary-custom" onClick={() => handleNext(false)} disabled={submitting} style={{ padding: '11px 28px', fontSize: 14 }}>
                  {isLast
                    ? submitting ? 'Submitting…' : <><i className="bi bi-check-lg" /> Finish Quiz</>
                    : <><i className="bi bi-arrow-right" /> Next Question</>
                  }
                </button>
              </div>
            )}
          </div>
        </div>
      </>
    );
  }

  // ── RESULT PHASE ───────────────────────────────────────────────────────
  if (phase === 'result' && result) {
    const pct = result.percentage;
    const scoreColor = pct >= 70 ? '#56cfb2' : pct >= 40 ? '#f9a845' : '#e05c6e';
    const scoreEmoji = pct >= 80 ? '🎉' : pct >= 60 ? '👍' : pct >= 40 ? '📚' : '💪';
    const mins = Math.floor(result.timeTaken / 60);
    const secs = result.timeTaken % 60;

    return (
      <>
        <div style={{ height: 56, minHeight: 56, background: 'var(--sidebar)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 20px', gap: 12 }}>
          <button className="icon-btn" onClick={resetQuiz}><i className="bi bi-arrow-left" /></button>
          <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 15, color: 'var(--text)', flex: 1 }}>Quiz Results</span>
        </div>

        <div className="page-content" style={{ height: 'calc(100vh - 56px)', overflowY: 'auto' }}>
          <div style={{ maxWidth: 680, margin: '0 auto' }}>

            {/* Score card */}
            <div style={{ background: 'var(--card)', border: `1px solid ${scoreColor}40`, borderRadius: 16, padding: 32, marginBottom: 24, textAlign: 'center' }}>
              <div style={{ fontSize: 48, marginBottom: 8 }}>{scoreEmoji}</div>
              <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: 52, color: scoreColor, lineHeight: 1 }}>
                {pct}%
              </div>
              <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 6 }}>
                {result.score} out of {result.total} correct
              </div>

              {/* Stats row */}
              <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 20 }}>
                {[
                  { icon: 'bi-check-circle', color: '#56cfb2', label: 'Correct', value: result.score },
                  { icon: 'bi-x-circle', color: '#e05c6e', label: 'Wrong', value: result.total - result.score },
                  { icon: 'bi-clock', color: 'var(--muted)', label: 'Time', value: `${mins}m ${secs}s` },
                ].map(s => (
                  <div key={s.label} style={{ textAlign: 'center' }}>
                    <i className={`bi ${s.icon}`} style={{ color: s.color, fontSize: 20, display: 'block', marginBottom: 4 }} />
                    <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 18, color: s.color }}>{s.value}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.label}</div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 24 }}>
                <button className="btn-primary-custom" onClick={resetQuiz} style={{ padding: '10px 24px' }}>
                  <i className="bi bi-arrow-repeat" /> Try Again
                </button>
                <button className="btn-ghost" onClick={() => navigate(`/subject/${id}`)}>
                  <i className="bi bi-chat-dots" /> Back to Chat
                </button>
              </div>
            </div>

            {/* Weak topics */}
            {result.weakTopics?.length > 0 && (
              <div style={{ background: 'var(--card)', border: '1px solid rgba(249,168,69,0.2)', borderRadius: 12, padding: 20, marginBottom: 20 }}>
                <h6 style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 13, color: 'var(--warning)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 7 }}>
                  <i className="bi bi-exclamation-triangle" /> Topics to Review
                </h6>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {result.weakTopics.map((t, i) => (
                    <div key={i} style={{ fontSize: 13, color: 'var(--text)', padding: '7px 12px', background: 'rgba(249,168,69,0.06)', borderRadius: 8, border: '1px solid rgba(249,168,69,0.1)' }}>
                      <i className="bi bi-dot" style={{ color: 'var(--warning)' }} /> {t}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Detailed results */}
            <div>
              <h6 style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 13, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 12 }}>
                Detailed Results
              </h6>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {result.results.map((r, i) => (
                  <div key={i} style={{
                    background: 'var(--card)', border: `1px solid ${r.isCorrect ? 'rgba(86,207,178,0.2)' : 'rgba(224,92,110,0.2)'}`,
                    borderRadius: 12, padding: 16, borderLeft: `3px solid ${r.isCorrect ? '#56cfb2' : '#e05c6e'}`,
                  }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
                      <span style={{ fontSize: 16, flexShrink: 0 }}>{r.isCorrect ? '✅' : '❌'}</span>
                      <div style={{ fontSize: 14, color: 'var(--text)', fontWeight: 500, lineHeight: 1.5 }}>
                        {r.question}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginLeft: 26 }}>
                      {r.options.map((opt, j) => (
                        <div key={j} style={{
                          fontSize: 13, padding: '5px 10px', borderRadius: 6,
                          background: j === r.correct ? 'rgba(86,207,178,0.1)' : j === r.userAnswer && !r.isCorrect ? 'rgba(224,92,110,0.1)' : 'transparent',
                          color: j === r.correct ? '#56cfb2' : j === r.userAnswer && !r.isCorrect ? '#e05c6e' : 'var(--muted)',
                          fontWeight: j === r.correct ? 600 : 400,
                        }}>
                          {String.fromCharCode(65 + j)}. {opt}
                          {j === r.correct && ' ✓'}
                          {j === r.userAnswer && !r.isCorrect && ' ✗'}
                        </div>
                      ))}
                    </div>
                    {r.explanation && (
                      <div style={{ marginTop: 10, marginLeft: 26, fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.6, padding: '8px 12px', background: 'rgba(124,110,247,0.06)', borderRadius: 8 }}>
                        <i className="bi bi-lightbulb" style={{ color: 'var(--accent)', marginRight: 5 }} />
                        {r.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  return null;
}