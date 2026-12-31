import { useEffect, useState } from 'react';
import type { Festival, Scene } from '../lib/festivals';

const pad = (n: number) => String(n).padStart(2, '0');

/** Hours, minutes and seconds until the festival starts. */
function Countdown({ to, onEnd }: { to: number; onEnd: () => void }) {
  const [left, setLeft] = useState(() => to - Date.now());
  useEffect(() => {
    const tick = () => { const ms = to - Date.now(); setLeft(ms); if (ms <= 0) onEnd(); };
    tick();
    const t = setInterval(() => { if (!document.hidden) tick(); }, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick); };
  }, [to, onEnd]);
  const s = Math.max(0, Math.ceil(left / 1000));
  return <span className="count" role="timer" aria-label={`${Math.floor(s / 3600)} hours ${Math.floor(s / 60) % 60} minutes left`}>
    {([[Math.floor(s / 3600), 'hours'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 'sec']] as const).map(([n, unit]) => <span key={unit}><b key={n}>{pad(n)}</b><small>{unit}</small></span>)}
  </span>;
}

const GOLD = '#ffd98a';
const Lamp = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}>
  <circle cy="-15" r="19" fill="#ffc65a" opacity=".22" /><path className="flame" d="M0-32q11 14 0 24-11-10 0-24z" fill="#ffb12e" /><path className="flame" d="M0-23q5 7 0 13-5-6 0-13z" fill="#fff3c4" />
  <path d="M-23-7q23 9 46 0-3 21-23 21T-23-7z" fill="#d9772b" /><path d="M-23-7q23 9 46 0" fill="none" stroke={GOLD} strokeWidth="3" /></g>;
const Kite = ({ x, y, s, c, cls }: { x: number; y: number; s: number; c: [string, string]; cls: string }) => <g transform={`translate(${x} ${y}) scale(${s})`}><g className={cls}>
  <path d="M0-30L23 0 0 32-23 0z" fill={c[0]} /><path d="M0-30L23 0H-23z" fill={c[1]} /><path d="M0-30V32M-23 0H23" stroke="#fff" strokeWidth="1.5" opacity=".7" /><path d="M0 32q-9 13 0 24t-3 24" fill="none" stroke={GOLD} strokeWidth="2.5" /></g></g>;
const Flower = ({ x, y, c, r = 8 }: { x: number; y: number; c: string; r?: number }) => <g transform={`translate(${x} ${y})`}>{[0, 60, 120, 180, 240, 300].map(a => <circle key={a} r={r * .5} cx={Math.cos(a * Math.PI / 180) * r * .6} cy={Math.sin(a * Math.PI / 180) * r * .6} fill={c} />)}<circle r={r * .4} fill={GOLD} /></g>;

/** Small drawings made for this app, one for each kind of festival. */
function Art({ scene }: { scene: Scene }) {
  switch (scene) {
    case 'kite': return <><Kite x={44} y={50} s={1.05} c={['#f07f2f', '#ffc34d']} cls="sway" /><Kite x={102} y={76} s={.75} c={['#fff', '#8cbc3c']} cls="sway late" /></>;
    case 'flag': return <><path d="M34 18v118" stroke={GOLD} strokeWidth="5" strokeLinecap="round" /><g className="flag"><path d="M37 24q24-9 46 0t43 0v21q-22 9-43 0t-46 0z" fill="#ff9933" /><path d="M37 45q24-9 46 0t43 0v21q-22 9-43 0t-46 0z" fill="#fff" /><path d="M37 66q24-9 46 0t43 0v21q-22 9-43 0t-46 0z" fill="#138808" /><g className="turn" style={{ transformOrigin: '82px 56px' }} stroke="#1a3c8c" fill="none"><circle cx="82" cy="56" r="8.5" strokeWidth="1.6" />{Array.from({ length: 12 }, (_, i) => <path key={i} d="M82 47.500v17" strokeWidth=".8" transform={`rotate(${i * 15} 82 56)`} />)}</g></g></>;
    case 'lamp': return <><Lamp x={72} y={82} s={1.4} /><Lamp x={26} y={122} s={.8} /><Lamp x={118} y={122} s={.8} /></>;
    case 'colour': return <>{([[46, 58, 31, '#ff5c8a'], [96, 50, 25, '#ffc34d'], [74, 100, 29, '#4bb4e6'], [116, 100, 19, '#b4df58'], [26, 104, 17, '#c08cf0']] as const).map(([x, y, r, c], i) => <circle key={i} className="puff" cx={x} cy={y} r={r} fill={c} opacity=".88" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${i * .45}s` }} />)}</>;
    case 'moon': return <><path className="glow" d="M86 22a44 44 0 1 0 32 76A37 37 0 0 1 86 22z" fill={GOLD} /><path className="twinkle" d="M108 38l4 10 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z" fill="#fff" /><g className="hang"><path d="M34 0v28" stroke={GOLD} strokeWidth="2" /><path d="M24 36l10-9 10 9v24H24z" fill="#e8561f" /><path d="M29 40h10v16H29z" fill="#ffe9a8" /></g></>;
    case 'pot': return <><path d="M72 0v40" stroke={GOLD} strokeWidth="3" /><g className="hang"><path d="M46 52l26-22 26 22" fill="none" stroke={GOLD} strokeWidth="3" /><path d="M46 58q-24 40 8 62h36q32-22 8-62z" fill="#c9642a" /><ellipse cx="72" cy="56" rx="30" ry="9" fill="#fffdf2" /><path d="M90 58q8 5 5 21-5 6-8-1 0-12-7-18z" fill="#fffdf2" /><path d="M42 88q30 12 60 0" fill="none" stroke={GOLD} strokeWidth="5" /></g></>;
    case 'rakhi': return <><path d="M6 78q30-20 66 0t66 0" fill="none" stroke="#e8561f" strokeWidth="6" strokeLinecap="round" /><g className="turn" style={{ transformOrigin: '72px 78px' }}>{Array.from({ length: 10 }, (_, i) => <ellipse key={i} cx="72" cy="50" rx="9" ry="15" fill={i % 2 ? '#ff7fa3' : GOLD} transform={`rotate(${i * 36} 72 78)`} />)}<circle cx="72" cy="78" r="17" fill="#e8561f" /><circle cx="72" cy="78" r="8" fill="#fff3c4" /></g></>;
    case 'garland': return <><path d="M0 16q36 34 72 6t72-6" fill="none" stroke="#6f9c34" strokeWidth="4" />{Array.from({ length: 11 }, (_, i) => { const x = 6 + i * 13.2; return <Flower key={i} x={x} y={18 + Math.abs(Math.sin((x / 72) * Math.PI)) * 13} c={i % 2 ? '#ffb12e' : '#f07f2f'} r={9} />; })}
      <path d="M52 72q-14 34 8 52h26q22-18 8-52z" fill="#d18b2c" /><path d="M50 98q23 10 46 0" stroke="#fff3c4" strokeWidth="4" fill="none" /><g className="leaves" style={{ transformOrigin: '73px 72px' }}><path d="M73 72q-34-4-36-22 24 0 36 22zM73 72q34-4 36-22-24 0-36 22zM73 72q-18-18-8-32 14 12 8 32z" fill="#8cbc3c" /></g><circle cx="73" cy="60" r="12" fill="#8a5a2b" /></>;
    case 'tree': return <><path d="M72 32l30 36H42zM72 58l38 38H34zM72 84l44 36H28z" fill="#8cbc3c" /><path d="M65 120h14v14H65z" fill="#8a5a2b" /><path className="twinkle" d="M72 12l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill={GOLD} />{([[62, 62, '#ff7a45'], [86, 88, '#fff'], [54, 92, GOLD], [74, 108, '#ff7a45'], [98, 113, GOLD]] as const).map(([x, y, c], i) => <circle key={i} className="blink" cx={x} cy={y} r="4.5" fill={c} style={{ animationDelay: `${i * .3}s` }} />)}</>;
    default: return null;
  }
}

function Fireworks() {
  const rays = Array.from({ length: 12 }, (_, i) => i * 30);
  return <>{([[34, 34, '#ffd98a', 0], [76, 22, '#b4df58', .8], [66, 66, '#ff9a5c', 1.6], [22, 76, '#fff3c4', 2.4]] as const).map(([x, y, c, d], i) => <span key={i} className="fire" style={{ left: `${x}%`, top: `${y}%`, color: c }}>
    {rays.map(a => <i key={a} style={{ transform: `rotate(${a}deg)` }}><b style={{ animationDelay: `${d}s` }} /></i>)}</span>)}</>;
}

/** Takes the place of the rider banner on a festival and on the day before it. */
export default function FestivalBanner({ festival, startsAt, onEnd, progress, all, onOpen }: { festival: Festival; startsAt?: number; onEnd: () => void; progress: string; all: boolean; onOpen: () => void }) {
  return <section className="banner fest" aria-label={startsAt ? festival.eve : festival.hi}>
    <span className="fest-art" aria-hidden="true">{festival.scene === 'fireworks' ? <Fireworks /> : <svg viewBox="0 0 144 144"><Art scene={festival.scene} /></svg>}</span>
    <div className="banner-text"><small>{startsAt ? 'Starting soon' : 'From Balaji Milk Delivery'}</small>
      <h1>{startsAt ? festival.eve : festival.hi}</h1>
      {startsAt ? <Countdown to={startsAt} onEnd={onEnd} /> : <p className="fest-note">{festival.note}</p>}
      <button className="cta" onClick={onOpen}>{all ? 'VIEW REGISTER' : 'DELIVER NOW'}</button><p>{progress}</p></div>
  </section>;
}
