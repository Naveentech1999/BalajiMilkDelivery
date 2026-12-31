/** Original little crowd watching the fireworks and waiting for the new year. */
type Look = { x: number; s: number; skin: string; hair: string; top: string; legs: string; hat?: string; long?: boolean; hold?: 'milk' | 'flag'; d: number };
const PEOPLE: Look[] = [
  { x: 35, s: .88, skin: '#c98a5e', hair: '#2b1a10', top: '#e8561f', legs: '#23364f', hat: '#ffd23f', hold: 'milk', d: 0 },
  { x: 72, s: .98, skin: '#e8b48a', hair: '#3b2414', top: '#ffc34d', legs: '#7a2f55', long: true, d: .35 },
  { x: 107, s: .66, skin: '#d79a6c', hair: '#2b1a10', top: '#8fd14f', legs: '#3b4f8a', hat: '#ff7fa3', hold: 'flag', d: .15 },
  { x: 138, s: .92, skin: '#b87a50', hair: '#1d120b', top: '#5bb7e0', legs: '#33302e', d: .55 },
];

function Person({ x, s, skin, hair, top, legs, hat, long, hold, d }: Look) {
  const delay = { animationDelay: `${-d}s` };
  return <g transform={`translate(${x} 150) scale(${s})`}>
    <ellipse cy="0" rx="14" ry="3" fill="#0f210a" opacity=".5" />
    <g className="ny-jump" style={delay}>
      {long && <path d="M-11-58q-3 22 1 27h20q4-5 1-27z" fill={hair} />}
      <path d="M-5-24V-3M5-24V-3" stroke={legs} strokeWidth="7" strokeLinecap="round" />
      <g className="ny-arm left" style={delay}><path d="M-9-40L-19-59" stroke={top} strokeWidth="6" strokeLinecap="round" /><circle cx="-20" cy="-61" r="3.6" fill={skin} />
        {hold === 'milk' && <g transform="translate(-21 -73)"><path d="M-5-5H5L4 9H-4z" fill="#fff" stroke="#cfe89a" /><path d="M-5-5H5" stroke="#8cbc3c" strokeWidth="2" /></g>}</g>
      <g className="ny-arm right" style={delay}><path d="M9-40L19-59" stroke={top} strokeWidth="6" strokeLinecap="round" /><circle cx="20" cy="-61" r="3.6" fill={skin} />
        {hold === 'flag' && <><path d="M20-61V-88" stroke="#fff" strokeWidth="2" /><path d="M21-88l17 6-17 6z" fill="#ffd23f" /></>}</g>
      <path d="M-10-44q10-5 20 0l2 23h-24z" fill={top} />
      <circle cy="-55" r="10.5" fill={skin} /><path d="M-11-55q-1-13 11-13t11 13q-5-7-11-7t-11 7z" fill={hair} />
      <circle cx="-3.6" cy="-54" r="1.3" fill="#1d120b" /><circle cx="3.6" cy="-54" r="1.3" fill="#1d120b" /><path d="M-4-50.500q4 5.5 8 0z" fill="#fff" stroke="#7a3b22" strokeWidth=".8" />
      {hat && <><path d="M-8-64L1-84 8-65q-8-4-16 1z" fill={hat} /><circle cx="1" cy="-85" r="2.6" fill="#fff" /></>}
    </g>
  </g>;
}

function Burst({ x, y, r, c, d }: { x: number; y: number; r: number; c: string; d: number }) {
  return <g transform={`translate(${x} ${y})`}><g className="ny-burst" style={{ animationDelay: `${d}s` }}>
    {Array.from({ length: 12 }, (_, i) => <g key={i} transform={`rotate(${i * 30})`}><path d={`M0-${r * .45}V-${r * .85}`} stroke={c} strokeWidth="2.6" strokeLinecap="round" /><circle cy={-r} r="1.9" fill="#fff" /></g>)}
  </g></g>;
}

export default function NewYearScene() {
  return <svg className="ny-scene" viewBox="0 0 164 164" preserveAspectRatio="xMidYMax meet">
    <Burst x={38} y={36} r={34} c="#ffd98a" d={0} /><Burst x={122} y={32} r={31} c="#ff9a5c" d={-1.1} /><Burst x={78} y={50} r={25} c="#b4df58" d={-2.1} />
    <path d="M-20 151q100-14 188 31H-20z" fill="#17300d" />
    {PEOPLE.map(p => <Person key={p.x} {...p} />)}
  </svg>;
}
