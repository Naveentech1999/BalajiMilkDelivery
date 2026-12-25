import rider from '../assets/rider-ride.mp4';
import Wordmark from './Wordmark';

/** Original armoured milk-delivery hero: rises from the bottom of the screen with both palms pushing down. */
function Hero() {
  return <div className="hero-fly" aria-hidden="true">
    <svg viewBox="0 0 160 260" width="150" height="244">
      <defs>
        <linearGradient id="hsuit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4aa23c" /><stop offset="1" stopColor="#1f5a2a" /></linearGradient>
        <radialGradient id="hglow" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff" /><stop offset=".35" stopColor="#d8ff7a" /><stop offset="1" stopColor="#8cbc3c" stopOpacity="0" /></radialGradient>
        <linearGradient id="hjet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".3" stopColor="#c6f56a" /><stop offset="1" stopColor="#4aa23c" stopOpacity="0" /></linearGradient>
      </defs>
      <g strokeLinejoin="round" strokeLinecap="round">
        {/* thrust from both palms and boots */}
        <g className="jet"><path d="M26 150l-14 70q14 14 28 0z" fill="url(#hjet)" /><ellipse cx="26" cy="150" rx="17" ry="11" fill="url(#hglow)" /></g>
        <g className="jet j2"><path d="M134 150l-14 70q14 14 28 0z" fill="url(#hjet)" /><ellipse cx="134" cy="150" rx="17" ry="11" fill="url(#hglow)" /></g>
        <g className="jet j3"><path d="M64 214l-8 40q8 8 16 0z" fill="url(#hjet)" /><path d="M96 214l-8 40q8 8 16 0z" fill="url(#hjet)" /></g>
        {/* arms pushed down and outward */}
        <path d="M48 88Q30 112 28 142" stroke="#1f5a2a" strokeWidth="15" fill="none" />
        <path d="M112 88Q130 112 132 142" stroke="#1f5a2a" strokeWidth="15" fill="none" />
        <path d="M48 88Q30 112 28 142" stroke="url(#hsuit)" strokeWidth="11" fill="none" />
        <path d="M112 88Q130 112 132 142" stroke="url(#hsuit)" strokeWidth="11" fill="none" />
        <circle cx="28" cy="146" r="10" fill="#f2f7e6" stroke="#1f5a2a" strokeWidth="3" />
        <circle cx="132" cy="146" r="10" fill="#f2f7e6" stroke="#1f5a2a" strokeWidth="3" />
        {/* legs */}
        <path d="M66 168v44q0 8-6 12h24q-4-4-4-12v-44z" fill="url(#hsuit)" stroke="#1f5a2a" strokeWidth="3" />
        <path d="M94 168v44q0 8 6 12H76q4-4 4-12v-44z" fill="url(#hsuit)" stroke="#1f5a2a" strokeWidth="3" />
        {/* body */}
        <path d="M48 80q32-16 64 0l-4 92q-28 12-56 0z" fill="url(#hsuit)" stroke="#1f5a2a" strokeWidth="3.5" />
        <path d="M52 84q28-12 56 0" stroke="#f2f7e6" strokeWidth="4" fill="none" />
        <path d="M56 160q24 8 48 0" stroke="#8cbc3c" strokeWidth="6" fill="none" />
        {/* milk-drop emblem */}
        <circle cx="80" cy="118" r="17" fill="#12361b" stroke="#8cbc3c" strokeWidth="3" />
        <path d="M80 104q11 14 0 24-11-10 0-24z" fill="#fff" />
        <circle cx="80" cy="118" r="21" fill="none" stroke="#d8ff7a" strokeWidth="2" opacity=".6" className="pulse" />
        {/* helmet */}
        <path d="M58 44q0-30 22-30t22 30q0 20-10 28H68q-10-8-10-28z" fill="url(#hsuit)" stroke="#1f5a2a" strokeWidth="3.5" />
        <path d="M80 14v20" stroke="#f2f7e6" strokeWidth="5" />
        <path d="M63 40q17-9 34 0v10q-17 7-34 0z" fill="#9be8ff" stroke="#12361b" strokeWidth="3" />
        <path d="M68 42q12-4 24 0" stroke="#fff" strokeWidth="2.5" fill="none" opacity=".8" />
        <path d="M66 74h28v8H66z" fill="#1f5a2a" />
      </g>
    </svg>
    <i className="trail t1" /><i className="trail t2" /><i className="trail t3" />
  </div>;
}

export default function Splash() {
  return <div className="splash" role="status">
    <Hero />
    {/* plays once: the clip itself rides in from the left and out to the right */}
    <video src={rider} autoPlay muted playsInline />
    <h1><Wordmark /></h1>
    <p>Fresh milk, delivered daily</p>
  </div>;
}
