import { useState, useEffect } from 'react';
import './App.css';
import { HomePage, AuthPage, ArchitecturePage } from './LandingPages.jsx';
import CopilotPage from './CopilotPage.jsx';

const API = 'https://clauseiq-3yay.onrender.com';

export default function App() {
  const [page, setPage] = useState('home');
  const [authData, setAuthData] = useState(() => {
    const saved = localStorage.getItem('clauseiq_auth');
    return saved ? JSON.parse(saved) : null; // { token, user }
  });
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    if (authData) localStorage.setItem('clauseiq_auth', JSON.stringify(authData));
    else localStorage.removeItem('clauseiq_auth');
  }, [authData]);

  const handleMouseMove = (e) => {
    document.documentElement.style.setProperty('--mx', `${e.clientX}px`);
    document.documentElement.style.setProperty('--my', `${e.clientY}px`);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    const endpoint = authMode === 'signup' ? `${API}/auth/signup` : `${API}/auth/login`;
    const payload =
      authMode === 'signup'
        ? { name: authForm.name, email: authForm.email, password: authForm.password }
        : { email: authForm.email, password: authForm.password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed');

      setAuthData({ token: data.token, user: data.user });
      setAuthForm({ name: '', email: '', password: '' });
      setPage('copilot');
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setAuthError('');
    try {
      const res = await fetch(`${API}/auth/demo`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Demo login failed');
      setAuthData({ token: data.token, user: data.user });
      setPage('copilot');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleLogout = () => {
    setAuthData(null);
    setPage('home');
  };

  const user = authData?.user || null;

  return (
    <div className="page" onMouseMove={handleMouseMove}>
      <div className="fluid-bg" aria-hidden="true">
        <div className="fluid-orb orb-1" />
        <div className="fluid-orb orb-2" />
        <div className="fluid-orb orb-3" />
      </div>

      <nav className="navbar">
        <div className="brand-wrap" onClick={() => setPage('home')}>
          <div className="logo-orb">IQ</div>
          <div>
            <div className="brand-title">ClauseIQ</div>
            <div style={{ fontSize: 11.5, opacity: 0.85 }}>Fluid Liquid Glass AI</div>
          </div>
        </div>

        <div className="nav-links">
          <button className={`nav-pill ${page === 'home' ? 'active' : ''}`} onClick={() => setPage('home')}>Home</button>
          <button
            className={`nav-pill ${page === 'copilot' ? 'active' : ''}`}
            onClick={() => setPage(user ? 'copilot' : 'auth')}
          >
            AI Copilot
          </button>
          <button className={`nav-pill ${page === 'architecture' ? 'active' : ''}`} onClick={() => setPage('architecture')}>
            DSA & Architecture
          </button>

          {user ? (
            <>
              <span className="user-chip">● {user.name}</span>
              <button className="nav-pill" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <button className="btn-aurora" style={{ padding: '8px 18px', fontSize: 13 }} onClick={() => setPage('auth')}>
              Login / Sign Up
            </button>
          )}
        </div>
      </nav>

      {page === 'home' && <HomePage user={user} onNavigate={setPage} onDemoLogin={handleDemoLogin} />}
      {page === 'auth' && (
        <AuthPage
          authMode={authMode}
          setAuthMode={(m) => { setAuthMode(m); setAuthError(''); }}
          authForm={authForm}
          setAuthForm={setAuthForm}
          authError={authError}
          authLoading={authLoading}
          onSubmit={handleAuthSubmit}
          onDemoLogin={handleDemoLogin}
        />
      )}
      {page === 'copilot' && user && <CopilotPage token={authData.token} onUnauthorized={handleLogout} />}
      {page === 'architecture' && <ArchitecturePage onLaunchCopilot={() => setPage(user ? 'copilot' : 'auth')} />}
    </div>
  );
}