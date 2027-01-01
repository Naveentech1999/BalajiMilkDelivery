import Bike from './Bike';

/** A home beside the road. Two kinds take turns. */
function Home({ x, a }: { x: number; a: boolean }) {
  return <g transform={`translate(${x} 0)`}>
    <path d="M22 44H104V100H22z" fill={a ? '#fff4dc' : '#f6e7e0'} /><path d="M12 48L63 12l51 36z" fill={a ? '#d9622b' : '#7d5a46'} /><path d="M12 48L63 12l51 36h-8L63 20 20 48z" fill="#fff" opacity=".3" />
    <path className="sc-pane" d="M74 58H94V76H74z" stroke="#fff" strokeWidth="3" /><path d="M84 58V76M74 67H94" stroke="#fff" strokeWidth="1.5" />
    <path d="M34 60H58V100H34z" fill={a ? '#7a4a2a' : '#3f6b3a'} /><circle cx="53" cy="81" r="1.800" fill="#ffe08a" />
    <circle cx="108" cy="92" r="11" fill="var(--leaf)" /><circle cx="99" cy="96" r="8" fill="var(--lite)" />
  </g>;
}

/** The shop's bike riding along: hills, trees and homes go by behind it. */
export default function HomeScene({ paused }: { paused?: boolean }) {
  return <div className={`scene${paused ? ' paused' : ''}`} aria-hidden="true">
    <i className="sc-sun" /><i className="sc-cloud c1" /><i className="sc-cloud c2" />
    <svg className="sc-layer far" width="2400" height="90" viewBox="0 0 2400 90">{Array.from({ length: 10 }, (_, i) => <path key={i} transform={`translate(${i * 240} 0)`} d="M-4 90V56Q50 8 116 44T244 56V90z" />)}</svg>
    <svg className="sc-layer mid" width="2520" height="80" viewBox="0 0 2520 80">{Array.from({ length: 7 }, (_, i) => <g key={i} transform={`translate(${i * 360} 0)`}>
      <path className="grass" d="M-2 80V50Q90 30 180 46T362 50V80z" />
      {[[30, 1], [205, .8], [262, 1.15], [318, .7]].map(([x, s]) => <g key={x} transform={`translate(${x} 58) scale(${s})`}><path d="M-2-8H2V6H-2z" fill="#7a5230" /><circle className="leaf" cy="-20" r="14" /><circle className="leaf lite" cx="-5" cy="-24" r="8" /></g>)}</g>)}</svg>
    <i className="sc-ground" /><i className="sc-road" />
    <svg className="sc-layer near" width="2880" height="110" viewBox="0 0 2880 110">{Array.from({ length: 8 }, (_, i) => <Home key={i} x={i * 360 + 142} a={i % 2 === 1} />)}</svg>
    <i className="sc-dash" />
    <span className="sc-bike"><Bike /></span>
  </div>;
}
