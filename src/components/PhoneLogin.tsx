import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { ArrowLeft, Check, Phone } from 'lucide-react';
import { store } from '../lib/store';

function explain(err: unknown) {
  const code = (err as { code?: string }).code || '';
  if (code.includes('unauthorized-domain')) return 'This web address is not authorised in Firebase yet.';
  if (code.includes('billing')) return 'Firebase needs the Blaze (pay-as-you-go) plan to send real SMS. Use a test number, or upgrade the plan.';
  if (code.includes('operation-not-allowed')) return 'Firebase blocked the SMS. Turn on Phone sign-in and allow India in Authentication → Settings → SMS region policy.';
  if (code.includes('captcha') || code.includes('app-not-authorized') || code.includes('invalid-app-credential')) return 'reCAPTCHA check failed. Reload the page and try again.';
  if (code.includes('invalid-phone')) return 'That mobile number is not valid.';
  if (code.includes('too-many') || code.includes('quota')) return 'Too many tries. Wait a few minutes and try again.';
  if (code.includes('invalid-verification-code')) return 'Wrong code. Check the SMS and try again.';
  if (code.includes('code-expired') || code.includes('session-expired')) return 'The code expired. Tap Resend OTP.';
  if (code.includes('network')) return 'No internet connection. Try again.';
  return 'Could not complete the login' + (code ? ' (' + code.replace('auth/', '') + ')' : '') + '. Try again.';
}

export default function PhoneLogin({ remember }: { remember: boolean }) {
  const [phone, setPhone] = useState(''), [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const [step, setStep] = useState<'phone' | 'code' | 'done'>('phone');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [shake, setShake] = useState(0), [wait, setWait] = useState(0);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const validPhone = /^[6-9]\d{9}$/.test(phone);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function send() {
    if (!validPhone) return setError('Enter a 10-digit mobile number.');
    setError(''); setBusy(true);
    try {
      await store.sendOtp('+91' + phone, remember, 'otp-holder');
      setDigits(Array(6).fill('')); setStep('code'); setWait(30);
      setTimeout(() => boxes.current[0]?.focus(), 350);
    } catch (e) { setError(explain(e)); } finally { setBusy(false); }
  }
  async function verify(list: string[]) {
    setError(''); setBusy(true);
    try { await store.verifyOtp(list.join('')); setStep('done'); }
    catch (e) { setError(explain(e)); setShake(n => n + 1); setDigits(Array(6).fill('')); boxes.current[0]?.focus(); }
    finally { setBusy(false); }
  }
  function put(i: number, v: string) {
    const d = v.replace(/\D/g, '').slice(-1);
    const next = digits.slice(); next[i] = d; setDigits(next);
    if (d && i < 5) boxes.current[i + 1]?.focus();
    if (d && next.every(Boolean)) void verify(next);
  }
  function key(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
  }
  function paste(e: ClipboardEvent<HTMLInputElement>) {
    const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (t.length < 2) return;
    e.preventDefault();
    const next = Array(6).fill('').map((_, i) => t[i] || ''); setDigits(next);
    boxes.current[Math.min(t.length, 5)]?.focus();
    if (next.every(Boolean)) void verify(next);
  }

  return <div className="phone">
    <div id="otp-holder" />
    {step === 'phone' && <div className="phone-step" key="p">
      <p className="phone-title">Login with mobile number</p>
      <p className="hint">We will send a 6-digit OTP by SMS.</p>
      <div className={'input-icon' + (phone && !validPhone ? ' invalid' : validPhone ? ' valid' : '')}><Phone size={19} /><span className="cc">+91</span>
        <input type="tel" inputMode="numeric" autoComplete="tel-national" aria-label="Mobile number" placeholder="Mobile number" maxLength={10} value={phone}
          onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} onKeyDown={e => { if (e.key === 'Enter') void send(); }} /></div>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="btn wide gradient" disabled={busy} onClick={() => void send()}>{busy ? <span className="spinner" aria-label="Sending" /> : 'Send OTP'}</button>
    </div>}
    {step === 'code' && <div className="phone-step" key="c">
      <button type="button" className="btn text small link back" onClick={() => { setStep('phone'); setError(''); }}><ArrowLeft size={15} /> Change number</button>
      <p className="phone-title">Enter the OTP</p>
      <p className="hint">Sent to +91 {phone}{store.demo ? ' (demo code: 123456)' : ''}</p>
      <div className="otp" key={shake} data-shake={shake > 0}>
        {digits.map((d, i) => <input key={i} ref={el => { boxes.current[i] = el; }} className={d ? 'filled' : ''} type="password" inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} aria-label={`Digit ${i + 1}`}
          maxLength={1} value={d} disabled={busy} style={{ animationDelay: `${i * 50}ms` }} onChange={e => put(i, e.target.value)} onKeyDown={e => key(i, e)} onPaste={paste} />)}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {busy && <p className="hint center"><span className="spinner dark" aria-label="Checking" /></p>}
      <div className="row between">
        <span className="hint">{wait > 0 ? `Resend OTP in ${wait}s` : ''}</span>
        <button type="button" className="btn text small link" disabled={wait > 0 || busy} onClick={() => void send()}>Resend OTP</button>
      </div>
    </div>}
    {step !== 'done' && <p className="recaptcha-note">Protected by reCAPTCHA · <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Privacy</a> · <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer">Terms</a></p>}
    {step === 'done' && <div className="phone-done" role="status"><span className="tick"><Check size={34} strokeWidth={3} /></span><p>Verified. Opening the app…</p></div>}
  </div>;
}
