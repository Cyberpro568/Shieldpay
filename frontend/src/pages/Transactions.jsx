import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client.js';

function money(cents) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format((cents || 0) / 100);
}

export default function Transactions() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/transactions')
      .then((res) => setRows(res.data.transactions || []))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load'));
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1>Transactions</h1>
      </div>
      {error && <div className="error-banner">{error}</div>}
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>ID</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Customer</th>
              <th>Description</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id}>
                <td>
                  <Link to={`/transactions/${t.id}`}>{t.id}</Link>
                </td>
                <td>{money(t.amount_cents)}</td>
                <td>
                  <span
                    className={
                      t.status === 'succeeded'
                        ? 'badge badge-ok'
                        : t.status === 'failed'
                          ? 'badge badge-bad'
                          : 'badge badge-pending'
                    }
                  >
                    {t.status}
                  </span>
                </td>
                <td>{t.customer_name || '—'}</td>
                <td>{t.description || '—'}</td>
                <td className="muted">{t.created_at}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
