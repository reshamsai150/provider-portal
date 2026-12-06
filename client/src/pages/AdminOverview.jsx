import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, parseError } from '../api';
import { Alert, Spinner } from '../components/ui';
import AdminProviders from './AdminProviders';

export default function AdminOverview() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/admin/stats').then((r) => setS(r.data)).catch((e) => setError(parseError(e).message)); }, []);
  if (!s) return error ? <Alert>{error}</Alert> : <Spinner />;

  const tiles = [
    ['Total providers', s.total, 'all', '/admin'],
    ['Under review', s.submitted, 'submitted', '/admin?status=submitted', true],
    ['Approved', s.approved, 'approved', '/admin?status=approved'],
    ['Rejected', s.rejected, 'rejected', '/admin?status=rejected'],
  ];

  return (
    <div className="stack">
      <div className="row between wrap">
        <div>
          <h1>Admin dashboard</h1>
          <p className="muted">{s.newThisWeek} joined in the last 7 days · {s.draft} in draft</p>
        </div>
        <Link className="btn btn-primary" to="/admin?status=submitted">Review queue ({s.submitted})</Link>
      </div>
      <div className="tiles">
        {tiles.map(([label, n, status, to, hot]) => (
          <Link key={status} to={to} className={`card tile tile-${status} ${hot ? 'tile-hot' : ''}`}>
            <span className="tile-n">{n}</span>
            <span>{label}</span>
          </Link>
        ))}
      </div>
      <AdminProviders embedded />
    </div>
  );
}
