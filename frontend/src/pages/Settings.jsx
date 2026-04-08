import { useEffect, useState } from 'react';
import api from '../api/client.js';

export default function Settings() {
  const [profile, setProfile] = useState(null);
  const [keys, setKeys] = useState([]);
  const [hooks, setHooks] = useState([]);
  const [display_name, setDisplayName] = useState('');
  const [hookUrl, setHookUrl] = useState('https://example.com/hook');
  const [keyLabel, setKeyLabel] = useState('Rotation');
  const [resetEmail, setResetEmail] = useState('');
  const [labOut, setLabOut] = useState(null);
  const [error, setError] = useState('');

  async function loadAll() {
    setError('');
    try {
      const [p, k, w] = await Promise.all([
        api.get('/settings/profile'),
        api.get('/settings/api-keys').catch(() => ({ data: { api_keys: [] } })),
        api.get('/settings/webhooks').catch(() => ({ data: { webhooks: [] } })),
      ]);
      setProfile(p.data);
      setDisplayName(p.data.display_name || '');
      setKeys(k.data.api_keys || []);
      setHooks(w.data.webhooks || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load settings');
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveProfile(e) {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.put('/settings/profile', { display_name });
      setProfile(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Save failed');
    }
  }

  async function createKey(e) {
    e.preventDefault();
    const { data } = await api.post('/settings/api-keys', { label: keyLabel });
    setKeys((prev) => [data, ...prev]);
  }

  async function createHook(e) {
    e.preventDefault();
    const { data } = await api.post('/settings/webhooks', {
      url: hookUrl,
      secret: 'whsec_demo',
    });
    setHooks((prev) => [data, ...prev]);
  }

  async function downloadCustomers() {
    setError('');
    try {
      const res = await api.get('/settings/export/customers.json', {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'customers.json';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.error || 'Export failed');
    }
  }

  async function labReset(e) {
    e.preventDefault();
    setLabOut(null);
    setError('');
    try {
      const { data } = await api.post('/auth/lab-instant-reset', {
        email: resetEmail,
      });
      setLabOut(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Reset failed');
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Settings</h1>
      </div>
      {error && <div className="error-banner">{error}</div>}

      <div className="card">
        <h2 className="card-title">Profile</h2>
        {profile && (
          <form className="stack-form" onSubmit={saveProfile}>
            <div className="form-field">
              <label>Email</label>
              <input value={profile.email} disabled />
            </div>
            <div className="form-field">
              <label htmlFor="dn">Display name</label>
              <input
                id="dn"
                value={display_name}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Save profile
            </button>
          </form>
        )}
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h2 className="card-title">API keys</h2>
        <form className="row-inline" onSubmit={createKey}>
          <input
            value={keyLabel}
            onChange={(e) => setKeyLabel(e.target.value)}
            placeholder="Label"
          />
          <button type="submit" className="btn btn-secondary">
            Generate
          </button>
        </form>
        <ul className="kv-list">
          {keys.map((k) => (
            <li key={k.id}>
              <code>{k.key_value}</code> — {k.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h2 className="card-title">Webhooks</h2>
        <form className="row-inline" onSubmit={createHook}>
          <input
            className="input-grow"
            value={hookUrl}
            onChange={(e) => setHookUrl(e.target.value)}
          />
          <button type="submit" className="btn btn-secondary">
            Add
          </button>
        </form>
        <ul className="kv-list">
          {hooks.map((h) => (
            <li key={h.id}>
              {h.url} <span className="muted">secret: {h.secret}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h2 className="card-title">Export</h2>
        <button type="button" className="btn btn-secondary" onClick={downloadCustomers}>
          Download customers.json
        </button>
        <p className="muted small-gap">
          Uses secure httpOnly auth cookie session.
        </p>
      </div>

      <div className="card lab-card" style={{ marginTop: '1rem' }}>
        <h2 className="card-title">Lab: password reset flow</h2>
        <p className="muted">
          Returns a generic reset response without exposing credentials in API output.
        </p>
        <form className="row-inline" onSubmit={labReset}>
          <input
            type="email"
            placeholder="user email"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-danger-ghost">
            Run lab reset
          </button>
        </form>
        {labOut && (
          <pre className="code-block">{JSON.stringify(labOut, null, 2)}</pre>
        )}
      </div>
    </div>
  );
}
