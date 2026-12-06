export function HomePage({ user, onNavigate, onDemoLogin }) {
  return (
    <div>
      <section className="glass-card hero-card">
        <span className="hero-kicker">✨ ZERO-HALLUCINATION DOCUMENT INTELLIGENCE</span>
        <h1 className="hero-title">
          Verify Every Clause with <br />
          <span className="hero-gradient-text">Citation-Backed AI Proof</span>
        </h1>
        <p className="hero-desc">
          Upload dense contracts, policies, or academic handbooks. ClauseIQ indexes your PDF using a
          <strong> Hybrid Search + Min-Heap Top-K Retriever</strong> and grounds every Gemini answer in exact paragraph citations.
        </p>
        <div className="hero-actions">
          <button className="btn-aurora" onClick={() => onNavigate(user ? 'copilot' : 'auth')}>
            {user ? 'Launch AI Copilot →' : 'Get Started Free →'}
          </button>
          <button className="btn-glass" onClick={onDemoLogin}>
            ⚡ One-Click Recruiter Demo
          </button>
        </div>
      </section>

      <div className="feature-grid">
        <div className="glass-card feature-card">
          <div className="feature-icon icon-cyan">⚡</div>
          <h3 style={{ marginBottom: 8 }}>O(N log K) Min-Heap Retrieval</h3>
          <p style={{ fontSize: 14, opacity: 0.85, lineHeight: 1.55 }}>
            Extracts only the top-K highest-scoring evidence chunks in milliseconds instead of flooding the prompt with noise.
          </p>
        </div>
        <div className="glass-card feature-card">
          <div className="feature-icon icon-pink">🛡️</div>
          <h3 style={{ marginBottom: 8 }}>Strict Anti-Hallucination Shield</h3>
          <p style={{ fontSize: 14, opacity: 0.85, lineHeight: 1.55 }}>
            Every factual statement ends with an inline <code>[Chunk #X]</code> badge—or refuses to answer if proof is missing.
          </p>
        </div>
        <div className="glass-card feature-card">
          <div className="feature-icon icon-amber">🔍</div>
          <h3 style={{ marginBottom: 8 }}>Transparent Evidence Cards</h3>
          <p style={{ fontSize: 14, opacity: 0.85, lineHeight: 1.55 }}>
            Inspect the exact raw document paragraphs and relevance scores used by Gemini to generate your response.
          </p>
        </div>
      </div>
    </div>
  );
}

export function AuthPage({ authMode, setAuthMode, authForm, setAuthForm, authError, authLoading, onSubmit, onDemoLogin }) {
  return (
    <div className="auth-wrap">
      <div className="glass-card deep">
        <h2 style={{ textAlign: 'center', marginBottom: 6, fontSize: 24 }}>
          {authMode === 'login' ? 'Welcome Back' : 'Create Your Account'}
        </h2>
        <p style={{ textAlign: 'center', fontSize: 13.5, opacity: 0.8, marginBottom: 20 }}>
          Access your personal ClauseIQ document workspace
        </p>

        <div className="auth-tabs">
          <button type="button" className={`auth-tab ${authMode === 'login' ? 'active' : ''}`} onClick={() => setAuthMode('login')}>
            Login
          </button>
          <button type="button" className={`auth-tab ${authMode === 'signup' ? 'active' : ''}`} onClick={() => setAuthMode('signup')}>
            Sign Up
          </button>
        </div>

        {authError && (
          <div style={{ background: 'rgba(239, 68, 68, 0.2)', border: '1px solid rgba(248, 113, 113, 0.55)', color: '#fca5a5', padding: '10px 14px', borderRadius: 14, fontSize: 13, marginBottom: 14 }}>
            {authError}
          </div>
        )}

        <form onSubmit={onSubmit}>
          {authMode === 'signup' && (
            <div className="field-group">
              <label className="field-label">Full Name</label>
              <input
                className="glass-input"
                placeholder="Anuj Srivastava"
                value={authForm.name}
                onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                required
              />
            </div>
          )}
          <div className="field-group">
            <label className="field-label">Email Address</label>
            <input
              type="email"
              className="glass-input"
              placeholder="you@example.com"
              value={authForm.email}
              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label">Password (min 6 characters)</label>
            <input
              type="password"
              className="glass-input"
              placeholder="••••••••"
              minLength={6}
              value={authForm.password}
              onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
              required
            />
          </div>
          <button type="submit" className="btn-aurora" style={{ width: '100%', marginTop: 6 }} disabled={authLoading}>
            {authLoading ? 'Please wait...' : authMode === 'login' ? 'Sign In to Workspace' : 'Create Account & Start'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <button type="button" className="btn-glass" style={{ width: '100%' }} onClick={onDemoLogin}>
            ⚡ Continue with One-Click Demo Login
          </button>
        </div>
      </div>
    </div>
  );
}

export function ArchitecturePage({ onLaunchCopilot }) {
  return (
    <div className="glass-card deep">
      <span className="hero-kicker">SYSTEM ARCHITECTURE & COMPLEXITY</span>
      <h2 style={{ fontSize: 28, marginBottom: 12 }}>How ClauseIQ Prevents Hallucinations</h2>
      <p style={{ opacity: 0.88, lineHeight: 1.6, marginBottom: 24 }}>
        Instead of passing an entire multi-page PDF directly into an LLM, ClauseIQ runs a deterministic 3-stage Retrieval-Augmented Generation (RAG) pipeline:
      </p>
      <div className="feature-grid">
        <div className="glass-card">
          <h4 style={{ color: '#fde68a', marginBottom: 8 }}>1. Sliding-Window Chunking — O(L)</h4>
          <p style={{ fontSize: 13.5, opacity: 0.88, lineHeight: 1.55 }}>
            Splits raw PDF text of length <code>L</code> into 750-character overlapping blocks (150-char overlap) so clauses split across page boundaries remain intact.
          </p>
        </div>
        <div className="glass-card">
          <h4 style={{ color: '#e2e8f0', marginBottom: 8 }}>2. Min-Heap Top-K Search — O(N log K)</h4>
          <p style={{ fontSize: 13.5, opacity: 0.88, lineHeight: 1.55 }}>
            Scores <code>N</code> chunks using hybrid query-term coverage (70%) + normalized TF density (30%), maintaining a binary Min-Heap of size <code>K = 4</code>.
          </p>
        </div>
        <div className="glass-card">
          <h4 style={{ color: '#fbbf24', marginBottom: 8 }}>3. Grounded Gemini Synthesis</h4>
          <p style={{ fontSize: 13.5, opacity: 0.88, lineHeight: 1.55 }}>
            Injects only the Top-4 verified chunks into <code>gemini-2.5-flash</code> with strict system rules requiring inline <code>[Chunk #ID]</code> proof per claim.
          </p>
        </div>
      </div>
      <div style={{ marginTop: 24, textAlign: 'center' }}>
        <button className="btn-aurora" onClick={onLaunchCopilot}>Test Live Pipeline in Copilot →</button>
      </div>
    </div>
  );
}