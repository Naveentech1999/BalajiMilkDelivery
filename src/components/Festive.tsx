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
      <svg viewBox="0 0 220 90" width="150" height="62">
        <g fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.5"><path d="M4 40h26M0 52h18" /></g>
        <g transform="translate(36 0)">
          <path d="M66 24c8 0 18 2 22 10h34l-6 22H70c-8 0-12-6-12-14 0-10 4-18 8-18z" fill="#c8362c" />
          <path d="M58 62c8 6 60 6 70 0" stroke="#e8b923" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="86" cy="22" r="9" fill="#f7d9b8" /><path d="M77 20c2-12 18-12 20-2l-6 4z" fill="#d6372c" /><circle cx="95" cy="12" r="3" fill="#fff" />
          <path d="M78 26c2 8 12 8 16 0z" fill="#fff" />
          <rect x="76" y="30" width="22" height="18" rx="6" fill="#d6372c" />
          <g fill="#7a4a2b"><ellipse cx="148" cy="46" rx="12" ry="7" /><circle cx="158" cy="38" r="5" /><path d="M158 33l-4-9m6 9l3-9" stroke="#7a4a2b" strokeWidth="2" fill="none" /></g>
          <circle cx="162" cy="39" r="2" fill="#e8561f" />
          <path d="M122 46h22" stroke="#e8b923" strokeWidth="1.5" />
        </g>
      </svg>
    </div>
  </div>;
}

/** A row of small colour lights for the top of a screen. */
export function Lights() {
  if (!isFestive()) return null;
  return <div className="lights" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 5) * 0.35}s` }} />)}</div>;
}
