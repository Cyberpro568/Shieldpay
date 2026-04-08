import { useEffect, useState } from 'react';
import api from '../api/client.js';

export default function Cards() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/cards')
      .then((res) => setRows(res.data.cards || []))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load'));
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1>Cards</h1>
        <p className="subtitle-inline">
          Stored cards are masked in responses for safer handling.
        </p>
      </div>
      {error && <div className="error-banner">{error}</div>}
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>ID</th>
              <th>Customer</th>
              <th>Label</th>
              <th>PAN</th>
              <th>Brand</th>
              <th>Expires</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td>{c.customer_name}</td>
                <td>{c.label || '—'}</td>
                <td className="mono">{c.pan_masked || '—'}</td>
                <td>{c.brand}</td>
                <td>
                  {c.exp_month}/{c.exp_year}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
