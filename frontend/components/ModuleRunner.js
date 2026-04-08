import { useState } from 'react';

const API = process.env.NEXT_PUBLIC_API || 'http://localhost:5000';

export default function ModuleRunner({ title, description, fields, processPath, autoRun = false }) {
  const [files, setFiles] = useState({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  async function handleRun() {
    setBusy(true);
    setResult(null);
    setError(null);
    try {
      let body = {};
      if (!autoRun) {
        // Upload files first
        const fd = new FormData();
        for (const f of fields) {
          if (!files[f.name]) throw new Error(`Missing file: ${f.label}`);
          fd.append(f.name, files[f.name]);
        }
        const upRes = await fetch(`${API}/upload`, { method: 'POST', body: fd });
        const up = await upRes.json();
        if (!up.ok) throw new Error('Upload failed');
        body = up.files;
      }

      const procRes = await fetch(`${API}${processPath}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await procRes.json();
      if (!procRes.ok) throw new Error(data.error || 'Processing failed');
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
      <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
      <p className="mt-1 text-slate-500">{description}</p>

      {!autoRun && (
        <div className="mt-6 space-y-4">
          {fields.map((f) => (
            <div key={f.name}>
              <label className="block text-sm font-medium text-slate-700">{f.label}</label>
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => setFiles((prev) => ({ ...prev, [f.name]: e.target.files[0] }))}
                className="mt-1 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-indigo-700 hover:file:bg-indigo-100"
              />
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 flex items-center gap-3">
        <button
          onClick={handleRun}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-60"
        >
          {busy && (
            <span className="inline-block h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          )}
          {busy ? 'Processing...' : 'Run'}
        </button>
        <a href="/" className="text-sm text-slate-500 hover:underline">← Back to dashboard</a>
      </div>

      {error && <div className="mt-6 rounded-lg bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>}

      {result && (
        <div className="mt-6 rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-sm">
          <div className="font-medium text-emerald-800">Done.</div>
          {result.download && (
            <a
              href={result.download.startsWith('http') ? result.download : `${API}${result.download}`}
              className="mt-2 inline-block text-indigo-600 hover:underline"
              target="_blank"
              rel="noreferrer"
            >
              ⬇ Download output
            </a>
          )}
          {result.downloads && (
            <ul className="mt-2 space-y-1">
              {result.downloads.map((d) => (
                <li key={d}>
                  <a href={d} className="text-indigo-600 hover:underline" target="_blank" rel="noreferrer">
                    ⬇ {d.split('/').pop()}
                  </a>
                </li>
              ))}
            </ul>
          )}
          {result.summary && (
            <pre className="mt-3 bg-white border border-slate-200 rounded p-2 text-xs text-slate-600">
              {JSON.stringify(result.summary, null, 2)}
            </pre>
          )}
          {result.recommendation && (
            <div className="mt-2">
              Recommendation: <b>{result.recommendation}</b>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
