import Bike from './Bike';

const Packet = ({ className }: { className?: string }) => <g className={className}><path d="M-8-9Q0-7 8-9L7 9Q0 7-7 9z" fill="#fff" stroke="#7fa35c" strokeWidth=".9" /><path d="M-7.5-3Q0-1.5 7.5-3L7 5Q0 3.5-7 5z" fill="#4f9a2e" /><path d="M0-1.500q3.5 4.2 0 5-3.5-.8 0-5z" fill="#fff" /></g>;

/** A home with a customer waiting at the door. Two kinds take turns along the road. */
function Home({ x, kind }: { x: number; kind: 'a' | 'b' }) {
  const a = kind === 'a';
  return <g transform={`translate(${x} 0)`}>
    <ellipse cx="62" cy="100" rx="70" ry="5" fill="#5d8f3a" opacity=".45" />
    <path d="M22 44H104V100H22z" fill={a ? '#fff4dc' : '#f6e7e0'} /><path d="M12 48L63 12l51 36z" fill={a ? '#d9622b' : '#7d5a46'} /><path d="M12 48L63 12l51 36h-8L63 20 20 48z" fill="#fff" opacity=".3" />
    <path d="M74 58H94V76H74z" fill="#bfe3f2" stroke="#fff" strokeWidth="3" /><path d="M84 58V76M74 67H94" stroke="#fff" strokeWidth="1.5" />
    <path d="M32 58H58V100H32z" fill={a ? '#7a4a2a' : '#3f6b3a'} /><path d="M36 62H54V100H36z" fill="#4a2c1a" />
    <circle cx="108" cy="92" r="11" fill="#5f9e3a" /><circle cx="99" cy="96" r="8" fill="#76b44b" />
    <g className={`cust ${kind}`} transform="translate(32 102)"><g className="cust-in">
      <path d="M-4-16V-1M4-16V-1" stroke={a ? '#39507a' : '#4a3b6b'} strokeWidth="5" strokeLinecap="round" />
      {!a && <path d="M-9-42q-2 15 1 20H8q3-5 1-20z" fill="#2b1a10" />}
      <path d="M-8-31q8-4 16 0l1.5 17h-19z" fill={a ? '#e2763a' : '#c9457e'} />
      <circle cy="-38" r="7.5" fill={a ? '#c98a5e' : '#e0a57a'} /><path d="M-8-38q-.5-9 8-9t8 9q-4-5-8-5t-8 5z" fill="#2b1a10" />
      <circle cx="-4.2" cy="-37.5" r=".95" fill="#1d120b" /><circle cx="1" cy="-37.5" r=".95" fill="#1d120b" /><path d="M-4.5-34.600q2.6 2.6 5.2 0" stroke="#7a3b22" fill="none" strokeLinecap="round" />
      <path d="M-7-28L-17-27M6-28L-14-23" stroke={a ? '#c98a5e' : '#e0a57a'} strokeWidth="3.6" strokeLinecap="round" />
      <g transform="translate(-18 -30)"><Packet className="held" /></g>
    </g></g>
  </g>;
}

/** Where the shop rides: hills, trees and homes go by, the bike stops at each door and hands over a milk packet. */
export default function HomeScene() {
  return <div className="scene" aria-hidden="true">
    <i className="sc-sun" /><i className="sc-cloud c1" /><i className="sc-cloud c2" />
    <svg className="sc-layer far" width="2400" height="90" viewBox="0 0 2400 90">{Array.from({ length: 10 }, (_, i) => <path key={i} transform={`translate(${i * 240} 0)`} d="M-4 90V56Q50 8 116 44T244 56V90z" />)}</svg>
    <svg className="sc-layer mid" width="2520" height="80" viewBox="0 0 2520 80">{Array.from({ length: 7 }, (_, i) => <g key={i} transform={`translate(${i * 360} 0)`}>
      <path className="grass" d="M-2 80V50Q90 30 180 46T362 50V80z" />
      {[[30, 1], [205, .8], [262, 1.15], [318, .7]].map(([x, s]) => <g key={x} transform={`translate(${x} 58) scale(${s})`}><path d="M-2-8H2V6H-2z" fill="#7a5230" /><circle className="leaf" cy="-20" r="14" /><circle className="leaf lite" cx="-5" cy="-24" r="8" /></g>)}</g>)}</svg>
    <i className="sc-ground" /><i className="sc-road" />
    <svg className="sc-layer near" width="2880" height="110" viewBox="0 0 2880 110">{Array.from({ length: 8 }, (_, i) => <Home key={i} x={i * 360 + 142} kind={i % 2 ? 'a' : 'b'} />)}</svg>
    <i className="sc-dash" />
    <span className="sc-bike"><Bike /></span>
    <svg className="sc-throw" width="20" height="22" viewBox="-10 -11 20 22"><Packet /></svg>
  </div>;
}
