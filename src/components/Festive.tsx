import { useMemo } from 'react';

/** Christmas touches. Shown only from 20 Dec to 3 Jan, then it switches itself off. */
export function isFestive(now = new Date()) {
  const m = now.getMonth(), d = now.getDate();
  return (m === 11 && d >= 20) || (m === 0 && d <= 3);
}

export default function Festive() {
  const flakes = useMemo(() => Array.from({ length: 26 }, (_, i) => ({
    left: (i * 37 + 11) % 100, size: 3 + (i * 7) % 6, dur: 9 + (i * 5) % 9, delay: -((i * 13) % 17), drift: ((i * 11) % 40) - 20,
  })), []);
  if (!isFestive()) return null;
  return <div className="festive" aria-hidden="true">
    {flakes.map((f, i) => <i key={i} className="flake" style={{ left: `${f.left}%`, width: f.size, height: f.size, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, ['--drift' as string]: `${f.drift}px` }} />)}
    <div className="santa">
      <svg viewBox="0 0 270 100" width="230" height="85">
        <g strokeLinejoin="round" strokeLinecap="round">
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
          <path d="M92 38q22-6 52 4M92 40q30 4 86 6" stroke="#f2b632" strokeWidth="2" fill="none" />
        </g>
        {[142, 200].map((x, i) => <g key={x} strokeLinejoin="round" strokeLinecap="round">
          <path d={`M${x + 8} 56l-8 16M${x + 16} 58l-4 18M${x + 32} 58l6 16M${x + 40} 56l12 12`} stroke="#4a2c12" strokeWidth="4" fill="none" />
          <ellipse cx={x + 26} cy="50" rx="24" ry="11" fill="#9a6532" stroke="#4a2c12" strokeWidth="2.5" />
          <path d={`M${x + 44} 46l10-12`} stroke="#9a6532" strokeWidth="9" fill="none" />
          <circle cx={x + 58} cy="30" r="8" fill="#9a6532" stroke="#4a2c12" strokeWidth="2.5" />
          <path d={`M${x + 55} 24l-4-14m3 8l-8-2m17 4l4-14m-7 9l8-3`} stroke="#e6c27a" strokeWidth="2.5" fill="none" />
          <circle cx={x + 62} cy="30" r="1.6" fill="#222" />
          {i === 1 && <circle cx={x + 67} cy="32" r="3.8" fill="#ff2b2b" stroke="#a00" strokeWidth="1"><animate attributeName="opacity" values="1;.45;1" dur="1.2s" repeatCount="indefinite" /></circle>}
        </g>)}
      </svg>
    </div>
  </div>;
}

/** A row of small colour lights for the top of a screen. */
export function Lights() {
  if (!isFestive()) return null;
  return <div className="lights" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 5) * 0.35}s` }} />)}</div>;
}
