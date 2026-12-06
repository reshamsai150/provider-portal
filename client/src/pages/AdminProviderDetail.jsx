import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, fileUrl, parseError } from '../api';
import { Alert, Field, Spinner, StatusBadge, fmtDate, initials } from '../components/ui';

const DOC_LABELS = { id_proof: 'ID proof', address_proof: 'Address proof', certification: 'Certification', other: 'Other' };

export default function AdminProviderDetail() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [rejecting, setRejecting] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [stale, setStale] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);

  const load = useCallback(() => {
    setError('');
    setStale(false);
    setRejecting(false);
    api.get(`/admin/providers/${id}`)
      .then((r) => setP(r.data.provider))
      .catch((e) => setError(parseError(e).message));
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const review = async (status) => {
    if (status === 'approved' && !window.confirm('Approve this provider? Their profile will be locked.')) return;
    setBusy(true); setError(''); setErrors({}); setStale(false);
    try {
      const { data } = await api.patch(`/admin/providers/${id}/review`, {
        status,
        remarks: status === 'rejected' ? remarks : '',
        expectedUpdatedAt: p.updatedAt,
      });
      setP(data.provider);
      setRemarks('');
      setRejecting(false);
    } catch (e) {
      if (e.response?.status === 409) setStale(true);
      const r = parseError(e);
      setError(r.message);
      setErrors(r.details);
    } finally {
      setBusy(false);
    }
  };

  if (!p) return error ? <Alert>{error}</Alert> : <Spinner />;
  const isImg = (d) => d.mimeType?.startsWith('image/');

  return (
    <div className="stack">
      <Link to="/admin" className="muted">← Provider applications</Link>

      <section className="card">
        <div className="row between wrap">
          <div className="row">
            <div className="avatar avatar-lg">{p.photo?.url ? <img src={fileUrl(p.photo.url)} alt={p.user.name} /> : initials(p.user.name)}</div>
            <div>
              <h1>{p.user.name}</h1>
              <p className="muted">{p.user.email} · {p.user.phone} · {p.experienceYears} yrs experience</p>
              <p className="muted small">Registered {fmtDate(p.user.createdAt)} · Submitted {fmtDate(p.submittedAt)}</p>
            </div>
          </div>
          <StatusBadge status={p.status} />
        </div>
        {p.bio && <p style={{ marginTop: '1rem', marginBottom: 0 }}>{p.bio}</p>}
      </section>

      <div className="grid2 top">
        <section className="card">
          <h2>Services & skills</h2>
          <dl>
            <dt>Services</dt><dd className="chips">{p.categories.map((c) => <span key={c} className="chip on">{c}</span>)}</dd>
            <dt>Skills</dt><dd className="chips">{p.skills.map((c) => <span key={c} className="chip">{c}</span>)}</dd>
          </dl>
        </section>
        <section className="card">
          <h2>Location</h2>
          <dl>
            <dt>Address</dt><dd>{p.location?.address || '—'}</dd>
            <dt>City, state</dt><dd>{[p.location?.city, p.location?.state].filter(Boolean).join(', ') || '—'}</dd>
            <dt>Pincode</dt><dd>{p.location?.pincode || '—'}</dd>
            <dt>Service radius</dt><dd>{p.location?.serviceRadiusKm} km</dd>
          </dl>
        </section>
      </div>

      <section className="card">
        <h2>Verification documents</h2>
        {p.documents.length === 0 ? <p className="muted">No documents uploaded.</p> : (
          <div className="docgrid">
            {p.documents.map((d) => (
              <div key={d._id} className="doccard">
                {isImg(d) ? (
                  <button type="button" className="docthumb" onClick={() => setPreview(d)}>
                    <img src={fileUrl(d.url)} alt={DOC_LABELS[d.type]} />
                  </button>
                ) : (
                  <a className="docthumb pdf" href={fileUrl(d.url)} target="_blank" rel="noreferrer">PDF</a>
                )}
                <strong>{DOC_LABELS[d.type]}</strong>
                <span className="muted small" style={{ wordBreak: 'break-word' }}>{d.originalName}</span>
                {isImg(d) ? (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPreview(d)}>View</button>
                ) : (
                  <a href={fileUrl(d.url)} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">View</a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {p.status === 'submitted' ? (
        <section className="card">
          <h2>Decision</h2>
          <Alert>{error}</Alert>
          {stale && (
            <div style={{ marginBottom: '1rem' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={load}>Reload application</button>
            </div>
          )}
          {rejecting ? (
            <div className="stack">
              <Field label="Rejection remarks" error={errors.remarks} hint="Required. The provider will see this on their dashboard.">
                <textarea
                  className="input"
                  rows="3"
                  maxLength={500}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Please upload a clearer copy of your ID proof."
                  autoFocus
                />
              </Field>
              <div className="row">
                <button type="button" className="btn btn-danger" disabled={busy} onClick={() => review('rejected')}>
                  {busy ? 'Saving…' : 'Confirm reject'}
                </button>
                <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => { setRejecting(false); setErrors({}); setError(''); }}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="row">
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => review('approved')}>
                {busy ? 'Saving…' : 'Approve'}
              </button>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => setRejecting(true)}>
                Reject
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="card">
          <h2>Review</h2>
          <p className="muted">
            {p.status === 'draft'
              ? 'This application is still a draft and cannot be approved or rejected yet.'
              : `${p.status === 'approved' ? 'Approved' : 'Rejected'} on ${fmtDate(p.reviewedAt)}${p.reviewedBy ? ` by ${p.reviewedBy.name}` : ''}.`}
          </p>
          {p.remarks && <p>{p.remarks}</p>}
        </section>
      )}

      {preview && (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={() => setPreview(null)}>
          <img src={fileUrl(preview.url)} alt={DOC_LABELS[preview.type]} />
        </div>
      )}
    </div>
  );
}
