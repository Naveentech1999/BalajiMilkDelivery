import { useEffect, useMemo, useState } from 'react';

/** Festive effects (snow, Santa, lights) can be switched on or off with a header button. */
export const effectsOn = () => { try { return localStorage.getItem('effects') !== 'off'; } catch { return true; } };
export function setEffects(on: boolean) {
  try { if (on) localStorage.removeItem('effects'); else localStorage.setItem('effects', 'off'); } catch { /* ignore */ }
  window.dispatchEvent(new Event('effectschange'));
}
export function useEffectsOn() {
  const [on, setOn] = useState(effectsOn);
  useEffect(() => { const f = () => setOn(effectsOn()); window.addEventListener('effectschange', f); return () => window.removeEventListener('effectschange', f); }, []);
  return on;
}

/** Christmas 20-29 Dec, New Year 30 Dec - 7 Jan, otherwise nothing. */
export function season(now = new Date()): 'xmas' | 'newyear' | null {
  const m = now.getMonth(), d = now.getDate();
  if (m === 11 && d >= 20 && d <= 29) return 'xmas';
  if ((m === 11 && d >= 30) || (m === 0 && d <= 7)) return 'newyear';
  return null;
}
export const isFestive = (now = new Date()) => season(now) !== null;
export function greeting(now = new Date()) {
  return season(now) ? words(now).title : '';
}

/** The old full-screen overlay was replaced by FestiveBanner on Home. */
export default function Festive() { return null; }

/** A row of small colour lights for the top of a screen. */
export function Lights() {
  const on = useEffectsOn();
  if (!isFestive() || !on) return null;
  return <div className="lights" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 5) * 0.35}s` }} />)}</div>;
}

const COLORS = ['#ffd23f', '#ff4d6d', '#4dd4ff', '#8cf05a', '#c77dff', '#ff9f1c'];

function Tree({ x, s = 1 }: { x: number; s?: number }) {
  return <svg className="htree" style={{ left: `${x}%`, width: 40 * s, height: 56 * s }} viewBox="0 0 40 56" aria-hidden="true">
    <path d="M20 2l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#ffd23f" transform="translate(0 -1) scale(.8) translate(5 0)" />
    <path d="M20 10l13 16H7zM20 22l16 17H4zM20 34l18 17H2z" fill="#1f8a5b" stroke="#146a43" strokeWidth="1" strokeLinejoin="round" />
    <path d="M12 28q8 4 16 0M9 40q11 5 22 0" stroke="#fff" strokeWidth="1.6" fill="none" opacity=".85" />
    <circle cx="14" cy="31" r="2" fill="#ff4d6d" /><circle cx="27" cy="43" r="2" fill="#4dd4ff" /><circle cx="12" cy="45" r="2" fill="#ffd23f" /><circle cx="24" cy="30" r="1.8" fill="#ffd23f" />
    <rect x="17" y="50" width="6" height="6" fill="#8a5a2b" />
  </svg>;
}

function Snowman() {
  return <svg className="hsnow" viewBox="0 0 110 130" aria-hidden="true">
    <g strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="55" cy="126" rx="34" ry="5" fill="#9fc6e4" opacity=".6" />
      <circle cx="55" cy="96" r="28" fill="#fff" stroke="#a9cbe6" strokeWidth="2" />
      <circle cx="55" cy="62" r="21" fill="#fff" stroke="#a9cbe6" strokeWidth="2" />
      <circle cx="55" cy="33" r="16" fill="#fff" stroke="#a9cbe6" strokeWidth="2" />
      <path d="M78 66q14 0 24-12" stroke="#7a4b24" strokeWidth="3.5" fill="none" />
      <g className="wave"><path d="M33 64q-14 0-24-18M14 52l-8-2M16 48l-4-9" stroke="#7a4b24" strokeWidth="3.5" fill="none" /></g>
      <path d="M38 49q17 11 34 0l2 9q-19 12-38 0z" fill="#d62d20" stroke="#8c1b13" strokeWidth="1.5" />
      <path d="M68 55l5 18-8-1z" fill="#d62d20" stroke="#8c1b13" strokeWidth="1.5" />
      <path d="M40 24q15-18 30 0z" fill="#2f8fe0" stroke="#17497a" strokeWidth="2" />
      <rect x="38" y="22" width="34" height="6" rx="3" fill="#fff" stroke="#a9cbe6" strokeWidth="1.5" />
      <circle cx="55" cy="10" r="4.5" fill="#fff" stroke="#a9cbe6" strokeWidth="1.5" />
      <circle cx="49" cy="33" r="2" fill="#222" /><circle cx="61" cy="33" r="2" fill="#222" />
      <path d="M55 37l12 3-12 3z" fill="#ff8a1f" stroke="#c4610a" strokeWidth="1" />
      <circle cx="55" cy="75" r="2.4" fill="#222" /><circle cx="55" cy="86" r="2.4" fill="#222" /><circle cx="55" cy="97" r="2.4" fill="#222" />
    </g>
  </svg>;
}

function Kid() {
  return <svg className="hkid" viewBox="0 0 100 130" aria-hidden="true">
    <g strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="45" cy="126" rx="26" ry="4" fill="#9fc6e4" opacity=".6" />
      <g className="kidbody">
        <rect x="29" y="86" width="12" height="30" rx="5" fill="#2f6fd0" /><rect x="47" y="86" width="12" height="30" rx="5" fill="#2f6fd0" />
        <path d="M24 118h20v6H22zM46 118h20v6H46z" fill="#6b3a1c" />
        <rect x="23" y="50" width="42" height="44" rx="15" fill="#ffc933" stroke="#c98d00" strokeWidth="2" />
        <path d="M44 52v42" stroke="#c98d00" strokeWidth="2" />
        <path d="M25 66l-8 24" stroke="#ffc933" strokeWidth="11" fill="none" /><circle cx="16" cy="92" r="6" fill="#d62d20" />
        <g className="throw"><path d="M63 62q14-6 20-20" stroke="#ffc933" strokeWidth="11" fill="none" /><circle cx="84" cy="38" r="6" fill="#d62d20" /></g>
        <circle cx="44" cy="34" r="17" fill="#f6cfae" stroke="#c9976b" strokeWidth="1.5" />
        <circle cx="37" cy="38" r="3" fill="#ff9aa2" opacity=".8" /><circle cx="52" cy="38" r="3" fill="#ff9aa2" opacity=".8" />
        <circle cx="38" cy="33" r="1.8" fill="#222" /><circle cx="50" cy="33" r="1.8" fill="#222" />
        <path d="M39 41q5 5 10 0" stroke="#a8453a" strokeWidth="2" fill="none" />
        <path d="M26 30q2-20 20-19t20 19q-12-8-40 0z" fill="#2f6fd0" stroke="#17497a" strokeWidth="2" />
        <rect x="26" y="26" width="40" height="7" rx="3.5" fill="#fff" stroke="#a9cbe6" strokeWidth="1.2" />
        <circle cx="46" cy="9" r="5" fill="#d62d20" />
      </g>
    </g>
  </svg>;
}

/** Winter card under the header on Home: Merry Christmas, trees, a snowman and a child playing in the snow. */
export function FestiveHero() {
  const on = useEffectsOn();
  const now = new Date(), sea = season(now);
  const flakes = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ left: (i * 37 + 5) % 100, size: 2 + (i * 7) % 4, dur: 5 + (i * 3) % 6, delay: -((i * 7) % 9), drift: ((i * 11) % 30) - 15 })), []);
  if (!sea || !on) return null;
  const ny = now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1;
  const lines = sea === 'xmas' ? ['Wishing you a', 'Merry', 'Christmas'] : ['Wishing you a', 'Happy', `New Year ${ny}`];
  return <section className={`hhero ${sea}`} aria-label={`${lines[1]} ${lines[2]}`}>
    <div className="hsky" aria-hidden="true">{flakes.map((f, i) => <i key={i} className="bflake" style={{ left: `${f.left}%`, width: f.size, height: f.size, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, ['--drift' as string]: `${f.drift}px` }} />)}</div>
    <svg className="hhills" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30q60-26 130-8t140 4 130-14v48H0z" fill="#fff" /><path d="M0 42q80-18 160-4t240-8v30H0z" fill="#e7f2fb" /></svg>
    {sea === 'xmas' && <><Tree x={27} s={0.9} /><Tree x={64} s={1} /><Tree x={7} s={0.7} /><Tree x={88} s={0.7} /></>}
    <Snowman />
    <Kid />
    <i className="hball" aria-hidden="true"><b /></i>
    <div className="htext"><small>{lines[0]}</small><strong>{lines[1]}</strong><strong>{lines[2]}</strong></div>
  </section>;
}
