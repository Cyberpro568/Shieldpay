import { useEffect, useState } from 'react';
import api from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Admin() {
  const { login, user } = useAuth();
  const [users, setUsers] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  async function refresh() {
    setError('');
    try {
      const [u, m] = await Promise.all([
        api.get('/admin/users'),
        api.get('/admin/merchants'),
      ]);
      setUsers(u.data.users || []);
      setMerchants(m.data.merchants || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load admin data');
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function impersonate(id) {
    setMsg('');
    setError('');
    try {
      const { data } = await api.post(`/admin/impersonate/${id}`);
      login({
        id: data.user.id,
        email: data.user.email,
        role: data.user.role,
        merchant_id: data.user.merchant_id,
        display_name: data.user.display_name,
      });
      setMsg('Switched session to selected user (lab impersonation). Reload pages as needed.');
    } catch (err) {
      setError(err.response?.data?.error || 'Impersonation failed');
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Admin</h1>
        <p className="subtitle-inline">
          Lab baseline: these endpoints only check JWT, not admin role.
        </p>
      </div>
      {error && <div className="error-banner">{error}</div>}
      {msg && <div className="ok-banner">{msg}</div>}
      <p className="muted">
        Signed in as <strong>{user?.email}</strong> ({user?.role})
      </p>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h2 className="card-title">Merchants</h2>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {merchants.map((m) => (
                <tr key={m.id}>
                  <td>{m.id}</td>
                  <td>{m.business_name}</td>
                  <td className="muted">{m.created_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h2 className="card-title">Users · impersonate</h2>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>ID</th>
                <th>Email</th>
                <th>Role</th>
                <th>Merchant</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>{u.merchant_id ?? '—'}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-small"
                      onClick={() => impersonate(u.id)}
                    >
                      Act as
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
