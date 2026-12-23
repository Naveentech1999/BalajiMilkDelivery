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

export default function Festive() {
  const on = useEffectsOn();
  const flakes = useMemo(() => Array.from({ length: 26 }, (_, i) => ({
    left: (i * 37 + 11) % 100, size: 3 + (i * 7) % 6, dur: 9 + (i * 5) % 9, delay: -((i * 13) % 17), drift: ((i * 11) % 40) - 20,
  })), []);
  const sea = season();
  if (!sea || !on) return null;
  if (sea === 'newyear') return <NewYear />;
  return <div className="festive" aria-hidden="true">
    {flakes.map((f, i) => <i key={i} className="flake" style={{ left: `${f.left}%`, width: f.size, height: f.size, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, ['--drift' as string]: `${f.drift}px` }} />)}
    <div className="santa"><div className="santa-in">
      <svg viewBox="0 0 290 100" width="260" height="90">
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
    </div></div>
  </div>;
}

/** A row of small colour lights for the top of a screen. */
export function Lights() {
  const on = useEffectsOn();
  if (!isFestive() || !on) return null;
  return <div className="lights" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 5) * 0.35}s` }} />)}</div>;
}

const COLORS = ['#ffd23f', '#ff4d6d', '#4dd4ff', '#8cf05a', '#c77dff', '#ff9f1c'];
function NewYear() {
  const confetti = useMemo(() => Array.from({ length: 34 }, (_, i) => ({
    left: (i * 29 + 7) % 100, w: 6 + (i * 3) % 6, dur: 7 + (i * 5) % 8, delay: -((i * 11) % 15), drift: ((i * 17) % 90) - 45, c: COLORS[i % COLORS.length],
  })), []);
  const bursts = [{ x: 22, y: 20, d: 0 }, { x: 74, y: 14, d: 1.4 }, { x: 48, y: 32, d: 2.8 }];
  return <div className="festive" aria-hidden="true">
    {confetti.map((f, i) => <i key={i} className="confetti" style={{ left: `${f.left}%`, width: f.w, height: f.w * 1.6, background: f.c, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, ['--drift' as string]: `${f.drift}px` }} />)}
    {bursts.map((b, i) => <div key={i} className="burst" style={{ left: `${b.x}%`, top: `${b.y}%`, animationDelay: `${b.d}s` }}>
      {Array.from({ length: 14 }, (_, k) => <b key={k} style={{ ['--a' as string]: `${k * (360 / 14)}deg`, background: COLORS[(k + i) % COLORS.length], boxShadow: `0 0 6px ${COLORS[(k + i) % COLORS.length]}` }} />)}
    </div>)}
  </div>;
}
