import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Login() {
  const { login, isAuthenticated, bootstrapped } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('merchant@demo.com');
  const [password, setPassword] = useState('Demo1234!');
  const [error, setError] = useState('');

  if (bootstrapped && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post('/auth/login', { email, password });
      login(data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    }
  }

  return (
    <div className="page-center">
      <div className="auth-card">
        <h1>ShieldPay</h1>
        <p className="subtitle">Multi-merchant demo dashboard · fake money only</p>
        {error && <div className="error-banner">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Sign in
          </button>
        </form>
        <p className="hint-box">
          Seeded demo: <code>merchant@demo.com</code> / <code>Demo1234!</code>
        </p>
        <p style={{ marginTop: '1rem' }}>
          <Link to="/register">Create merchant account</Link>
        </p>
      </div>
    </div>
  );
}
