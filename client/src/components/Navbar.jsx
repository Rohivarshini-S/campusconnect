import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useWishlist } from '../context/WishlistContext';
import { listFrom } from '../utils';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { items } = useWishlist();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pending, setPending] = useState(0);

  // Keeps the "pending requests" badge fresh:
  // on page change, every 30 seconds, and whenever the dashboard announces a change.
  useEffect(() => {
    if (!user) return;
    let active = true;

    const load = async () => {
      try {
        const { data } = await api.get('/requests/received');
        if (active) {
          setPending(listFrom(data, 'requests').filter((r) => r.status === 'pending').length);
        }
      } catch {
        /* ignore */
      }
    };

    load();
    const timer = setInterval(load, 30000);
    window.addEventListener('requests-changed', load);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('requests-changed', load);
    };
  }, [user, location.pathname]);

  const handleLogout = () => {
    logout();
    toast.success('You have been logged out');
    navigate('/');
  };

  const pendingCount = user ? pending : 0;

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="brand">
          🎓 <span>CampusConnect</span>
        </Link>

        <button
          className="nav-toggle"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          {menuOpen ? '✕' : '☰'}
        </button>

        <nav
          className={`nav-links ${menuOpen ? 'open' : ''}`}
          onClick={() => setMenuOpen(false)}
        >
          <NavLink to="/" end>Browse</NavLink>

          {user ? (
            <>
              <NavLink to="/dashboard">
                Dashboard
                {pendingCount > 0 && <span className="badge-dot">{pendingCount}</span>}
              </NavLink>
              <Link to="/dashboard?tab=wishlist">
                ♥ Wishlist
                {items.length > 0 && <span className="badge-dot soft">{items.length}</span>}
              </Link>
              <Link to="/products/new" className="btn btn-primary btn-sm">
                + Sell an item
              </Link>
              <div className="user-chip">
                <span className="avatar">{user.name?.charAt(0).toUpperCase()}</span>
                <span className="user-name">{user.name?.split(' ')[0]}</span>
                {user.role === 'admin' && <span className="admin-tag">Admin</span>}
              </div>
              <button className="btn btn-outline btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <Link to="/register" className="btn btn-primary btn-sm">
                Join free
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}