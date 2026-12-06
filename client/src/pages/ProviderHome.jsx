import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, parseError } from '../api';
import { Alert, Spinner, StatusBadge, fmtDate } from '../components/ui';
import { CheckIcon } from '../components/Icons';

const COPY = {
  draft: ['Finish your profile', 'Complete the steps below, then submit your application for verification.'],
  submitted: ['Your application is under review', 'Our team is checking your details and documents. Editing now will return your application to draft until you submit again.'],
  approved: ['You are verified', 'Your profile is approved and live. Profile editing is now locked.'],
  rejected: ['Changes needed', 'Read the reviewer\'s remarks, update your profile and submit again.'],
};

export default function ProviderHome() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/provider/profile').then((r) => setData(r.data)).catch((e) => setError(parseError(e).message));
  }, []);

  const submit = async () => {
    setBusy(true); setError('');
    try { setData((await api.post('/provider/submit')).data); } catch (e) { setError(parseError(e).message); } finally { setBusy(false); }
  };

  if (!data) return error ? <Alert>{error}</Alert> : <Spinner />;
  const { provider: p, missing } = data;
  const [title, text] = COPY[p.status];
  const steps = [
    ['Profile photo', !!p.photo?.url],
    ['Service categories', p.categories.length > 0],
    ['Skills and experience', p.skills.length > 0],
    ['Service location', !!(p.location?.city && p.location?.pincode)],
    ['ID proof uploaded', p.documents.some((d) => d.type === 'id_proof')],
  ];

  return (
    <div className="stack">
      <section className={`card status-card status-${p.status}`}>
        <div>
          <StatusBadge status={p.status} />
          <h1>{title}</h1>
          <p className="muted">{text}</p>
          {p.submittedAt && <p className="muted small">Submitted {fmtDate(p.submittedAt)}{p.reviewedAt && ` · Reviewed ${fmtDate(p.reviewedAt)}`}</p>}
        </div>
        <div className="row">
          {p.status === 'draft' && (
            <Link className="btn btn-primary" to="/provider/profile">Continue application</Link>
          )}
          {p.status === 'submitted' && (
            <Link className="btn btn-ghost" to="/provider/profile">Edit profile</Link>
          )}
          {p.status === 'rejected' && (
            <>
              <Link className="btn btn-primary" to="/provider/profile">Edit and resubmit</Link>
              {missing.length === 0 && (
                <button className="btn btn-ghost" onClick={submit} disabled={busy}>
                  {busy && <span className="spinner-sm" aria-hidden="true" />}
                  {busy ? 'Submitting…' : 'Submit for review'}
                </button>
              )}
            </>
          )}
        </div>
      </section>

      <Alert>{error}</Alert>
      {p.status === 'rejected' && p.remarks && (
        <section className="card remarks"><h2>Reviewer remarks</h2><p>{p.remarks}</p></section>
      )}

      <section className="card">
        <h2>Application checklist</h2>
        <ol className="checklist">
          {steps.map(([label, done]) => (
            <li key={label} className={done ? 'done' : ''}><span className="tick">{done ? <CheckIcon size={13} /> : ''}</span>{label}</li>
          ))}
        </ol>
        {missing.length > 0 && p.status !== 'approved' && (
          <p className="muted small">Still needed: {[...new Set(missing)].join(', ')}. <Link to="/provider/profile">Go to profile</Link></p>
        )}
      </section>
    </div>
  );
}
