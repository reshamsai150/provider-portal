import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, fileUrl, parseError } from '../api';
import { Alert, Pagination, Spinner, StatusBadge, fmtDate, initials, useDebounced } from '../components/ui';

export default function AdminProviders({ embedded = false }) {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const debounced = useDebounced(search);
  const [categories, setCategories] = useState([]);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const status = params.get('status') || '';
  const category = params.get('category') || '';
  const page = Number(params.get('page') || 1);

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: '1', ...patch }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  useEffect(() => { api.get('/meta').then((r) => setCategories(r.data.categories)); }, []);
  useEffect(() => { if ((params.get('search') || '') !== debounced) update({ search: debounced }); /* eslint-disable-next-line */ }, [debounced]);

  useEffect(() => {
    setData(null); setError('');
    api.get('/admin/providers', { params: { status: status || undefined, category: category || undefined, search: params.get('search') || undefined, page, limit: 8 } })
      .then((r) => setData(r.data)).catch((e) => setError(parseError(e).message));
  }, [params]); // eslint-disable-line

  return (
    <div className="stack">
      {!embedded && <h1>Providers</h1>}
      <div className="card filters">
        <input className="input" type="search" placeholder="Search name, email, phone or city" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search providers" />
        <select className="input" value={status} onChange={(e) => update({ status: e.target.value })} aria-label="Filter by status">
          <option value="">All statuses</option>
          <option value="submitted">Under review</option><option value="approved">Approved</option>
          <option value="rejected">Rejected</option><option value="draft">Draft</option>
        </select>
        <select className="input" value={category} onChange={(e) => update({ category: e.target.value })} aria-label="Filter by category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <Alert>{error}</Alert>
      {!data && !error && <Spinner />}
      {data && (data.items.length === 0 ? <div className="card empty"><p>No providers match these filters.</p></div> : (
        <>
          <div className="card table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Provider</th>
                  <th>Services</th>
                  <th>City</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>View</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <Link to={`/admin/providers/${p._id}`} className="person">
                        <span className="avatar">{p.photo?.url ? <img src={fileUrl(p.photo.url)} alt="" /> : initials(p.user?.name)}</span>
                        <span><strong>{p.user?.name}</strong><span className="muted small block">{p.user?.email}</span></span>
                      </Link>
                    </td>
                    <td>{p.categories.slice(0, 2).join(', ') || '—'}{p.categories.length > 2 && ` +${p.categories.length - 2}`}</td>
                    <td>{p.location?.city || '—'}</td>
                    <td>{fmtDate(p.submittedAt)}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td>
                      <Link to={`/admin/providers/${p._id}`} className="btn btn-ghost btn-sm">Review application</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="row between wrap"><span className="muted small">{data.total} results</span><Pagination page={data.page} pages={data.pages} onChange={(n) => update({ page: String(n) })} /></div>
        </>
      ))}
    </div>
  );
}
