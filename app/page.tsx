'use client';

import { useState, useRef, useCallback } from 'react';

const LANGUAGES = [
  { value: 'auto', label: '🔍 Auto Detect' },
  { value: 'English', label: '🇬🇧 English' },
  { value: 'Chinese', label: '🇨🇳 Chinese' },
  { value: 'Japanese', label: '🇯🇵 Japanese' },
  { value: 'Korean', label: '🇰🇷 Korean' },
  { value: 'Thai', label: '🇹🇭 Thai' },
  { value: 'Vietnamese', label: '🇻🇳 Vietnamese' },
  { value: 'Indonesian', label: '🇮🇩 Indonesian' },
  { value: 'Hindi', label: '🇮🇳 Hindi' },
  { value: 'Arabic', label: '🇸🇦 Arabic' },
  { value: 'French', label: '🇫🇷 French' },
  { value: 'Spanish', label: '🇪🇸 Spanish' },
  { value: 'German', label: '🇩🇪 German' },
  { value: 'Portuguese', label: '🇵🇹 Portuguese' },
  { value: 'Russian', label: '🇷🇺 Russian' },
  { value: 'Turkish', label: '🇹🇷 Turkish' },
  { value: 'Italian', label: '🇮🇹 Italian' },
  { value: 'Dutch', label: '🇳🇱 Dutch' },
  { value: 'Polish', label: '🇵🇱 Polish' },
  { value: 'Swedish', label: '🇸🇪 Swedish' },
];

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Home() {
  const [provider, setProvider] = useState<'gemini' | 'openai'>('gemini');
  const [apiKey, setApiKey] = useState('');
  const [sourceLang, setSourceLang] = useState('auto');
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressMsg, setProgressMsg] = useState('');
  const [result, setResult] = useState<{ srt: string; blockCount: number } | null>(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback((f: File | null) => {
    if (!f) return;
    if (!f.name.endsWith('.srt')) {
      setError('Please upload a valid .srt file');
      return;
    }
    setFile(f);
    setResult(null);
    setError('');
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    handleFileChange(f);
  }, [handleFileChange]);

  const handleTranslate = async () => {
    if (!file || !apiKey.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    setProgress(10);
    setProgressMsg('Reading subtitle file…');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('apiKey', apiKey.trim());
      formData.append('provider', provider);
      formData.append('sourceLang', sourceLang);

      setProgress(30);
      setProgressMsg(`Sending to ${provider === 'gemini' ? 'Gemini 2.0 Flash' : 'GPT-4o Mini'}…`);

      const res = await fetch('/api/translate', { method: 'POST', body: formData });

      setProgress(80);
      setProgressMsg('Processing translations…');

      const data = await res.json();

      if (!res.ok || data.error) {
        throw new Error(data.error || 'Translation failed');
      }

      setProgress(100);
      setProgressMsg('Done!');
      setResult({ srt: data.srt, blockCount: data.blockCount });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
      setTimeout(() => setProgress(0), 800);
    }
  };

  const handleDownload = () => {
    if (!result) return;
    const blob = new Blob([result.srt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const baseName = file?.name.replace(/\.srt$/i, '') ?? 'subtitle';
    a.download = `${baseName}_myanmar.srt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const canTranslate = file && apiKey.trim() && !loading;

  const apiHint =
    provider === 'gemini'
      ? { url: 'https://aistudio.google.com/apikey', label: 'Get free Gemini API key →' }
      : { url: 'https://platform.openai.com/api-keys', label: 'Get OpenAI API key →' };

  return (
    <div className="page-wrapper">
      <header className="header">
        <div className="header-eyebrow">AI-Powered • Free Tier • Myanmar NLP</div>
        <h1>SRT <span>Myanmar</span><br />Translator</h1>
        <p>Translate subtitle files into native, natural-sounding Myanmar (Burmese) using Gemini or OpenAI</p>
      </header>

      <main className="main-card">
        {/* API Config */}
        <section className="api-section">
          <div className="section-label">Step 1 — Choose AI Provider</div>

          <div className="provider-tabs">
            <button
              className={`provider-tab ${provider === 'gemini' ? 'active' : ''}`}
              onClick={() => { setProvider('gemini'); setApiKey(''); setError(''); }}
            >
              ✦ Gemini 2.0 Flash
              <span className="badge">FREE</span>
            </button>
            <button
              className={`provider-tab ${provider === 'openai' ? 'active' : ''}`}
              onClick={() => { setProvider('openai'); setApiKey(''); setError(''); }}
            >
              ◎ GPT-4o Mini
              <span className="badge">PAID</span>
            </button>
          </div>

          <div className="input-group">
            <label className="section-label" style={{ marginBottom: 0 }}>
              {provider === 'gemini' ? 'Gemini' : 'OpenAI'} API Key
            </label>
            <input
              type="password"
              className="input-field"
              placeholder={provider === 'gemini' ? 'AIza…' : 'sk-…'}
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              autoComplete="off"
            />
            <span className="api-hint">
              API key is sent directly to the model. Not stored.{' '}
              <a href={apiHint.url} target="_blank" rel="noopener noreferrer">
                {apiHint.label}
              </a>
            </span>
          </div>

          <div className="input-row">
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="section-label" style={{ marginBottom: 4 }}>Source Language</label>
              <select
                className="input-field"
                value={sourceLang}
                onChange={e => setSourceLang(e.target.value)}
              >
                {LANGUAGES.map(l => (
                  <option key={l.value} value={l.value}>{l.label}</option>
                ))}
              </select>
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="section-label" style={{ marginBottom: 4 }}>Target Language</label>
              <input
                className="input-field"
                value="🇲🇲 Myanmar (Burmese)"
                readOnly
                style={{ opacity: 0.6, cursor: 'not-allowed' }}
              />
            </div>
          </div>
        </section>

        {/* Upload */}
        <section className="upload-section">
          <div className="section-label">Step 2 — Upload SRT File</div>

          {!file ? (
            <div
              className={`drop-zone ${dragOver ? 'drag-over' : ''}`}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".srt"
                onChange={e => handleFileChange(e.target.files?.[0] ?? null)}
                style={{ display: 'none' }}
              />
              <div className="drop-icon">📄</div>
              <h3>Drop your .srt file here</h3>
              <p>or click to browse · only .srt files supported</p>
            </div>
          ) : (
            <div className="file-selected">
              <div className="file-icon">🎬</div>
              <div className="file-info">
                <div className="file-name">{file.name}</div>
                <div className="file-size">{formatBytes(file.size)}</div>
              </div>
              <button className="clear-btn" onClick={() => { setFile(null); setResult(null); setError(''); }}>✕</button>
            </div>
          )}
        </section>

        {/* Translate */}
        <section className="action-section">
          <button
            className={`translate-btn ${loading ? 'loading' : ''}`}
            onClick={handleTranslate}
            disabled={!canTranslate}
          >
            {loading ? (
              <><span className="spinner" />Translating…</>
            ) : (
              '✦ Translate to Myanmar'
            )}
          </button>

          {loading && progress > 0 && (
            <div className="progress-wrapper">
              <div className="progress-bar-track">
                <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
              </div>
              <div className="progress-label">{progressMsg}</div>
            </div>
          )}

          {error && (
            <div className="error-box">
              ⚠ {error}
            </div>
          )}
        </section>

        {/* Result */}
        {result && (
          <section className="result-section">
            <div className="result-header">
              <div className="result-badge">Translation Complete</div>
              <button className="download-btn" onClick={handleDownload}>
                ⬇ Download .srt
              </button>
            </div>

            <div className="stats-row">
              <div className="stat-pill">Subtitles: <strong>{result.blockCount}</strong></div>
              <div className="stat-pill">Language: <strong>Myanmar</strong></div>
              <div className="stat-pill">Provider: <strong>{provider === 'gemini' ? 'Gemini' : 'OpenAI'}</strong></div>
            </div>

            <div className="section-label">Preview (first lines)</div>
            <div className="preview-box">
              {result.srt.split('\n\n').slice(0, 6).join('\n\n')}
              {result.srt.split('\n\n').length > 6 ? '\n\n…' : ''}
            </div>
          </section>
        )}
      </main>

      <footer className="footer">
        <p>
          Uses{' '}
          <a href="https://ai.google.dev/" target="_blank" rel="noopener noreferrer">Gemini 2.0 Flash</a>
          {' '}(free) ·{' '}
          <a href="https://platform.openai.com/" target="_blank" rel="noopener noreferrer">GPT-4o Mini</a>
          {' '}· Built for Myanmar language community
        </p>
      </footer>
    </div>
  );
}
