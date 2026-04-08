import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client.js';

export default function Customers() {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  async function load(q) {
    setError('');
    try {
      const params = q ? { search: q } : {};
      const { data } = await api.get('/customers', { params });
      setRows(data.customers || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load');
    }
  }

  useEffect(() => {
    load('');
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1>Customers</h1>
      </div>
      {error && <div className="error-banner">{error}</div>}
      <div className="toolbar">
        <input
          className="input-grow"
          placeholder="Search name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load(search)}
        />
        <button type="button" className="btn btn-secondary" onClick={() => load(search)}>
          Search
        </button>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link to={`/customers/${c.id}`}>{c.id}</Link>
                </td>
                <td>{c.name}</td>
                <td>{c.email || '—'}</td>
                <td>{c.phone || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
