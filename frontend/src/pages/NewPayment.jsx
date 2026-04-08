import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client.js';

export default function NewPayment() {
  const navigate = useNavigate();
  const [cards, setCards] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [card_id, setCardId] = useState('');
  const [customer_id, setCustomerId] = useState('');
  const [amount_dollars, setAmount] = useState('12.99');
  const [description, setDescription] = useState('Demo charge');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/cards'), api.get('/customers')])
      .then(([cr, cu]) => {
        setCards(cr.data.cards || []);
        setCustomers(cu.data.customers || []);
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/payments/process', {
        card_id: Number(card_id),
        customer_id: customer_id ? Number(customer_id) : undefined,
        amount_dollars: Number(amount_dollars),
        description,
      });
      navigate(`/transactions/${data.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Payment failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>New payment</h1>
      </div>
      {error && <div className="error-banner">{error}</div>}
      <div className="card narrow">
        <form className="stack-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="card">Card</label>
            <select
              id="card"
              required
              value={card_id}
              onChange={(e) => setCardId(e.target.value)}
            >
              <option value="">Select card</option>
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label || c.brand} · {c.pan?.slice(-4)} (id {c.id})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="cust">Customer (optional override)</label>
            <select
              id="cust"
              value={customer_id}
              onChange={(e) => setCustomerId(e.target.value)}
            >
              <option value="">From card</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="amt">Amount (USD)</label>
            <input
              id="amt"
              type="number"
              step="0.01"
              min="0.01"
              value={amount_dollars}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor="desc">Description</label>
            <input
              id="desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Processing…' : 'Process (demo)'}
          </button>
        </form>
      </div>
    </div>
  );
}
