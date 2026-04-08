import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">●</span> ShieldPay
        </div>
        <nav className="side-nav">
          <NavLink end className="side-link" to="/">
            Dashboard
          </NavLink>
          <NavLink className="side-link" to="/customers">
            Customers
          </NavLink>
          <NavLink className="side-link" to="/cards">
            Cards
          </NavLink>
          <NavLink className="side-link" to="/transactions">
            Transactions
          </NavLink>
          <NavLink className="side-link" to="/payments/new">
            New payment
          </NavLink>
          <NavLink className="side-link" to="/settings">
            Settings
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink className="side-link side-link-admin" to="/admin">
              Admin
            </NavLink>
          )}
        </nav>
        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-email">{user?.email}</div>
            <div className="user-role">{user?.role}</div>
          </div>
          <button type="button" className="btn btn-ghost btn-small" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
