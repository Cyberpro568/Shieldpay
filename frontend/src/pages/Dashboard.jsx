import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';

function money(cents) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format((cents || 0) / 100);
}

function lastSevenDays() {
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [adminMeta, setAdminMeta] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.role === 'admin' && !user?.merchant_id) {
      Promise.all([api.get('/admin/users'), api.get('/admin/merchants')])
        .then(([u, m]) => {
          setAdminMeta({
            users: u.data.users?.length ?? 0,
            merchants: m.data.merchants?.length ?? 0,
          });
        })
        .catch((err) => setError(err.response?.data?.error || 'Failed to load'));
      return;
    }
    api
      .get('/stats/dashboard')
      .then((res) => setStats(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load'));
  }, [user]);

  const days = lastSevenDays();
  const byDayMap = Object.fromEntries(
    (stats?.by_day || []).map((d) => [d.day, d]),
  );
  const maxCents = Math.max(
    1,
    ...days.map((d) => byDayMap[d]?.succeeded_cents || 0),
  );

  if (user?.role === 'admin' && !user?.merchant_id) {
    return (
      <div>
        <div className="page-header">
          <h1>Admin overview</h1>
        </div>
        {error && <div className="error-banner">{error}</div>}
        <div className="grid-3">
          <div className="stat-card">
            <div className="stat-label">Users</div>
            <div className="stat-value">{adminMeta?.users ?? '—'}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Merchants</div>
            <div className="stat-value">{adminMeta?.merchants ?? '—'}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Console</div>
            <Link className="btn btn-primary" to="/admin">
              Open admin
            </Link>
          </div>
        </div>
        <p className="muted" style={{ marginTop: '1.5rem' }}>
          Sign in as a merchant to see payment stats and charts.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
      </div>
      {error && <div className="error-banner">{error}</div>}
      {stats && (
        <>
          <div className="grid-3">
            <div className="stat-card">
              <div className="stat-label">Customers</div>
              <div className="stat-value">{stats.totals.customer_count}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Saved cards</div>
              <div className="stat-value">{stats.totals.card_count}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Succeeded volume</div>
              <div className="stat-value accent">
                {money(stats.totals.volume_cents)}
              </div>
            </div>
          </div>

          <div className="card" style={{ marginTop: '1.5rem' }}>
            <h2 className="card-title">Last 7 days (succeeded)</h2>
            <div className="bar-chart">
              {days.map((day) => {
                const cents = byDayMap[day]?.succeeded_cents || 0;
                const h = Math.round((cents / maxCents) * 100);
                return (
                  <div key={day} className="bar-col">
                    <div className="bar-track">
                      <div className="bar-fill" style={{ height: `${h}%` }} title={money(cents)} />
                    </div>
                    <div className="bar-label">{day.slice(5)}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card" style={{ marginTop: '1.5rem' }}>
            <div className="card-head">
              <h2 className="card-title">Recent transactions</h2>
              <Link to="/transactions" className="link-accent">
                View all
              </Link>
            </div>
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Customer</th>
                    <th>When</th>
                  </tr>
                </thead>
                <tbody>
                  {(stats.recent_transactions || []).map((t) => (
                    <tr key={t.id}>
                      <td>
                        <Link to={`/transactions/${t.id}`}>{t.id}</Link>
                      </td>
                      <td>{money(t.amount_cents)}</td>
                      <td>{t.status}</td>
                      <td>{t.customer_name || '—'}</td>
                      <td className="muted">{t.created_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
