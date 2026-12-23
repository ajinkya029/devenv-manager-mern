import { useState } from 'react';
import { api } from './api.js';

export default function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const isLogin = mode === 'login';
  const set = k => e => setForm({ ...form, [k]: e.target.value });

  const submit = async e => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const d = await api(`/auth/${mode}`, { method: 'POST', body: form });
      localStorage.setItem('devenv_token', d.token);
      onAuth(d.user);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <form className="auth-card" onSubmit={submit}>
        <div className="brand">
          <span className="mark">⚡</span>
          <div><h1>DevEnv</h1><p>Local-first dev environments</p></div>
        </div>
        <h2>{isLogin ? 'Welcome back' : 'Create your account'}</h2>
        {!isLogin && (
          <label>Name<input required value={form.name} onChange={set('name')} /></label>
        )}
        <label>Email<input type="email" required value={form.email} onChange={set('email')} /></label>
        <label>Password<input type="password" required minLength={6} value={form.password} onChange={set('password')} /></label>
        {err && <p className="error-text" role="alert">{err}</p>}
        <button className="primary" disabled={busy}>
          {busy ? 'Working…' : isLogin ? 'Sign in' : 'Create account'}
        </button>
        <button type="button" className="switch" onClick={() => { setMode(isLogin ? 'register' : 'login'); setErr(''); }}>
          {isLogin ? 'New here? Create an account' : 'Already have an account? Sign in'}
        </button>
      </form>
    </div>
  );
}
