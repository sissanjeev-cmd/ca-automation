import { useState, useRef } from 'react';
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function ModuleRunner({ module, endpoint }) {
  const [files, setFiles] = useState({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputs = useRef({});

  const handleFileChange = (fieldName, e) => {
    const file = e.target.files?.[0];
    if (file) {
      setFiles((prev) => ({ ...prev, [fieldName]: file }));
    }
  };

  const handleRun = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      let data;

      if (module.uploads) {
        const formData = new FormData();
        Object.entries(files).forEach(([key, file]) => {
          formData.append(key, file);
        });
        const uploadRes = await axios.post(`${API_URL}/upload`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        data = uploadRes.data.files;
      }

      const processRes = await axios.post(`${API_URL}/process/${endpoint}`, data || {});
      setResult(processRes.data);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const canRun = !module.uploads || Object.keys(files).length === module.files?.length;

  return (
    <div className="space-y-6">
      {module.uploads && (
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="font-semibold mb-4">Upload Files</h3>
          <div className="space-y-4">
            {module.files.map((file) => (
              <div key={file.name}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {file.label}
                </label>
                <input
                  ref={(el) => (fileInputs.current[file.name] = el)}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={(e) => handleFileChange(file.name, e)}
                  className="block w-full border border-gray-300 rounded-md p-2 text-sm"
                />
                {files[file.name] && (
                  <p className="mt-1 text-sm text-green-600">
                    ✓ {files[file.name].name}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        onClick={handleRun}
        disabled={loading || !canRun}
        className={`w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
      >
        {loading && <span className="spinner" />}
        {loading ? 'Processing...' : 'Run'}
      </button>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg text-sm">
          <strong>Error:</strong> {error}
        </div>
      )}

      {result && (
        <div className="bg-green-50 border border-green-200 p-6 rounded-lg">
          <h3 className="font-semibold text-green-900 mb-3">✓ Success!</h3>
          
          {result.summary && (
            <div className="mb-4">
              <h4 className="font-medium text-sm text-gray-700 mb-2">Summary:</h4>
              <div className="bg-white p-3 rounded text-sm space-y-1">
                {Object.entries(result.summary).map(([key, val]) => (
                  <div key={key} className="flex justify-between">
                    <span>{key}</span>
                    <span className="font-semibold">{val}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.rows && (
            <div className="mb-4 text-sm text-gray-700">
              <strong>{result.rows}</strong> records processed
            </div>
          )}

          {result.recommendation && (
            <div className="mb-4 text-sm text-gray-700">
              <strong>Recommendation:</strong> {result.recommendation}
              <br />
              <strong>Old Regime Tax:</strong> ₹{result.old_tax?.toLocaleString('en-IN')}
              <br />
              <strong>New Regime Tax:</strong> ₹{result.new_tax?.toLocaleString('en-IN')}
            </div>
          )}

          {result.count && (
            <div className="mb-4 text-sm text-gray-700">
              <strong>{result.count}</strong> reminders generated and emails dispatched from{' '}
              <span className="font-mono text-blue-700">sis.sanjeev@gmail.com</span>
            </div>
          )}

          {result.emailReport?.length > 0 && (
            <div className="mb-4">
              <h4 className="font-medium text-sm text-gray-700 mb-2">Email Delivery Report:</h4>
              <div className="bg-white rounded border border-gray-200 divide-y divide-gray-100 text-sm">
                {result.emailReport.map((r, i) => (
                  <div key={i} className="flex items-center justify-between px-3 py-2">
                    <div>
                      <span className="font-medium">{r.name}</span>
                      <span className="text-gray-500 ml-2">{r.email}</span>
                    </div>
                    {r.sent
                      ? <span className="text-green-600 font-semibold">✓ Sent</span>
                      : <span className="text-red-500 font-semibold" title={r.error}>✗ Failed</span>
                    }
                  </div>
                ))}
              </div>
            </div>
          )}

          {(result.download || result.downloads) && (
            <div className="mt-4">
              <h4 className="font-medium text-sm text-gray-700 mb-2">Downloads:</h4>
              <div className="space-y-2">
                {result.download && (
                  <a
                    href={result.download}
                    download
                    className="block btn-secondary text-center text-sm"
                  >
                    📥 Download Output
                  </a>
                )}
                {result.downloads?.map((url, i) => (
                  <a key={i} href={url} download className="block btn-secondary text-center text-sm">
                    📥 Download {i + 1}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
