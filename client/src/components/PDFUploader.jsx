import React, { useState, useEffect, useRef } from 'react';
import API from '../utils/axiosInstance';

export default function PDFUploader({ subjectId, onUploaded }) {
  const [files, setFiles]         = useState([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver]   = useState(false);
  const [chromaOk, setChromaOk]   = useState(null);
  const fileInputRef              = useRef();

  useEffect(() => {
    fetchFiles();
    checkChroma();
  }, [subjectId]);

  const checkChroma = async () => {
    try {
      const { data } = await API.get('/upload/health');
      setChromaOk(data.data.chromaRunning);
    } catch { setChromaOk(false); }
  };

  const fetchFiles = async () => {
    try {
      const { data } = await API.get(`/upload/${subjectId}`);
      if (data.success) setFiles(data.data);
    } catch {}
  };

  const handleUpload = async (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'txt'].includes(ext)) {
      alert('Only PDF and TXT files are supported.');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('subjectId', subjectId);

    try {
      const { data } = await API.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.success) {
        await fetchFiles();
        if (onUploaded) onUploaded();
      }
    } catch (err) {
      alert('Upload failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this file and its embeddings?')) return;
    try {
      await API.delete(`/upload/${id}`);
      await fetchFiles();
      if (onUploaded) onUploaded();
    } catch {}
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div style={{ padding: '0 0 8px' }}>
      {chromaOk === false && (
        <div style={{
          background: 'rgba(249,168,69,0.1)', border: '1px solid rgba(249,168,69,0.2)',
          borderRadius: 8, padding: '8px 12px', marginBottom: 12,
          fontSize: 12, color: 'var(--warning)', display: 'flex', alignItems: 'center', gap: 7,
        }}>
          <i className="bi bi-exclamation-triangle-fill" />
          ChromaDB not running. Run:
          <code style={{ background: 'rgba(0,0,0,0.3)', padding: '1px 5px', borderRadius: 3 }}>
            chroma run --path ./chromadb
          </code>
        </div>
      )}

      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !uploading && fileInputRef.current?.click()}
        style={{
          border: `2px dashed ${dragOver ? 'var(--accent)' : 'var(--border)'}`,
          borderRadius: 10, padding: '20px 16px', textAlign: 'center',
          cursor: uploading ? 'not-allowed' : 'pointer',
          background: dragOver ? 'rgba(124,110,247,0.06)' : 'transparent',
          transition: 'all 0.15s ease', marginBottom: 14,
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt"
          style={{ display: 'none' }}
          onChange={(e) => handleUpload(e.target.files[0])}
        />
        {uploading ? (
          <div>
            <div style={{ fontSize: 22, marginBottom: 6 }}>
              <i className="bi bi-arrow-repeat" style={{
                color: 'var(--accent)',
                animation: 'spin 1s linear infinite',
                display: 'inline-block',
              }} />
            </div>
            <div style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 500 }}>
              Embedding document…
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>
              This may take a moment
            </div>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: 24, marginBottom: 6 }}>
              <i className="bi bi-cloud-arrow-up" style={{ color: 'var(--muted)' }} />
            </div>
            <div style={{ fontSize: 13, color: 'var(--text)', fontWeight: 500 }}>
              Drop PDF or TXT here
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>
              or click to browse · max 10MB
            </div>
          </div>
        )}
      </div>

      {files.length > 0 && (
        <div>
          <div style={{
            fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
            letterSpacing: '0.07em', color: 'var(--muted)', marginBottom: 8,
          }}>
            Uploaded Files ({files.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {files.map(f => (
              <div key={f._id} style={{
                background: 'var(--bg)', border: '1px solid var(--border)',
                borderRadius: 8, padding: '9px 12px',
                display: 'flex', alignItems: 'center', gap: 10,
              }}>
                <i
                  className={`bi ${f.fileType === 'pdf' ? 'bi-file-earmark-pdf' : 'bi-file-earmark-text'}`}
                  style={{ color: f.fileType === 'pdf' ? '#e05c6e' : 'var(--teal)', fontSize: 18, flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 12.5, color: 'var(--text)', fontWeight: 500,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>
                    {f.originalName}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 1, display: 'flex', gap: 8 }}>
                    <span>{formatSize(f.fileSize)}</span>
                    {f.pageCount > 0 && <span>· {f.pageCount} pages</span>}
                    <span>· {f.chunkCount} chunks</span>
                  </div>
                </div>
                {f.embedded ? (
                  <span className="badge-pill badge-teal" style={{ fontSize: 10 }}>
                    <i className="bi bi-check-circle-fill" /> Ready
                  </span>
                ) : (
                  <span className="badge-pill badge-warning" style={{ fontSize: 10 }}>
                    <i className="bi bi-hourglass-split" /> Pending
                  </span>
                )}
                <button
                  className="subject-action-btn"
                  onClick={() => handleDelete(f._id)}
                  title="Delete file"
                  style={{ fontSize: 13, color: '#e05c6e' }}
                >
                  <i className="bi bi-trash" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}