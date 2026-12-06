import { useState } from 'react';

const API = 'https://clauseiq-3yay.onrender.com';

const SAMPLE_QUESTIONS = [
  'Summarize the main rules or terms in this document.',
  'What are the key deadlines, limits, or penalties mentioned?',
  'What is the recipe for chocolate chip cookies?'
];

export default function CopilotPage({ token, onUnauthorized }) {
  const [docInfo, setDocInfo] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [messages, setMessages] = useState([]);
  const [citations, setCitations] = useState([]);
  const [metrics, setMetrics] = useState({ retrievalMs: 0, chunksSearched: 0, chunksUsed: 0 });

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('pdf', file);

    try {
      const res = await fetch(`${API}/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      if (res.status === 401 || res.status === 403) return onUnauthorized();
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      setDocInfo(data);
      setMessages([
        {
          role: 'ai',
          text: `Indexed "${data.fileName}" (${data.totalPages} pages → ${data.totalChunks} chunks). Ask any question to get citation-backed answers.`
        }
      ]);
      setCitations([]);
      setMetrics({ retrievalMs: 0, chunksSearched: data.totalChunks, chunksUsed: 0 });
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  };

  const askQuestion = async (queryText) => {
    const q = (queryText ?? question).trim();
    if (!q || !docInfo || asking) return;

    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setQuestion('');
    setAsking(true);

    try {
      const res = await fetch(`${API}/ask`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ question: q })
      });
      if (res.status === 401 || res.status === 403) return onUnauthorized();
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to get answer');

      setMessages((prev) => [...prev, { role: 'ai', text: data.answer }]);
      setCitations(data.citations || []);
      if (data.metrics) setMetrics(data.metrics);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'ai', text: `Error: ${err.message}` }]);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div>
      <div className="metrics-row">
        <div className="metric-pill cyan">
          <span style={{ fontSize: 12, fontWeight: 700, opacity: 0.85 }}>INDEXED CHUNKS</span>
          <span className="metric-val cyan" style={{ fontSize: 20, fontWeight: 800 }}>
            {docInfo ? docInfo.totalChunks : 0}
          </span>
        </div>
        <div className="metric-pill pink">
          <span style={{ fontSize: 12, fontWeight: 700, opacity: 0.85 }}>HEAP RETRIEVAL</span>
          <span className="metric-val pink" style={{ fontSize: 20, fontWeight: 800 }}>
            {metrics.retrievalMs} ms
          </span>
        </div>
        <div className="metric-pill emerald">
          <span style={{ fontSize: 12, fontWeight: 700, opacity: 0.85 }}>VERIFIED SOURCES</span>
          <span className="metric-val emerald" style={{ fontSize: 20, fontWeight: 800 }}>
            {metrics.chunksUsed} / {metrics.chunksSearched}
          </span>
        </div>
      </div>

      <div className="workspace">
        <aside className="glass-card">
          <h3 style={{ marginBottom: 14 }}>📄 Document Source</h3>
          <label className="dropzone">
            <div style={{ fontSize: 26, marginBottom: 8 }}>{uploading ? '⏳' : '☁️'}</div>
            <div style={{ fontWeight: 700, fontSize: 14.5 }}>
              {uploading ? 'Chunking & Indexing PDF...' : 'Upload PDF Document'}
            </div>
            <div style={{ fontSize: 12, opacity: 0.8, marginTop: 4 }}>
              Contracts, policies, resumes, or handbooks
            </div>
            <input type="file" accept="application/pdf" onChange={handleUpload} hidden />
          </label>

          {docInfo && (
            <div style={{ marginTop: 14, padding: 14, borderRadius: 18, background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(251, 191, 36, 0.35)' }}>
              <div style={{ fontWeight: 700, color: '#fde68a' }}>{docInfo.fileName}</div>
              <div style={{ fontSize: 12, opacity: 0.85, marginTop: 3 }}>
                {docInfo.totalPages} pages • {docInfo.totalChunks} overlapping chunks
              </div>
            </div>
          )}

          {docInfo && (
            <div style={{ display: 'grid', gap: 8, marginTop: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.85 }}>Quick Test Prompts:</div>
              {SAMPLE_QUESTIONS.map((sample, i) => (
                <button key={i} className="prompt-chip" onClick={() => askQuestion(sample)}>
                  {sample}
                </button>
              ))}
            </div>
          )}
        </aside>

        <main className="glass-card deep">
          <h3 style={{ marginBottom: 14 }}>💬 Grounded Q&A Assistant</h3>
          <div className="messages-area">
            {messages.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '75px 20px', opacity: 0.82 }}>
                Upload a PDF on the left to start asking citation-backed questions.
              </div>
            ) : (
              messages.map((m, idx) => (
                <div key={idx} className={`bubble ${m.role}`}>
                  {m.text}
                </div>
              ))
            )}
          </div>

          <form
            className="ask-bar"
            onSubmit={(e) => {
              e.preventDefault();
              askQuestion();
            }}
          >
            <input
              className="ask-input"
              placeholder={docInfo ? 'Ask anything about your PDF...' : 'Upload a PDF first...'}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={!docInfo || asking}
            />
            <button type="submit" className="btn-aurora" style={{ padding: '10px 22px' }} disabled={!docInfo || asking || !question.trim()}>
              {asking ? 'Thinking...' : 'Ask'}
            </button>
          </form>

          {citations.length > 0 && (
            <div style={{ marginTop: 18 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#fde68a' }}>
                Verified Top-{citations.length} Evidence Chunks (Min-Heap Ranked):
              </div>
              <div className="citations-grid">
                {citations.map((c) => (
                  <div key={c.id} className="citation-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontWeight: 700 }}>
                      <span>Chunk #{c.id}</span>
                      <span className="score-pill">Score: {c.score}</span>
                    </div>
                    <p style={{ opacity: 0.92, lineHeight: 1.45 }}>"{c.text.slice(0, 170)}..."</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}