import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/authContext.js';
import { apiErrorMessage } from '../api/client.js';
import { getHomeContent, uploadHomeVideo } from '../api/homeContent.js';

export default function HomeContent() {
  const { can } = useAuth();
  const [videoUrl, setVideoUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getHomeContent();
      setVideoUrl(data.homeVideoUrl);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load home content'));
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const submitUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('video', file);
      const data = await uploadHomeVideo(fd);
      setVideoUrl(data.homeVideoUrl);
      setFile(null);
    } catch (err) {
      setError(apiErrorMessage(err, 'Upload failed'));
    } finally {
      setBusy(false);
    }
  };

  if (!can('settings:manage')) {
    return <div className="card" style={{ padding: 24 }}>You do not have access to Home Content.</div>;
  }

  return (
    <div>
      <div className="page-head">
        <h1>Home Content</h1>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card" style={{ padding: 24 }}>
        <h2 style={{ marginTop: 0 }}>Home Screen Video</h2>
        <p className="field-hint">This video plays on the user app&apos;s home screen.</p>

        {loading ? (
          <p>Loading…</p>
        ) : videoUrl ? (
          <video src={videoUrl} controls style={{ maxWidth: '100%', maxHeight: 300, borderRadius: 8 }} />
        ) : (
          <p className="field-hint">No video uploaded yet.</p>
        )}

        <form onSubmit={submitUpload} style={{ marginTop: 16 }}>
          <div className="field">
            <label>Replace video</label>
            <input type="file" accept="video/*" onChange={(e) => setFile(e.target.files[0])} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy || !file}>
            {busy ? 'Uploading…' : 'Upload Video'}
          </button>
        </form>
      </div>
    </div>
  );
}
