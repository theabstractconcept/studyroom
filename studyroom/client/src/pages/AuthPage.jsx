import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// One component serves both /login and /register
export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'member' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [welcome, setWelcome] = useState(false);

  // After signup the popup stays up for a few seconds, then we move on
  useEffect(() => {
    if (!welcome) return;
    const t = setTimeout(() => navigate('/'), 5000);
    return () => clearTimeout(t);
  }, [welcome, navigate]);

  if (user && !welcome) return <Navigate to="/" replace />;

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    if (isRegister) setWelcome(true); // set first so the "already logged in" redirect does not skip the popup
    try {
      if (isRegister) await register(form);
      else {
        await login(form.email, form.password);
        navigate('/');
      }
    } catch (err) {
      setWelcome(false);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth">
      <div className="auth-intro">
        <h1>Study next to people, even when you are apart.</h1>
        <p>Join a room, see who is online, and run one shared focus timer.</p>
        <Link to="/demo" className="demo-link">Take a look inside a demo room</Link>
      </div>

      <form className="panel" onSubmit={submit}>
        <h2>{isRegister ? 'Create your account' : 'Log in'}</h2>
        {isRegister && (
          <label>Name<input name="name" value={form.name} onChange={set} required /></label>
        )}
        <label>Email<input name="email" type="email" value={form.email} onChange={set} required /></label>
        <label>Password<input name="password" type="password" value={form.password} onChange={set} minLength={6} required /></label>
        {isRegister && (
          <label>I want to
            <select name="role" value={form.role} onChange={set}>
              <option value="member">Join rooms (member)</option>
              <option value="host">Create and run rooms (host)</option>
            </select>
          </label>
        )}
        {error && <p className="error">{error}</p>}
        <button disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}</button>
        <p className="muted">
          {isRegister ? <>Already registered? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Create an account</Link></>}
        </p>
      </form>

      {welcome && (
        <div className="modal-back">
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
            <svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="#e0a21c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M32 6 L39 24 L58 25 L43 37 L48 56 L32 45 L16 56 L21 37 L6 25 L25 24 Z" />
            </svg>
            <h2 id="welcome-title">You are all set</h2>
            <p>You are ready to have an amazing experience with StudyRoom.</p>
            <button onClick={() => navigate('/')}>Go to my rooms</button>
            <Link to="/demo" className="demo-link">Or peek inside the demo room</Link>
          </div>
        </div>
      )}
    </main>
  );
}
