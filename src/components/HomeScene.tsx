import type { ReactNode } from 'react';
import type { Part } from '../lib/daypart';

/** Seconds of one delivery, and when the rider has left enough for the shop name to come in. */
export const SCENE_SECONDS = 8, NAME_AT = 5.9;

const At = ({ x, y, s = 1, children, className }: { x: number; y: number; s?: number; children: ReactNode; className?: string }) => <g transform={`translate(${x} ${y}) scale(${s})`} className={className}>{children}</g>;

const Packet = () => <g><path d="M-17-23Q0-19 17-23Q14 0 17 23Q0 19-17 23Q-14 0-17-23z" fill="#fff" stroke="#b9cfa4" strokeWidth="1.2" />
  <path d="M-15.700-9Q0-5 15.700-9Q14.600 3 16 15Q0 11-16 15Q-14.600 3-15.700-9z" fill="#56a52f" /><path d="M0-7q8 10 0 14q-8-4 0-14z" fill="#fff" />
  <path d="M-12-17Q0-14 12-17" stroke="#56a52f" strokeWidth="2.400" fill="none" strokeLinecap="round" /></g>;

const Wheel = ({ x }: { x: number }) => <At x={x} y={-24}><circle r="24" fill="#2a2f2a" /><circle r="15" fill="#d9ded2" /><g className="tn-wheel"><path d="M-14 0H14M0-14V14M-10-10L10 10M10-10L-10 10" stroke="#8d9787" strokeWidth="2.400" /></g><circle r="5" fill="#59624f" /></At>;

/** The milk man on his scooter. The pivot of his arm is the shoulder. */
const Rider = () => <g>
  <ellipse cx="116" cy="1" rx="112" ry="6" fill="#000" opacity=".2" />
  <Wheel x={45} /><Wheel x={192} />
  <path d="M-6-172h52q6 0 6 6v48q0 6-6 6h-52q-6 0-6-6v-48q0-6 6-6z" fill="#2f7a2c" /><path d="M-12-158H52V-166q0-6-6-6H-6q-6 0-6 6z" fill="#409a39" /><path d="M20-150q11 14 0 21q-11-7 0-21z" fill="#fff" />
  <path d="M8-110H50v10H8z" fill="#59624f" />
  <path d="M100-48H166V-34H98z" fill="#276b27" />
  <At x={141} y={-50}><path d="M-15-44h12v14h-12zM-2-47h12v16h-12z" fill="#fff" stroke="#b9cfa4" /><path d="M-15-38h12v6h-12zM-2-40h12v6h-12z" fill="#56a52f" /><path d="M-18-33H16L13 1H-15z" fill="#e9a23b" /><path d="M-16-22H15M-15-11H14" stroke="#c47f22" strokeWidth="2.500" /></At>
  <path d="M4-46Q2-98 52-102H110Q120-74 110-42H78Q74-62 46-62Q20-62 14-40z" fill="#3c8f35" /><path d="M14-64Q20-94 56-95H104" stroke="#8ed05f" strokeWidth="3.500" fill="none" strokeLinecap="round" /><circle cx="10" cy="-66" r="5" fill="#ef5a3c" />
  <path d="M36-112Q36-118 44-118H106Q114-118 114-110Q114-101 104-101H46Q36-101 36-112z" fill="#6b4226" />
  <path d="M62-108Q54-172 74-196Q92-208 110-194Q120-160 112-108z" fill="#7cc244" /><path d="M62-108Q54-172 74-196Q76-150 82-108z" fill="#64a835" /><path d="M84-198L96-182L106-198z" fill="#fff" />
  <path d="M82-110Q112-116 126-104Q130-96 120-54" stroke="#33425f" strokeWidth="25" fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d="M110-46H136Q146-44 146-34H108z" fill="#3b2a20" />
  <path d="M150-34Q166-46 167-82L160-140Q170-154 183-143Q196-100 189-56Q180-34 150-34z" fill="#3c8f35" /><path d="M176-136Q186-98 181-60" stroke="#8ed05f" strokeWidth="3.500" fill="none" strokeLinecap="round" />
  <path d="M160-32Q166-60 193-60Q220-58 226-32L214-30Q206-47 192-47Q176-47 172-30z" fill="#2f7a2c" />
  <path d="M170-146L160-164L148-162" stroke="#3d4639" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d="M164-162L172-188" stroke="#7b8574" strokeWidth="3" /><ellipse cx="174" cy="-194" rx="9" ry="8" fill="#dfeef2" stroke="#7b8574" strokeWidth="2" />
  <ellipse cx="187" cy="-136" rx="9" ry="12" fill="#fff3b8" stroke="#dfe5d6" strokeWidth="3" /><path className="tn-beam" d="M196-142L330-168V-80L196-128z" fill="#fff0a6" />
  <g className="tn-nod"><path d="M84-214H106V-192Q95-186 84-194z" fill="#a9683f" />
    <path d="M68-236Q66-208 92-206Q122-204 124-232L122-252H72z" fill="#c07f50" /><path d="M123-234q8 5 0 9z" fill="#b3713f" />
    <ellipse cx="111" cy="-234" rx="3" ry="4" fill="#23160e" /><circle cx="112" cy="-235.500" r="1" fill="#fff" /><path d="M105-243q6-4 11-1" stroke="#23160e" strokeWidth="2.600" fill="none" strokeLinecap="round" />
    <path d="M103-222q9-5 17 0q-8 4-17 0z" fill="#23160e" /><path d="M104-216q8 6 14-1" stroke="#7a3b22" strokeWidth="2.400" fill="none" strokeLinecap="round" />
    <path d="M60-230Q56-274 94-274Q128-272 127-246L100-247Q92-240 92-212Q62-206 60-230z" fill="#3c8f35" /><path d="M72-262Q86-270 104-266" stroke="#9fdc6d" strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M98-250H130Q134-246 130-243H99z" fill="#276b27" /><path d="M92-216Q96-204 108-203" stroke="#276b27" strokeWidth="3.500" fill="none" /></g>
  <At x={88} y={-184}><g className="tn-arm"><g className="tn-give"><At x={82} y={-10}><Packet /></At></g><path d="M0 0H66" stroke="#c07f50" strokeWidth="14" strokeLinecap="round" /><path d="M0 0H32" stroke="#6cb33a" strokeWidth="22" strokeLinecap="round" /><circle cx="72" cy="0" r="9" fill="#c07f50" /></g></At>
</g>;

/** The customer at her gate, looking towards the rider. */
const Customer = () => <g>
  <ellipse cx="2" cy="1" rx="36" ry="5" fill="#000" opacity=".18" />
  <path d="M15-172Q34-140 24-92" stroke="#2a1a12" strokeWidth="11" fill="none" strokeLinecap="round" /><circle cx="24" cy="-90" r="5" fill="#e2447a" />
  <At x={14} y={-142}><g className="tn-wave"><path d="M0 0L20 24" stroke="#d1935f" strokeWidth="10" strokeLinecap="round" /><path d="M20 24L30-4" stroke="#d1935f" strokeWidth="9" strokeLinecap="round" /><circle cx="31" cy="-9" r="6.500" fill="#d1935f" /><path d="M0 0L9 11" stroke="#c8365d" strokeWidth="15" strokeLinecap="round" /></g></At>
  <path d="M-26-2Q-32-60-21-104H21Q34-50 30-2z" fill="#f7bd33" /><path d="M-27-12Q2-5 31-12L30-1Q2 5-26-1z" fill="#c8365d" /><path d="M-8-100Q-14-50-9-10M6-100Q6-50 10-9" stroke="#dd9a17" strokeWidth="2.500" fill="none" />
  <path d="M-21-102Q-25-140-13-150H13Q25-140 21-102z" fill="#c8365d" /><path d="M-22-104Q-8-128 4-152L18-148Q26-136 22-102z" fill="#fccb52" /><path d="M-22-104Q-8-128 4-152" stroke="#c8365d" strokeWidth="3" fill="none" /><path d="M14-150Q36-120 33-58L21-60Q24-116 8-148z" fill="#eda922" />
  <path d="M-7-160H7V-147Q0-141-7-147z" fill="#b97c4c" />
  <g className="tn-look"><circle cx="2" cy="-178" r="24" fill="#2a1a12" /><path d="M-22-178Q-22-156-2-154Q18-156 18-178Q18-194-2-195Q-22-194-22-178z" fill="#d99c69" /><path d="M-23-178Q-20-204 2-202Q28-200 22-172Q16-188-4-195Q-16-192-23-178z" fill="#2a1a12" />
    <ellipse cx="-13" cy="-176" rx="2.800" ry="3.800" fill="#23160e" /><ellipse cx="4" cy="-176" rx="2.800" ry="3.800" fill="#23160e" /><circle cx="-12.200" cy="-177.300" r=".9" fill="#fff" /><circle cx="4.800" cy="-177.300" r=".9" fill="#fff" /><path d="M-17-184q4-3 7 0M0-184q4-3 8 0" stroke="#23160e" strokeWidth="2" fill="none" strokeLinecap="round" />
    <circle cx="-5" cy="-187" r="2.200" fill="#d11f4a" /><path d="M-12-166q7 8 14 0z" fill="#fff" stroke="#9c3b2c" strokeWidth="1.600" strokeLinejoin="round" /><circle cx="-17" cy="-169" r="3.200" fill="#ef8f6b" opacity=".55" /><circle cx="10" cy="-169" r="3.200" fill="#ef8f6b" opacity=".55" /><circle cx="19" cy="-166" r="2.600" fill="#ffd23e" /></g>
  <At x={-12} y={-142}><g className="tn-take"><g className="tn-got"><At x={-59} y={-3}><Packet /></At></g><path d="M0 0H-44" stroke="#d99c69" strokeWidth="10.500" strokeLinecap="round" /><path d="M0 0H-15" stroke="#b02c50" strokeWidth="16" strokeLinecap="round" /><circle cx="-48" r="7" fill="#d99c69" /><path d="M-37-5V5" stroke="#ffd23e" strokeWidth="3" /></g></At>
</g>;

const Tree = ({ x, y, s }: { x: number; y: number; s: number }) => <At x={x} y={y} s={s}><path d="M-5-30H5V2H-5z" fill="#8a5a34" /><circle cy="-52" r="30" fill="var(--leaf)" /><circle cx="-20" cy="-38" r="20" fill="var(--leaf)" /><circle cx="20" cy="-38" r="20" fill="var(--leaf)" /><circle cx="-8" cy="-60" r="16" fill="var(--lite)" /></At>;
const Flowers = ({ x, y }: { x: number; y: number }) => <At x={x} y={y}><path d="M-38 6Q-44-16-20-18Q-8-34 10-22Q36-24 38 6z" fill="var(--leaf)" />{[[-26, -6], [-12, -18], [2, -8], [14, -18], [26, -5], [-4, 0]].map(([a, b]) => <circle key={a} cx={a} cy={b} r="5" fill="#e2447a" />)}</At>;
const Window = ({ x, y, w = 44, h = 44 }: { x: number; y: number; w?: number; h?: number }) => <g><rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx="4" fill="#fff" /><rect className="tn-pane" x={x} y={y} width={w} height={h} rx="2" /><path d={`M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`} stroke="#fff" strokeWidth="3" /></g>;
const Lamp = ({ x }: { x: number }) => <g><path d={`M${x - 13} 240h26V330h-26z`} fill="#c0563d" /><path d={`M${x - 17} 234h34v9h-34z`} fill="#a34430" /></g>;
const Light = ({ x }: { x: number }) => <g><circle className="tn-glow" cx={x} cy="225" r="70" fill="url(#tn-light)" /><circle className="tn-bulb" cx={x} cy="225" r="10" /></g>;

/** One drawn delivery: he rides in, gives the milk packet to the customer at her gate and rides away. `still` shows one moment (in seconds) of it. */
export default function HomeScene({ part, still, view = '0 0 640 400' }: { part: Part; still?: number; view?: string }) {
  return <svg className={`toon sky-${part}${still === undefined ? '' : ' still'}`} style={still === undefined ? undefined : { ['--at' as string]: `-${still}s` }} viewBox={view} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id={`sky-${part}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sky1)" /><stop offset=".75" stopColor="var(--sky2)" /></linearGradient><radialGradient id="tn-light"><stop offset="0" stopColor="#ffdf8a" /><stop offset=".35" stopColor="#ffcf66" stopOpacity=".55" /><stop offset="1" stopColor="#ffcf66" stopOpacity="0" /></radialGradient></defs>
    <rect width="640" height="400" fill={`url(#sky-${part})`} />
    {part === 'night' ? <g><circle cx="580" cy="52" r="20" fill="#fdf3c8" /><circle cx="589" cy="45" r="17" fill="var(--sky1)" />{[[330, 40], [372, 84], [420, 30], [470, 70], [520, 28], [610, 110], [545, 120], [350, 130], [620, 20]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.900" fill="#fff" />)}</g>
      : <g><circle cx={part === 'afternoon' ? 590 : 575} cy={part === 'afternoon' ? 40 : part === 'evening' ? 170 : 62} r="40" fill="var(--sun)" opacity=".28" /><circle cx={part === 'afternoon' ? 590 : 575} cy={part === 'afternoon' ? 40 : part === 'evening' ? 170 : 62} r="26" fill="var(--sun)" /></g>}
    <g className="tn-clouds" fill="#fff" opacity={part === 'night' ? .1 : part === 'evening' ? .55 : .92}><path d="M330 74q2-18 20-16q8-18 27-10q18-4 20 12q14 0 14 14z" /><path d="M478 118q2-13 15-12q7-13 21-7q14-2 15 9q11 1 11 10z" /></g>
    <path d="M270 300Q370 196 470 246T660 214V340H270z" fill="var(--hill)" />
    <Tree x={352} y={300} s={.9} /><Tree x={610} y={306} s={1.1} />
    <Tree x={470} y={296} s={.8} /><Tree x={528} y={302} s={1} />
    <path d="M14 76H300V322H14z" fill="#ffeecb" /><path d="M262 76H300V322H262z" fill="#f2dcae" /><path d="M0 60H314V80H0z" fill="#d9683c" /><path d="M0 76H314V82H0z" fill="#b9522b" /><path d="M6 176H308V188H6z" fill="#d9683c" />
    
    <path d="M206 212H286V324H206z" fill="#fff" /><path className="tn-door" d="M213 219H279V324H213z" />
    <path d="M0 262H184V326H0zM308 262H640V326H308z" fill="#f6dba6" /><path d="M0 256H184V266H0zM308 256H640V266H308z" fill="#c0563d" />
    <Flowers x={70} y={258} /><Flowers x={412} y={258} /><Flowers x={560} y={258} />
    <Lamp x={194} /><Lamp x={308} />
    <path d="M0 322H640V344H0z" fill="var(--land)" /><path d="M200 322H300L314 344H186z" fill="#dcc79a" />
    <path d="M0 342H640V400H0z" fill="var(--road)" /><path d="M0 342H640V347H0z" fill="#fff" opacity=".55" /><path d="M10 391H640" stroke="#fff" strokeWidth="3.500" strokeDasharray="34 26" opacity=".8" />
    <rect className="tn-shade" width="640" height="400" />
    <Window x={44} y={106} /><Window x={196} y={106} /><path d="M118 104h50v72h-50z" fill="#fff" /><path className="tn-pane" d="M123 109h40v67h-40z" /><path d="M110 150H176M118 150V176M130 150V176M143 150V176M156 150V176M168 150V176" stroke="#8a5a34" strokeWidth="3.500" />
    <Light x={194} /><Light x={308} />
    <At x={257} y={340} s={.88}><Customer /></At>
    <g className="tn-ride"><At x={0} y={378} s={.88}><g className="tn-body"><Rider /></g></At></g>
    <rect className="tn-dim" width="640" height="400" />
  </svg>;
}
