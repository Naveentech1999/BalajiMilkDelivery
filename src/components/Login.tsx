import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { store } from '../lib/store';
import rider from '../assets/rider-wave.mp4';
import Wordmark from './Wordmark';
import PhoneLogin from './PhoneLogin';

const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

function explain(err: unknown) {
  const code = (err as { code?: string }).code || '';
  if (code.includes('popup-closed') || code.includes('cancelled')) return '';
  if (code.includes('operation-not-allowed')) return 'Google sign-in is not switched on for this app yet.';
  if (code.includes('unauthorized-domain')) return 'This web address is not authorised in Firebase yet. Add it in Firebase → Authentication → Settings → Authorized domains.';
  if (code.includes('network')) return 'No internet connection. Try again.';
  if (code.includes('too-many')) return 'Too many attempts. Wait a few minutes.';
  return 'Email or password is incorrect.';
}

export default function Login() {
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [show, setShow] = useState(false), [remember, setRemember] = useState(true);
  const [mode, setMode] = useState<'phone' | 'email'>('phone');
  const [error, setError] = useState(''), [info, setInfo] = useState(''), [busy, setBusy] = useState(false);
  const badEmail = email !== '' && !validEmail(email), shortPassword = password !== '' && password.length < 6;

  async function attempt(task: () => Promise<void>) {
    setError(''); setInfo(''); setBusy(true);
    try { await task(); } catch (e) { setError(explain(e)); } finally { setBusy(false); }
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!validEmail(email) || password.length < 6) return setError('Enter your email and password.');
    void attempt(() => store.login(email, password, remember));
  }
  function forgot() {
    if (!validEmail(email)) return setError('Type your email first, then tap Forgot password.');
    void attempt(async () => { await store.resetPassword(email); setInfo(store.demo ? 'Demo: no email is sent.' : 'If that account exists, a reset link is on its way.'); });
  }

  return <main className="login">
    <div className="login-art">
      <div className="login-brand"><Wordmark /><p>Fresh milk,<br />right at your door.</p></div>
      <video src={rider} autoPlay muted loop playsInline aria-label="Milk delivery rider waving" />
    </div>
    <form className="login-form" onSubmit={submit} noValidate>
      <h1>Welcome Back</h1>
      <div className="mode-tabs" role="tablist" data-mode={mode}>
        <button type="button" role="tab" aria-selected={mode === 'phone'} onClick={() => { setMode('phone'); setError(''); }}>Mobile OTP</button>
        <button type="button" role="tab" aria-selected={mode === 'email'} onClick={() => { setMode('email'); setError(''); }}>Email</button>
        <i aria-hidden="true" />
      </div>
      {mode === 'phone' && <PhoneLogin remember={remember} />}
      {mode === 'email' && <>
      <div className={'input-icon' + (badEmail ? ' invalid' : email ? ' valid' : '')}><Mail size={19} /><input type="email" autoComplete="username" aria-label="Email address" placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} /></div>
      {badEmail && <p className="error">That email doesn't look right</p>}
      <div className={'input-icon' + (shortPassword ? ' invalid' : password ? ' valid' : '')}><Lock size={19} /><input type={show ? 'text' : 'password'} autoComplete="current-password" aria-label="Password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
        <button type="button" className="icon" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? <Eye size={19} /> : <EyeOff size={19} />}</button></div>
      {shortPassword && <p className="error">Use at least 6 characters</p>}
      <div className="row between"><label className="check"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /> Keep me signed in</label>
        <button type="button" className="btn text small link" onClick={forgot}>Forgot Password?</button></div>
      {error && <p className="error" role="alert">{error}</p>}
      {info && <p className="hint" role="status">{info}</p>}
      <button className="btn wide gradient" disabled={busy}>{busy ? <span className="spinner" aria-label="Signing in" /> : 'Log In'}</button>
      <div className="divider">Or continue with</div>
      <button type="button" className="btn wide social" disabled={busy} onClick={() => void attempt(() => store.loginGoogle(remember))}><b aria-hidden="true">G</b> Google</button>
      </>}
      {mode === 'phone' && <label className="check"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /> Keep me signed in</label>}
      {store.demo && <p className="hint center">{mode === 'phone' ? 'Demo: any 10-digit number, OTP 123456.' : 'Demo: any email and a 6-character password work.'}</p>}
    </form>
  </main>;
}
