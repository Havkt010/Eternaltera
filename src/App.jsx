import React, { useEffect, useState } from 'react';
import { ArrowRight, Compass, Globe2, Layers3, LogOut, ShieldCheck, Sparkles } from 'lucide-react';

export default function App() {
  const [mode, setMode] = useState('login');
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' });

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then(async r => r.ok ? r.json() : null)
      .then(data => { if (data?.user) setUser(data.user); })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  const update = (key) => (event) => setForm(current => ({ ...current, [key]: event.target.value }));
  const switchMode = (next) => { setMode(next); setError(''); setForm({ username: '', email: '', password: '', confirm: '' }); };
  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (mode === 'register' && form.password !== form.confirm) { setError('Your passwords do not match.'); return; }
    setBusy(true);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ name: form.username, email: form.email, password: form.password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Something went wrong.');
      setUser(data.user);
    } catch (err) { setError(err.message || 'Unable to connect. Please try again.'); }
    finally { setBusy(false); }
  };
  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    setUser(null); switchMode('login');
  };

  if (checking) return <div className="loading-screen"><div className="brand-mark"><Globe2 size={23}/></div><span>INITIALIZING ETERNALTERA</span></div>;

  if (!user) return (
    <main className="auth-shell">
      <div className="ambient ambient-one"/><div className="ambient ambient-two"/>
      <header className="topbar">
        <a className="wordmark" href="/"><span className="brand-mark"><Globe2 size={21}/></span><span>ETERNALTERA<small>THE WORLD, REIMAGINED</small></span></a>
        <div className="secure-label"><ShieldCheck size={14}/> SECURE ACCESS</div>
      </header>
      <section className="auth-layout">
        <div className="intro-panel">
          <div className="eyebrow"><span className="eyebrow-line"/> A NEW WORLD AWAITS</div>
          <h1>Build your place<br/>in a <em>new world.</em></h1>
          <p>Enter Eternaltera — an evolving world shaped by its people, places, and possibilities.</p>
          <div className="feature-stack">
            <div className="feature"><span><Globe2 size={17}/></span><div><b>A world of your own</b><small>Discover a persistent, evolving world.</small></div></div>
            <div className="feature"><span><Layers3 size={17}/></span><div><b>One connected experience</b><small>Your journey, saved to your account.</small></div></div>
            <div className="feature"><span><ShieldCheck size={17}/></span><div><b>Private by design</b><small>Your account is protected by secure sign-in.</small></div></div>
          </div>
          <div className="orbit-art" aria-hidden="true"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="orbit-core"><Globe2 size={48}/></div><i className="orbit-dot dot-a"/><i className="orbit-dot dot-b"/></div>
        </div>
        <div className="auth-card">
          <div className="card-kicker"><Sparkles size={14}/> YOUR JOURNEY STARTS HERE</div>
          <h2>{mode === 'login' ? 'Welcome back.' : 'Create your account.'}</h2>
          <p className="card-subtitle">{mode === 'login' ? 'Sign in to continue to Eternaltera.' : 'A few details and your world is ready.'}</p>
          <div className="mode-tabs"><button className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')}>Sign in</button><button className={mode === 'register' ? 'active' : ''} onClick={() => switchMode('register')}>Create account</button></div>
          <form onSubmit={submit}>
            {mode === 'register' && <label>USERNAME<input autoComplete="username" value={form.username} onChange={update('username')} placeholder="Choose a username" required minLength={2} maxLength={60}/></label>}
            <label>EMAIL ADDRESS<input type="email" autoComplete="email" value={form.email} onChange={update('email')} placeholder="you@example.com" required maxLength={254}/></label>
            <label>PASSWORD<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={update('password')} placeholder={mode === 'login' ? 'Enter your password' : 'At least 10 characters'} required minLength={10} maxLength={72}/></label>
            {mode === 'register' && <label>CONFIRM PASSWORD<input type="password" autoComplete="new-password" value={form.confirm} onChange={update('confirm')} placeholder="Enter your password again" required minLength={10} maxLength={72}/></label>}
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="submit-button" type="submit" disabled={busy}>{busy ? 'PLEASE WAIT…' : mode === 'login' ? 'SIGN IN TO ETERNALTERA' : 'CREATE ACCOUNT'}<ArrowRight size={16}/></button>
          </form>
          <div className="form-foot"><ShieldCheck size={13}/> Your credentials are encrypted and stored securely.</div>
          <p className="switch-copy">{mode === 'login' ? "New to Eternaltera?" : 'Already have an account?'} <button onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
        </div>
      </section>
      <footer className="auth-footer"><span>© 2026 ETERNALTERA</span><span>AN INDEPENDENT WORLD PROJECT</span><span>ACCOUNT ACCESS</span></footer>
    </main>
  );

  return (
    <main className="dashboard-shell">
      <header className="dashboard-topbar">
        <a className="wordmark" href="/"><span className="brand-mark"><Globe2 size={21}/></span><span>ETERNALTERA<small>THE WORLD, REIMAGINED</small></span></a>
        <div className="dashboard-actions"><span className="online-dot"/> <span className="user-email">{user.email}</span><button className="logout-button" onClick={logout}><LogOut size={15}/> Sign out</button></div>
      </header>
      <section className="dashboard-content">
        <div className="dashboard-eyebrow"><span className="eyebrow-line"/> PERSONAL DASHBOARD</div>
        <div className="welcome-row"><div><h1>Welcome to your<br/><em>world, {user.name.split(' ')[0]}.</em></h1><p>Your Eternaltera account is ready. This is the beginning of your journey.</p></div><div className="welcome-icon"><Compass size={35}/></div></div>
        <div className="dashboard-grid">
          <article className="world-card"><div className="world-card-top"><span><Globe2 size={16}/> YOUR WORLD</span><span className="status-pill"><i/> ACCOUNT ACTIVE</span></div><div className="world-visual"><div className="world-orbit world-orbit-one"/><div className="world-orbit world-orbit-two"/><div className="world-sphere"><Globe2 size={68}/></div><div className="world-star star-one"/><div className="world-star star-two"/><div className="world-star star-three"/></div><div className="world-card-bottom"><div><h2>A new chapter begins.</h2><p>Your world is waiting to be explored.</p></div><span className="coming-soon">WORLD SETUP · COMING SOON</span></div></article>
          <aside className="account-card"><div className="account-icon">{user.name.slice(0,1).toUpperCase()}</div><div className="account-heading"><small>ACCOUNT PROFILE</small><h3>{user.name}</h3><p>{user.email}</p></div><div className="account-divider"/><div className="account-row"><span>ACCOUNT STATUS</span><b><i/> ACTIVE</b></div><div className="account-row"><span>MEMBER SINCE</span><b>{new Date(user.createdAt).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'})}</b></div><div className="account-row"><span>ACCESS</span><b>VERIFIED SESSION</b></div><div className="account-note"><ShieldCheck size={15}/> Your account and session are protected.</div></aside>
        </div>
        <div className="dashboard-bottom"><span><Sparkles size={14}/> THIS IS ONLY THE BEGINNING.</span><span>ETERNALTERA / DASHBOARD</span></div>
      </section>
    </main>
  );
}
