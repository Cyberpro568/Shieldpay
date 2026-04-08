import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/client.js';

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/customers/${id}`)
      .then((res) => setCustomer(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Not found'));
  }, [id]);

  async function handleDelete() {
    if (!window.confirm('Delete this customer?')) return;
    try {
      await api.delete(`/customers/${id}`);
      navigate('/customers');
    } catch (err) {
      setError(err.response?.data?.error || 'Delete failed');
    }
  }

  if (error && !customer) {
    return (
      <div>
        <div className="error-banner">{error}</div>
        <Link to="/customers">Back</Link>
      </div>
    );
  }
  if (!customer) {
    return <p className="muted">Loading…</p>;
  }

  return (
    <div>
      <div className="page-header">
        <h1>{customer.name}</h1>
        <div className="row-actions">
          <Link to="/customers" className="btn btn-ghost">
            Back
          </Link>
          <button type="button" className="btn btn-danger" onClick={handleDelete}>
            Delete
          </button>
        </div>
      </div>
      {error && <div className="error-banner">{error}</div>}
      <div className="card">
        <dl className="dl-grid">
          <dt>ID</dt>
          <dd>{customer.id}</dd>
          <dt>Email</dt>
          <dd>{customer.email || '—'}</dd>
          <dt>Phone</dt>
          <dd>{customer.phone || '—'}</dd>
          <dt>Created</dt>
          <dd>{customer.created_at}</dd>
        </dl>
      </div>
    </div>
  );
}
