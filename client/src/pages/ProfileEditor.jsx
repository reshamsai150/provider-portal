import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, fileUrl, parseError } from '../api';
import { Alert, Field, Spinner, StatusBadge, initials } from '../components/ui';
import {
  CameraIcon,
  CheckIcon,
  FileImageIcon,
  FilePdfIcon,
  TrashIcon,
  UploadIcon,
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';

const DOC_LABELS = { id_proof: 'ID proof', address_proof: 'Address proof', certification: 'Certification', other: 'Other' };
const MAX_MB = 5;
const STEPS = [
  { id: 'profile', label: 'Profile', kicker: 'Step 1 of 4', title: 'Tell us about yourself' },
  { id: 'services', label: 'Services', kicker: 'Step 2 of 4', title: 'Services & skills' },
  { id: 'location', label: 'Location', kicker: 'Step 3 of 4', title: 'Where do you work?' },
  { id: 'documents', label: 'Documents', kicker: 'Step 4 of 4', title: 'Verification documents' },
];

export default function ProfileEditor() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [meta, setMeta] = useState(null);
  const [provider, setProvider] = useState(null);
  const [missing, setMissing] = useState([]);
  const [form, setForm] = useState(null);
  const [skillInput, setSkillInput] = useState('');
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState({ kind: 'error', text: '' });
  const [busy, setBusy] = useState('');
  const [docProgress, setDocProgress] = useState(null);
  const [uploadingName, setUploadingName] = useState('');
  const [docType, setDocType] = useState('id_proof');
  const photoRef = useRef();
  const docRef = useRef();

  const hydrate = (payload) => {
    const p = payload.provider;
    setProvider(p);
    setMissing(payload.missing || []);
    setForm({
      bio: p.bio || '',
      experienceYears: p.experienceYears ?? 0,
      categories: p.categories,
      skills: p.skills,
      location: { address: '', city: '', state: '', pincode: '', serviceRadiusKm: 10, ...(p.location || {}) },
    });
  };

  useEffect(() => {
    Promise.all([api.get('/meta'), api.get('/provider/profile')])
      .then(([m, p]) => {
        setMeta(m.data);
        hydrate(p.data);
      })
      .catch((e) => setMsg({ kind: 'error', text: parseError(e).message }));
  }, []);

  if (!form || !meta) return msg.text ? <Alert>{msg.text}</Alert> : <Spinner />;

  const locked = provider.status === 'approved';
  const setLoc = (k, v) => setForm({ ...form, location: { ...form.location, [k]: v } });
  const toggleCat = (c) => {
    if (form.categories.includes(c)) {
      setErrors((e) => ({ ...e, categories: '' }));
      setForm({ ...form, categories: form.categories.filter((x) => x !== c) });
      return;
    }
    if (form.categories.length >= 5) {
      setErrors((e) => ({ ...e, categories: 'Choose up to 5 categories' }));
      return;
    }
    setErrors((e) => ({ ...e, categories: '' }));
    setForm({ ...form, categories: [...form.categories, c] });
  };

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !form.skills.some((x) => x.toLowerCase() === s.toLowerCase())) {
      setForm({ ...form, skills: [...form.skills, s] });
    }
    setSkillInput('');
  };

  const run = async (key, fn, okText) => {
    setBusy(key);
    setErrors({});
    setMsg({ kind: 'error', text: '' });
    try {
      await fn();
      if (okText) setMsg({ kind: 'success', text: okText });
      return true;
    } catch (e) {
      const { message, details } = parseError(e);
      setMsg({ kind: 'error', text: message });
      setErrors(details);
      return false;
    } finally {
      setBusy('');
    }
  };

  const saveAndContinue = async () => {
    if (locked) {
      setStep((s) => Math.min(STEPS.length - 1, s + 1));
      return;
    }
    const wasSubmitted = provider.status === 'submitted';
    const ok = await run('save', async () => {
      const { data } = await api.put('/provider/profile', form);
      hydrate(data);
    });
    if (ok) {
      setStep((s) => Math.min(STEPS.length - 1, s + 1));
      if (wasSubmitted) {
        setMsg({ kind: 'info', text: 'Changes saved as a draft. Please submit for review again when ready.' });
      }
    }
  };

  const uploadPhoto = (file) => {
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) return setMsg({ kind: 'error', text: `Photo must be under ${MAX_MB} MB` });
    const fd = new FormData();
    fd.append('photo', file);
    run('photo', async () => hydrate((await api.post('/provider/photo', fd)).data), 'Profile photo updated');
  };

  const uploadDoc = (file) => {
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) return setMsg({ kind: 'error', text: `File must be under ${MAX_MB} MB` });
    const fd = new FormData();
    fd.append('type', docType);
    fd.append('document', file);
    setUploadingName(file.name);
    setDocProgress(0);
    run(
      'doc',
      async () => {
        const res = await api.post('/provider/documents', fd, {
          onUploadProgress: (evt) => {
            if (evt.total) setDocProgress(Math.round((evt.loaded * 100) / evt.total));
          },
        });
        hydrate(res.data);
        if (docRef.current) docRef.current.value = '';
      },
      'Document uploaded'
    ).finally(() => {
      setDocProgress(null);
      setUploadingName('');
    });
  };

  const removeDoc = (id) =>
    run('doc', async () => hydrate((await api.delete(`/provider/documents/${id}`)).data), 'Document removed');

  const submitApplication = () =>
    run('submit', async () => {
      const { data } = await api.post('/provider/submit');
      hydrate(data);
      navigate('/provider');
    });

  const stepDone = [
    !!provider.photo?.url,
    form.categories.length > 0 && form.skills.length > 0,
    !!(form.location.city?.trim() && /^\d{6}$/.test(form.location.pincode || '')),
    provider.documents.some((d) => d.type === 'id_proof'),
  ];

  const current = STEPS[step];
  const progressPct = ((step + 1) / STEPS.length) * 100;
  const canSubmit = (provider.status === 'draft' || provider.status === 'rejected') && missing.length === 0;

  return (
    <div className="wizard-wrap">
      <div className="row between wrap">
        <div>
          <h1>Partner onboarding</h1>
          <p className="muted">Complete each step below. Your progress saves automatically as you continue.</p>
        </div>
        <StatusBadge status={provider.status} />
      </div>

      {/* Step indicator & animated progress bar */}
      <div className="stepper-shell">
        <div className="progress-track" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={STEPS.length}>
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
        <ol className="stepper">
          {STEPS.map((s, idx) => {
            const isActive = idx === step;
            const isDone = stepDone[idx] && !isActive;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  className={`step-btn ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
                  onClick={() => { setMsg({ kind: 'error', text: '' }); setStep(idx); }}
                  aria-current={isActive ? 'step' : undefined}
                >
                  <span className="step-dot">{isDone ? <CheckIcon size={14} /> : idx + 1}</span>
                  <span className="step-label">{s.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {locked && <Alert kind="info">Your application is approved, so profile editing is locked.</Alert>}
      <Alert kind={msg.kind}>{msg.text}</Alert>

      <div className="card wizard-card">
        <div key={step} className="step-panel">
          <div className="step-header">
            <span className="step-kicker">{current.kicker}</span>
            <h2>{current.title}</h2>
          </div>

          {step === 0 && (
            <fieldset disabled={locked} style={{ border: 0, padding: 0, margin: 0 }}>
              <div className="field">
                <span className="field-label">Profile photo</span>
                <div className="upload-card">
                  <div className="avatar avatar-lg">
                    {provider.photo?.url ? <img src={fileUrl(provider.photo.url)} alt="Your profile" /> : initials(user.name)}
                  </div>
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <input
                      ref={photoRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      hidden
                      onChange={(e) => uploadPhoto(e.target.files[0])}
                    />
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={locked || busy === 'photo'}
                      onClick={() => photoRef.current.click()}
                    >
                      {busy === 'photo' ? <span className="spinner-sm" aria-hidden="true" /> : <CameraIcon size={17} />}
                      {busy === 'photo' ? 'Uploading…' : provider.photo?.url ? 'Replace photo' : 'Upload photo'}
                    </button>
                    <p className="field-hint" style={{ marginTop: '.4rem', marginBottom: 0 }}>
                      Clear, front-facing photo. JPG, PNG or WebP up to {MAX_MB} MB.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid2">
                <Field label="Years of experience" error={errors.experienceYears}>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    max="60"
                    value={form.experienceYears}
                    onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                  />
                </Field>
              </div>

              <Field label="Short bio" error={errors.bio} hint={`${form.bio.length}/600 characters`}>
                <textarea
                  className="input"
                  rows="4"
                  maxLength={600}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="Describe your experience, tools you carry, and the jobs you specialize in"
                />
              </Field>
            </fieldset>
          )}

          {step === 1 && (
            <fieldset disabled={locked} style={{ border: 0, padding: 0, margin: 0 }}>
              <div className="field">
                <span className="field-label">Service categories (select up to 5)</span>
                <div className="chips">
                  {meta.categories.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`chip ${form.categories.includes(c) ? 'on' : ''}`}
                      aria-pressed={form.categories.includes(c)}
                      onClick={() => toggleCat(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                {errors.categories && <span className="field-error">{errors.categories}</span>}
              </div>

              <div className="field" style={{ marginTop: '1.25rem' }}>
                <span className="field-label">Skills</span>
                <div className="row">
                  <input
                    className="input"
                    value={skillInput}
                    placeholder="e.g. Pipe fitting, AC servicing"
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSkill();
                      }
                    }}
                  />
                  <button type="button" className="btn btn-ghost" onClick={addSkill}>Add</button>
                </div>
                <div className="chips">
                  {form.skills.map((s) => (
                    <span key={s} className="chip on tag">
                      {s}
                      {!locked && (
                        <button
                          type="button"
                          aria-label={`Remove ${s}`}
                          onClick={() => setForm({ ...form, skills: form.skills.filter((x) => x !== s) })}
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>
                {errors.skills && <span className="field-error">{errors.skills}</span>}
              </div>
            </fieldset>
          )}

          {step === 2 && (
            <fieldset disabled={locked} style={{ border: 0, padding: 0, margin: 0 }}>
              <Field label="Street address">
                <input
                  className="input"
                  value={form.location.address}
                  onChange={(e) => setLoc('address', e.target.value)}
                  placeholder="House/shop no., street, landmark"
                />
              </Field>
              <div className="grid2">
                <Field label="City">
                  <input className="input" value={form.location.city} onChange={(e) => setLoc('city', e.target.value)} />
                </Field>
                <Field label="State">
                  <input className="input" value={form.location.state} onChange={(e) => setLoc('state', e.target.value)} />
                </Field>
                <Field label="Pincode" error={errors['location.pincode']} hint="6-digit postal code">
                  <input
                    className="input"
                    inputMode="numeric"
                    maxLength={6}
                    value={form.location.pincode}
                    onChange={(e) => setLoc('pincode', e.target.value)}
                  />
                </Field>
                <Field label="Service radius (km)" error={errors['location.serviceRadiusKm']} hint="1 to 100 km">
                  <input
                    className="input"
                    type="number"
                    min="1"
                    max="100"
                    value={form.location.serviceRadiusKm}
                    onChange={(e) => setLoc('serviceRadiusKm', e.target.value)}
                  />
                </Field>
              </div>
            </fieldset>
          )}

          {step === 3 && (
            <div>
              <p className="muted small" style={{ marginBottom: '1rem' }}>
                Upload an ID proof (required) and any supporting certificates. PDF, JPG, PNG or WebP up to {MAX_MB} MB.
              </p>

              {!locked && (
                <div className="upload-card" style={{ marginBottom: '1rem' }}>
                  <div className="upload-drop-info" style={{ flex: 1, minWidth: 200 }}>
                    <div className="upload-icon-box"><UploadIcon size={20} /></div>
                    <div>
                      <div style={{ fontWeight: 500, fontSize: '.92rem' }}>Add a verification document</div>
                      <div className="field-hint">Select document type and choose a file</div>
                    </div>
                  </div>
                  <div className="row wrap">
                    <select className="input narrow" value={docType} onChange={(e) => setDocType(e.target.value)} aria-label="Document type">
                      {meta.documentTypes.map((t) => <option key={t} value={t}>{DOC_LABELS[t]}</option>)}
                    </select>
                    <input
                      ref={docRef}
                      type="file"
                      accept="application/pdf,image/jpeg,image/png,image/webp"
                      hidden
                      onChange={(e) => uploadDoc(e.target.files[0])}
                    />
                    <button type="button" className="btn btn-ghost" disabled={busy === 'doc'} onClick={() => docRef.current.click()}>
                      {busy === 'doc' ? 'Uploading…' : 'Choose file'}
                    </button>
                  </div>
                </div>
              )}

              {docProgress !== null && (
                <div className="doc-item" style={{ marginBottom: '.75rem' }}>
                  <div className="doc-item-row">
                    <div className="doc-meta">
                      <div className="doc-type-icon"><UploadIcon size={18} /></div>
                      <div>
                        <div className="doc-name">{uploadingName}</div>
                        <div className="field-hint">Uploading… {docProgress}%</div>
                      </div>
                    </div>
                  </div>
                  <div className="upload-progress-bar">
                    <div className="upload-progress-fill" style={{ width: `${docProgress}%` }} />
                  </div>
                </div>
              )}

              {provider.documents.length === 0 ? (
                <p className="muted small">No documents uploaded yet.</p>
              ) : (
                <ul className="doclist">
                  {provider.documents.map((d) => {
                    const isPdf = d.mimeType === 'application/pdf';
                    return (
                      <li key={d._id} className="doc-item">
                        <div className="doc-item-row">
                          <div className="doc-meta">
                            <div className="doc-type-icon">
                              {isPdf ? <FilePdfIcon size={18} /> : <FileImageIcon size={18} />}
                            </div>
                            <div>
                              <div className="row" style={{ gap: '.45rem' }}>
                                <span className="doc-name">{d.originalName}</span>
                                <span className="doc-success-check" title="Uploaded"><CheckIcon size={12} /></span>
                              </div>
                              <div className="field-hint">{DOC_LABELS[d.type]}</div>
                            </div>
                          </div>
                          <div className="row">
                            <a className="btn btn-ghost btn-sm" href={fileUrl(d.url)} target="_blank" rel="noreferrer">View</a>
                            {!locked && (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => removeDoc(d._id)}
                                disabled={busy === 'doc'}
                                aria-label={`Remove ${d.originalName}`}
                              >
                                <TrashIcon size={15} />
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              {missing.length > 0 && !locked && (
                <p className="field-hint" style={{ marginTop: '1rem' }}>
                  Still needed before submitting: {[...new Set(missing)].join(', ')}.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Desktop inline / Mobile fixed bottom action bar */}
        <div className="step-actions">
          {step > 0 ? (
            <button type="button" className="btn btn-ghost" onClick={() => setStep((s) => s - 1)}>Back</button>
          ) : (
            <Link className="btn btn-ghost" to="/provider">Overview</Link>
          )}

          {step < STEPS.length - 1 ? (
            <button type="button" className="btn btn-primary" disabled={busy === 'save'} onClick={saveAndContinue}>
              {busy === 'save' && <span className="spinner-sm" aria-hidden="true" />}
              {locked ? 'Continue' : busy === 'save' ? 'Saving…' : 'Save & continue'}
            </button>
          ) : provider.status === 'draft' || provider.status === 'rejected' ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy === 'submit' || !canSubmit}
              onClick={submitApplication}
            >
              {busy === 'submit' && <span className="spinner-sm" aria-hidden="true" />}
              {busy === 'submit' ? 'Submitting…' : 'Submit for review'}
            </button>
          ) : (
            <Link className="btn btn-primary" to="/provider">Back to application</Link>
          )}
        </div>
      </div>
    </div>
  );
}
