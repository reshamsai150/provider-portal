import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { parseError } from '../api';
import { Field, Alert } from '../components/ui';
import { ProviderWelcomeIllustration } from '../components/Icons';

const rules = {
  name: (v) => (v.trim().length >= 2 ? '' : 'Enter your full name'),
  email: (v) => (/^\S+@\S+\.\S+$/.test(v) ? '' : 'Enter a valid email'),
  phone: (v) => (/^[6-9]\d{9}$/.test(v) ? '' : 'Enter a valid 10-digit mobile number'),
  password: (v) => (v.length < 8 ? 'Use at least 8 characters' : !/[A-Za-z]/.test(v) || !/\d/.test(v) ? 'Include a letter and a number' : ''),
};

function AuthForm({ title, subtitle, fields, submitLabel, onSubmit, footer, initialValues, topSlot }) {
  const [values, setValues] = useState(() => ({
    ...Object.fromEntries(fields.map((f) => [f.name, ''])),
    ...(initialValues || {}),
  }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const local = {};
    fields.forEach((f) => { const msg = (f.rule || rules[f.name])(values[f.name]); if (msg) local[f.name] = msg; });
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true); setFormError('');
    try {
      await onSubmit(values);
    } catch (err) {
      const { message, details } = parseError(err);
      setFormError(message); setErrors(details);
    } finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap">
      <section className="auth-intro">
        <h1>{title}</h1>
        <p>{subtitle}</p>
        <ProviderWelcomeIllustration />
      </section>
      <form className="card auth-card" onSubmit={submit} noValidate>
        {topSlot}
        <Alert>{formError}</Alert>
        {fields.map((f) => (
          <Field key={f.name} label={f.label} error={errors[f.name]}>
            <input
              className="input"
              type={f.type || 'text'}
              autoComplete={f.autoComplete}
              value={values[f.name]}
              onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
              aria-invalid={!!errors[f.name]}
            />
          </Field>
        ))}
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Please wait…' : submitLabel}</button>
        <p className="muted center">{footer}</p>
      </form>
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const isAdmin = params.get('admin') === '1';
  const [prefill, setPrefill] = useState(null);

  return (
    <AuthForm
      key={prefill ? 'demo-admin' : isAdmin ? 'admin' : 'provider'}
      initialValues={prefill}
      title={isAdmin ? 'Admin sign in' : 'Welcome back'}
      subtitle={
        isAdmin
          ? 'Sign in with your administrator account to review provider applications.'
          : 'Log in to check your application or continue where you left off.'
      }
      submitLabel={isAdmin ? 'Sign in to Admin Dashboard' : 'Log in'}
      topSlot={
        isAdmin && import.meta.env.DEV ? (
          <div className="alert alert-info" style={{ marginBottom: '.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.75rem', flexWrap: 'wrap' }}>
            <span className="small">
              <strong>Demo admin:</strong> <code>admin@example.com</code> / <code>Admin@12345</code>
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setPrefill({ email: 'admin@example.com', password: 'Admin@12345' })}
            >
              Fill credentials
            </button>
          </div>
        ) : null
      }
      fields={[
        { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
        { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password', rule: (v) => (v ? '' : 'Enter your password') },
      ]}
      onSubmit={async (v) => { const u = await login(v); navigate(u.role === 'admin' ? '/admin' : '/provider'); }}
      footer={
        isAdmin ? (
          <Link to="/login">← Back to provider sign in</Link>
        ) : (
          <>
            <span className="block">New here? <Link to="/register">Create a provider account</Link></span>
            <span className="block" style={{ marginTop: '.5rem' }}>
              <Link to="/login?admin=1">Admin sign in →</Link>
            </span>
          </>
        )
      }
    />
  );
}

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  return (
    <AuthForm
      title="Join as a service provider"
      subtitle="Create an account, tell us about your work, upload your documents and we'll verify you within a few days."
      submitLabel="Create account"
      fields={[
        { name: 'name', label: 'Full name', autoComplete: 'name' },
        { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
        { name: 'phone', label: 'Mobile number', type: 'tel', autoComplete: 'tel' },
        { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password' },
      ]}
      onSubmit={async (v) => { await register(v); navigate('/provider/profile'); }}
      footer={<>Already registered? <Link to="/login">Log in</Link></>}
    />
  );
}
