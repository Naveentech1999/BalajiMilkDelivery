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
  const s = season(now);
  if (s === 'xmas') return 'Merry Christmas';
  if (s === 'newyear') return `Happy New Year ${now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1}`;
  return '';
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
const days = (a: Date, b: Date) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);

function words(now: Date) {
  const sea = season(now), m = now.getMonth(), d = now.getDate(), y = now.getFullYear();
  if (sea === 'xmas') {
    if (d === 24) return { title: 'Christmas Eve', sub: 'Wishing you a joyful Christmas Eve', chip: 'Christmas tomorrow' };
    if (d === 25) return { title: 'Merry Christmas', sub: 'Joy, peace and fresh milk every morning', chip: 'Today is Christmas' };
    if (d < 25) return { title: 'Merry Christmas', sub: 'Season\u2019s greetings from Balaji Milk Delivery', chip: `Christmas in ${25 - d} days` };
    return { title: 'Merry Christmas', sub: 'Season\u2019s greetings from Balaji Milk Delivery', chip: 'Christmas week' };
  }
  const ny = m === 0 ? y : y + 1;
  if (m === 11 && d === 31) return { title: 'New Year\u2019s Eve', sub: `Get ready for ${ny}`, chip: 'New Year tomorrow' };
  if (m === 11 && d === 30) return { title: 'New Year\u2019s Eve', sub: `Get ready for ${ny}`, chip: 'New Year in 2 days' };
  return { title: `Happy New Year ${ny}`, sub: 'Wishing you a fresh, healthy year ahead', chip: days(new Date(ny, 0, 1), now) === 0 ? 'Today is New Year' : 'New Year week' };
}

function SantaRun() {
  return <div className="bsanta"><div className="bsanta-in">
      <svg viewBox="0 0 290 100" width="175" height="61">
        <g strokeLinejoin="round" strokeLinecap="round">
          <g className="sleigh">
            <path d="M10 46h22M2 58h20M14 70h14" stroke="#fff" strokeWidth="3" strokeOpacity=".8" fill="none" />
            <path d="M26 82h76q12 0 12-12" stroke="#f2b632" strokeWidth="5" fill="none" />
            <path d="M44 66v16M84 66v16" stroke="#f2b632" strokeWidth="4" />
            <path d="M30 52h74q6 0 5 7-3 17-20 17H48q-16 0-18-24z" fill="#d62d20" stroke="#5a130d" strokeWidth="2.5" />
            <path d="M104 52q12-3 14-16" stroke="#f2b632" strokeWidth="4" fill="none" />
            <path d="M34 50q-6-26 18-28 22 2 14 28z" fill="#8a5a2b" stroke="#4a2c12" strokeWidth="2.5" />
            <path d="M44 36l8 6 8-6" stroke="#f2b632" strokeWidth="3" fill="none" />
            <rect x="22" y="40" width="14" height="12" rx="2" fill="#2f8fe0" stroke="#17497a" strokeWidth="2" />
            <rect x="68" y="30" width="26" height="24" rx="8" fill="#d62d20" stroke="#5a130d" strokeWidth="2.5" />
            <rect x="68" y="42" width="26" height="5" fill="#2b2b2b" />
            <circle cx="82" cy="20" r="10" fill="#f6cfae" stroke="#7a4a2b" strokeWidth="2" />
            <path d="M72 24q10 16 20 0z" fill="#fff" stroke="#c9c9c9" strokeWidth="1.5" />
            <path d="M71 18q-1-16 14-14 10 2 8 12z" fill="#d62d20" stroke="#5a130d" strokeWidth="2.5" />
            <rect x="70" y="14" width="24" height="5" rx="2.5" fill="#fff" stroke="#c9c9c9" strokeWidth="1.2" />
            <circle cx="94" cy="5" r="4.5" fill="#fff" stroke="#c9c9c9" strokeWidth="1.2" />
            <circle cx="79" cy="21" r="1.4" fill="#222" /><circle cx="86" cy="21" r="1.4" fill="#222" />
          </g>
          <path d="M92 40q30-4 58-8M150 32q30 0 58-2" stroke="#f2b632" strokeWidth="2" fill="none" />
          {[130, 204].map((x, i) => <g key={x} transform={`translate(${x} 8)`}><g className="deer" style={{ animationDelay: `${i * 0.18}s` }}>
            {/* four running legs: thigh swings from the body, shin bends at the knee */}
            {[[12, 0], [18, 0.34], [36, 0.17], [42, 0.5]].map(([hx, ph], k) => <g key={k} className="leg" style={{ transformOrigin: `${hx}px 38px`, animationDelay: `${-ph}s` }}>
              <path d={`M${hx} 38l1 10`} stroke="#4a2c12" strokeWidth="4.5" fill="none" />
              <g className="shin" style={{ transformOrigin: `${hx + 1}px 48px`, animationDelay: `${-ph}s` }}>
                <path d={`M${hx + 1} 48l-1 10`} stroke="#4a2c12" strokeWidth="3.6" fill="none" />
                <path d={`M${hx - 2} 58.5h5`} stroke="#2a1608" strokeWidth="3.6" fill="none" />
              </g>
            </g>)}
            <ellipse cx="28" cy="34" rx="23" ry="11" fill="#9a6532" stroke="#4a2c12" strokeWidth="2.5" />
            <ellipse cx="30" cy="39" rx="14" ry="5" fill="#d9b98a" opacity=".7" />
            <path d="M5 30l-5-5" stroke="#fff" strokeWidth="5" />
            <path d="M46 30l10-14" stroke="#9a6532" strokeWidth="9" fill="none" />
            <circle cx="60" cy="14" r="8" fill="#9a6532" stroke="#4a2c12" strokeWidth="2.5" />
            <path d="M64 17q6 1 7-2" stroke="#4a2c12" strokeWidth="3" fill="none" />
            <path d="M57 7l-4-14m3 8l-8-2m17 4l4-14m-7 9l8-3" stroke="#e6c27a" strokeWidth="2.5" fill="none" />
            <circle cx="63" cy="12" r="1.6" fill="#222" />
            <circle cx="71" cy="14" r={i === 1 ? 4 : 2.6} fill={i === 1 ? '#ff2b2b' : '#4a2c12'}>{i === 1 && <animate attributeName="opacity" values="1;.45;1" dur="1.2s" repeatCount="indefinite" />}</circle>
          </g></g>)}
        </g>
      </svg>
  </div></div>;
}

/** Festival card for the top of Home: snow, Santa and reindeer roam inside it only. */
export function FestiveBanner() {
  const on = useEffectsOn();
  const now = new Date(), sea = season(now);
  const flakes = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ left: (i * 41 + 9) % 100, size: 2 + (i * 7) % 4, dur: 5 + (i * 3) % 6, delay: -((i * 7) % 9), drift: ((i * 11) % 30) - 15 })), []);
  const confetti = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ left: (i * 29 + 7) % 100, w: 5 + (i * 3) % 5, dur: 4 + (i * 5) % 5, delay: -((i * 11) % 9), drift: ((i * 17) % 50) - 25, c: COLORS[i % COLORS.length] })), []);
  if (!sea || !on) return null;
  const w = words(now);
  const date = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  return <section className={`fbanner ${sea}`} aria-label={w.title}>
    <div className="fx-layer" aria-hidden="true">
      {sea === 'xmas' ? flakes.map((f, i) => <i key={i} className="bflake" style={{ left: `${f.left}%`, width: f.size, height: f.size, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, ['--drift' as string]: `${f.drift}px` }} />)
        : <>{confetti.map((f, i) => <i key={i} className="bconf" style={{ left: `${f.left}%`, width: f.w, height: f.w * 1.6, background: f.c, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, ['--drift' as string]: `${f.drift}px` }} />)}
          {[{ x: 70, y: 28, d: 0 }, { x: 88, y: 55, d: 1.6 }, { x: 52, y: 20, d: 3 }].map((b, i) => <div key={i} className="burst" style={{ left: `${b.x}%`, top: `${b.y}%`, animationDelay: `${b.d}s` }}>
            {Array.from({ length: 12 }, (_, k) => <b key={k} style={{ ['--a' as string]: `${k * 30}deg`, background: COLORS[(k + i) % COLORS.length], boxShadow: `0 0 6px ${COLORS[(k + i) % COLORS.length]}` }} />)}</div>)}</>}
      {sea === 'xmas' && <SantaRun />}
    </div>
    <div className="ftext"><h2>{w.title}</h2><p>{w.sub}</p><div className="fchips"><span>{date}</span><span>{w.chip}</span></div></div>
    {sea === 'xmas' ? <svg className="ftree" viewBox="0 0 80 100" aria-hidden="true">
      <path d="M40 4l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffd23f" />
      <path d="M40 22l22 28H18zM40 40l28 30H12zM40 58l32 30H8z" fill="#1f8a5b" />
      <path d="M26 46q14 6 28 0M20 66q20 8 40 0M16 84q24 9 48 0" stroke="#f2b632" strokeWidth="2" fill="none" />
      <circle cx="31" cy="49" r="3" fill="#ff4d6d" /><circle cx="52" cy="68" r="3" fill="#7fc7ff" /><circle cx="26" cy="86" r="3" fill="#c77dff" /><circle cx="54" cy="86" r="3" fill="#ff4d6d" />
      <rect x="35" y="88" width="10" height="9" fill="#8a5a2b" /><ellipse cx="40" cy="98" rx="26" ry="3" fill="#ffffff33" />
    </svg> : <div className="fyear" aria-hidden="true">{now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1}</div>}
  </section>;
}
