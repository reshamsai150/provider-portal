import { useState } from 'react';
import { Link, NavLink, Outlet, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from './ui';

export function ProtectedRoute({ role }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/provider'} replace />;
  return <Outlet />;
}

export function GuestRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/provider'} replace />;
  return <Outlet />;
}

function ThemeToggle() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('theme', next);
    setTheme(next);
  };
  return (
    <button className="btn btn-ghost" onClick={toggle} aria-label="Toggle dark mode">
      {theme === 'dark' ? 'Light' : 'Dark'}
    </button>
  );
}

export function Shell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = user?.role === 'admin'
    ? [['/admin', 'Provider applications', true]]
    : [['/provider', 'My application', true], ['/provider/profile', 'Profile & documents']];

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand"><span className="brand-dot" aria-hidden="true" />Partner Portal</Link>
        {user && (
          <nav className="topnav">
            {links.map(([to, label, end]) => (
              <NavLink key={to} to={to} end={end}>{label}</NavLink>
            ))}
          </nav>
        )}
        <div className="topbar-right">
          <ThemeToggle />
          {user && (
            <>
              <span className="whoami">{user.name}</span>
              <button className="btn btn-ghost" onClick={() => { logout(); navigate('/login'); }}>Log out</button>
            </>
          )}
        </div>
      </header>
      <main className="container"><Outlet /></main>
    </>
  );
}
