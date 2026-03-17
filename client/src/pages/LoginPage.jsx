import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function LoginPage() {
  const navigate = useNavigate();
  const [tab, setTab]               = useState('login');
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');
  const [showPass, setShowPass]     = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Login form
  const [loginEmail, setLoginEmail]     = useState('');
  const [loginPass, setLoginPass]       = useState('');

  // Register form
  const [regUsername, setRegUsername]   = useState('');
  const [regEmail, setRegEmail]         = useState('');
  const [regPass, setRegPass]           = useState('');
  const [regConfirm, setRegConfirm]     = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!loginEmail || !loginPass) { setError('All fields are required'); return; }
    setLoading(true);
    try {
      const { data } = await axios.post('/api/auth/login', { email: loginEmail, password: loginPass });
      if (data.success) {
  localStorage.setItem('sm-token', data.data.token);
  localStorage.setItem('sm-user', JSON.stringify(data.data.user));
  window.location.href = '/';
}
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
    setLoading(false);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (!regUsername || !regEmail || !regPass || !regConfirm) { setError('All fields are required'); return; }
    if (regPass.length < 6) { setError('Password must be at least 6 characters'); return; }
    if (regPass !== regConfirm) { setError('Passwords do not match'); return; }
    if (regUsername.length < 3) { setError('Username must be at least 3 characters'); return; }
    setLoading(true);
    try {
      const { data } = await axios.post('/api/auth/register', { username: regUsername, email: regEmail, password: regPass });
      if (data.success) {
  localStorage.setItem('sm-token', data.data.token);
  localStorage.setItem('sm-user', JSON.stringify(data.data.user));
  window.location.href = '/';
}
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
    setLoading(false);
  };

  const inputStyle = {
    width: '100%', background: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 10, padding: '11px 14px', color: '#e8eaf6',
    fontFamily: 'DM Sans, sans-serif', fontSize: 14,
    outline: 'none', transition: 'all 0.15s ease',
  };

  return (
    <div style={{
      minHeight: '100vh', background: '#0d0f17',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'DM Sans, sans-serif', padding: 20,
    }}>
      <div style={{ width: '100%', maxWidth: 420 }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 52, height: 52,
            background: 'linear-gradient(135deg, #7c6ef7, #56cfb2)',
            borderRadius: 14, display: 'inline-flex',
            alignItems: 'center', justifyContent: 'center',
            fontSize: 22, color: '#fff', marginBottom: 14,
            boxShadow: '0 0 30px rgba(124,110,247,0.3)',
          }}>
            <i className="bi bi-stars" />
          </div>
          <h1 style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: 26, color: '#e8eaf6', margin: 0 }}>
            Study<span style={{ color: '#7c6ef7' }}>Mind</span> AI
          </h1>
          <p style={{ color: '#6b7090', fontSize: 13.5, marginTop: 6 }}>
            Your personal AI study assistant
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: '#181b27', border: '1px solid rgba(255,255,255,0.07)',
          borderRadius: 16, padding: '28px 28px 24px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
        }}>

          {/* Tab switcher */}
          <div style={{
            display: 'flex', background: 'rgba(255,255,255,0.04)',
            borderRadius: 10, padding: 4, marginBottom: 24,
          }}>
            {['login', 'register'].map(t => (
              <button key={t} onClick={() => { setTab(t); setError(''); }} style={{
                flex: 1, padding: '8px', borderRadius: 8, border: 'none',
                background: tab === t ? '#7c6ef7' : 'transparent',
                color: tab === t ? '#fff' : '#6b7090',
                fontFamily: 'Syne, sans-serif', fontWeight: 600,
                fontSize: 13.5, cursor: 'pointer', transition: 'all 0.15s ease',
                textTransform: 'capitalize',
              }}>
                {t === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          {/* Error message */}
          {error && (
            <div style={{
              background: 'rgba(224,92,110,0.12)', border: '1px solid rgba(224,92,110,0.25)',
              borderRadius: 8, padding: '10px 14px', marginBottom: 16,
              fontSize: 13, color: '#e05c6e', display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <i className="bi bi-exclamation-circle-fill" />
              {error}
            </div>
          )}

          {/* LOGIN FORM */}
          {tab === 'login' && (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#6b7090', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Email
                </label>
                <input
                  type="email" value={loginEmail}
                  onChange={e => setLoginEmail(e.target.value)}
                  placeholder="you@example.com"
                  style={inputStyle}
                  onFocus={e => e.target.style.borderColor = '#7c6ef7'}
                  onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#6b7090', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPass ? 'text' : 'password'} value={loginPass}
                    onChange={e => setLoginPass(e.target.value)}
                    placeholder="••••••••"
                    style={{ ...inputStyle, paddingRight: 42 }}
                    onFocus={e => e.target.style.borderColor = '#7c6ef7'}
                    onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                  />
                  <button type="button" onClick={() => setShowPass(v => !v)} style={{
                    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', color: '#6b7090', cursor: 'pointer', fontSize: 16,
                  }}>
                    <i className={`bi ${showPass ? 'bi-eye-slash' : 'bi-eye'}`} />
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading} style={{
                width: '100%', padding: '12px', borderRadius: 10, border: 'none',
                background: loading ? 'rgba(124,110,247,0.5)' : '#7c6ef7',
                color: '#fff', fontFamily: 'Syne, sans-serif', fontWeight: 700,
                fontSize: 15, cursor: loading ? 'not-allowed' : 'pointer',
                marginTop: 4, transition: 'all 0.15s ease',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              }}>
                {loading ? <><i className="bi bi-hourglass-split" /> Signing in…</> : 'Sign In'}
              </button>
              <div style={{ textAlign: 'center', fontSize: 13, color: '#6b7090', marginTop: 4 }}>
                Don't have an account?{' '}
                <button type="button" onClick={() => { setTab('register'); setError(''); }} style={{
                  background: 'none', border: 'none', color: '#7c6ef7',
                  cursor: 'pointer', fontSize: 13, fontWeight: 600,
                }}>
                  Register
                </button>
              </div>
            </form>
          )}

          {/* REGISTER FORM */}
          {tab === 'register' && (
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#6b7090', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Username
                </label>
                <input
                  type="text" value={regUsername}
                  onChange={e => setRegUsername(e.target.value)}
                  placeholder="johndoe"
                  style={inputStyle}
                  onFocus={e => e.target.style.borderColor = '#7c6ef7'}
                  onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#6b7090', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Email
                </label>
                <input
                  type="email" value={regEmail}
                  onChange={e => setRegEmail(e.target.value)}
                  placeholder="you@example.com"
                  style={inputStyle}
                  onFocus={e => e.target.style.borderColor = '#7c6ef7'}
                  onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#6b7090', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPass ? 'text' : 'password'} value={regPass}
                    onChange={e => setRegPass(e.target.value)}
                    placeholder="Min 6 characters"
                    style={{ ...inputStyle, paddingRight: 42 }}
                    onFocus={e => e.target.style.borderColor = '#7c6ef7'}
                    onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                  />
                  <button type="button" onClick={() => setShowPass(v => !v)} style={{
                    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', color: '#6b7090', cursor: 'pointer', fontSize: 16,
                  }}>
                    <i className={`bi ${showPass ? 'bi-eye-slash' : 'bi-eye'}`} />
                  </button>
                </div>
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#6b7090', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Confirm Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showConfirm ? 'text' : 'password'} value={regConfirm}
                    onChange={e => setRegConfirm(e.target.value)}
                    placeholder="Repeat password"
                    style={{ ...inputStyle, paddingRight: 42 }}
                    onFocus={e => e.target.style.borderColor = '#7c6ef7'}
                    onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                  />
                  <button type="button" onClick={() => setShowConfirm(v => !v)} style={{
                    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', color: '#6b7090', cursor: 'pointer', fontSize: 16,
                  }}>
                    <i className={`bi ${showConfirm ? 'bi-eye-slash' : 'bi-eye'}`} />
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading} style={{
                width: '100%', padding: '12px', borderRadius: 10, border: 'none',
                background: loading ? 'rgba(124,110,247,0.5)' : '#7c6ef7',
                color: '#fff', fontFamily: 'Syne, sans-serif', fontWeight: 700,
                fontSize: 15, cursor: loading ? 'not-allowed' : 'pointer',
                marginTop: 4, transition: 'all 0.15s ease',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              }}>
                {loading ? <><i className="bi bi-hourglass-split" /> Creating account…</> : 'Create Account'}
              </button>
              <div style={{ textAlign: 'center', fontSize: 13, color: '#6b7090', marginTop: 4 }}>
                Already have an account?{' '}
                <button type="button" onClick={() => { setTab('login'); setError(''); }} style={{
                  background: 'none', border: 'none', color: '#7c6ef7',
                  cursor: 'pointer', fontSize: 13, fontWeight: 600,
                }}>
                  Sign In
                </button>
              </div>
            </form>
          )}
        </div>

        <p style={{ textAlign: 'center', fontSize: 12, color: '#6b7090', marginTop: 20 }}>
          Your data is private and isolated per account
        </p>
      </div>
    </div>
  );
}