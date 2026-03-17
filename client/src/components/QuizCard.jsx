import React from 'react';

export default function QuizCard({
  question, options, index, total,
  selected, onSelect, showResult,
  correctIndex, timeLeft, maxTime,
}) {
  const getOptionStyle = (i) => {
    const base = {
      width: '100%', padding: '12px 16px', borderRadius: 10,
      border: '1px solid var(--border)', background: 'var(--bg)',
      color: 'var(--text)', fontSize: 14, cursor: showResult ? 'default' : 'pointer',
      textAlign: 'left', transition: 'all 0.15s ease', marginBottom: 8,
      display: 'flex', alignItems: 'center', gap: 12, fontFamily: 'DM Sans, sans-serif',
    };

    if (!showResult) {
      if (selected === i) {
        return { ...base, background: 'rgba(124,110,247,0.15)', borderColor: 'var(--accent)', color: 'var(--accent)', fontWeight: 500 };
      }
      return { ...base };
    }

    // Show results
    if (i === correctIndex) {
      return { ...base, background: 'rgba(86,207,178,0.15)', borderColor: '#56cfb2', color: '#56cfb2', fontWeight: 600 };
    }
    if (i === selected && selected !== correctIndex) {
      return { ...base, background: 'rgba(224,92,110,0.15)', borderColor: '#e05c6e', color: '#e05c6e', fontWeight: 600 };
    }
    return { ...base, opacity: 0.5 };
  };

  const getOptionIcon = (i) => {
    if (!showResult) return selected === i ? '●' : '○';
    if (i === correctIndex) return '✓';
    if (i === selected && selected !== correctIndex) return '✗';
    return String.fromCharCode(65 + i);
  };

  const timerPct = maxTime > 0 ? (timeLeft / maxTime) * 100 : 100;
  const timerColor = timerPct > 50 ? 'var(--teal)' : timerPct > 25 ? 'var(--warning)' : '#e05c6e';

  return (
    <div style={{
      background: 'var(--card)', border: '1px solid var(--border)',
      borderRadius: 16, padding: 28, maxWidth: 680, margin: '0 auto', width: '100%',
    }}>
      {/* Progress + Timer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
          <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
            Question {index + 1} of {total}
          </span>
          <div style={{ flex: 1, height: 4, background: 'var(--border)', borderRadius: 4 }}>
            <div style={{
              height: '100%', borderRadius: 4,
              background: 'var(--accent)',
              width: `${((index + 1) / total) * 100}%`,
              transition: 'width 0.3s ease',
            }} />
          </div>
        </div>

        {/* Timer */}
        {!showResult && timeLeft !== undefined && (
          <div style={{ marginLeft: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 42, height: 42, borderRadius: '50%',
              border: `3px solid ${timerColor}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 13, fontWeight: 700, color: timerColor,
              transition: 'border-color 0.3s ease, color 0.3s ease',
            }}>
              {timeLeft}
            </div>
          </div>
        )}
      </div>

      {/* Question */}
      <div style={{
        fontSize: 17, fontWeight: 600, color: 'var(--text)',
        lineHeight: 1.6, marginBottom: 24, fontFamily: 'Syne, sans-serif',
      }}>
        {question}
      </div>

      {/* Options */}
      <div>
        {options.map((opt, i) => (
          <button
            key={i}
            style={getOptionStyle(i)}
            onClick={() => !showResult && onSelect(i)}
            disabled={showResult}
          >
            <span style={{
              width: 24, height: 24, borderRadius: '50%',
              background: showResult
                ? i === correctIndex ? 'rgba(86,207,178,0.2)'
                : i === selected && selected !== correctIndex ? 'rgba(224,92,110,0.2)'
                : 'transparent'
                : selected === i ? 'rgba(124,110,247,0.2)' : 'rgba(255,255,255,0.05)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 700, flexShrink: 0,
            }}>
              {getOptionIcon(i)}
            </span>
            {opt}
          </button>
        ))}
      </div>

      {/* Explanation (shown after answer) */}
      {showResult && (
        <div style={{
          marginTop: 16, padding: '12px 16px',
          background: 'rgba(124,110,247,0.08)', borderRadius: 10,
          border: '1px solid rgba(124,110,247,0.2)',
        }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            <i className="bi bi-lightbulb" style={{ marginRight: 5 }} />
            Explanation
          </div>
          <div style={{ fontSize: 13.5, color: 'var(--text)', lineHeight: 1.6 }}>
            {question.explanation || 'The highlighted option is the correct answer.'}
          </div>
        </div>
      )}
    </div>
  );
}