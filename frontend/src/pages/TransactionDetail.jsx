import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/client.js';

function money(cents) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format((cents || 0) / 100);
}

export default function TransactionDetail() {
  const { id } = useParams();
  const [tx, setTx] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/transactions/${id}`)
      .then((res) => setTx(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Not found'));
  }, [id]);

  if (error && !tx) {
    return (
      <div>
        <div className="error-banner">{error}</div>
        <Link to="/transactions">Back</Link>
      </div>
    );
  }
  if (!tx) {
    return <p className="muted">Loading…</p>;
  }

  return (
    <div>
      <div className="page-header">
        <h1>Transaction #{tx.id}</h1>
        <Link to="/transactions" className="btn btn-ghost">
          Back
        </Link>
      </div>
      <div className="card">
        <dl className="dl-grid">
          <dt>Amount</dt>
          <dd>{money(tx.amount_cents)}</dd>
          <dt>Currency</dt>
          <dd>{tx.currency}</dd>
          <dt>Status</dt>
          <dd>{tx.status}</dd>
          <dt>Description</dt>
          <dd>{tx.description || '—'}</dd>
          <dt>Card</dt>
          <dd>{tx.card_pan_masked || '—'}</dd>
          <dt>Brand</dt>
          <dd>{tx.card_brand || '—'}</dd>
          <dt>Created</dt>
          <dd>{tx.created_at}</dd>
        </dl>
      </div>
    </div>
  );
}
