import rider from '../assets/rider-cut.webp';

const Bottle = () => <svg viewBox="0 0 16 30" aria-hidden="true"><path d="M5 1h6v5q4 3 4 8v12q0 3-3 3H4q-3 0-3-3V14q0-5 4-8z" fill="#fff" stroke="#5c8526" strokeWidth="1.6" /><path d="M4.5 0h7v4h-7z" fill="#e8561f" /><path d="M4 17h8v5H4z" fill="#8cbc3c" /></svg>;

/** The rider comes, hands over a bottle at the door and rides on. */
export function DeliverySlide({ greeting }: { greeting: string }) {
  return <div className="slide-card deliver">
    <div className="dl-text"><strong>Fresh milk at your door</strong><small>{greeting}</small></div>
    <div className="dl-scene" role="img" aria-label="Rider delivering a milk bottle to a customer at home">
      <i className="dl-hill" />
      <svg className="dl-home" viewBox="0 0 130 130" aria-hidden="true">
        <path d="M14 56h102v70H14z" fill="#fffdf2" /><path d="M4 60L65 12l61 48z" fill="#e8561f" /><path d="M92 18h12v26l-12-9z" fill="#b8420f" />
        <path d="M48 70h34v56H48z" fill="#355e1d" /><path d="M53 75h24v51H53z" fill="#ffe9a8" />
        <path d="M22 72h18v18H22zM90 72h18v18H90z" fill="#bfe08a" stroke="#6f9c34" strokeWidth="2" /><path d="M31 72v18M22 81h18M99 72v18M90 81h18" stroke="#6f9c34" strokeWidth="1.5" />
        <g className="dl-person"><path d="M57 126v-22q0-9 8-9t8 9v22z" fill="#8cbc3c" /><path d="M56 87q0-11 9-11t9 11v8H56z" fill="#3b2414" /><circle cx="65" cy="87" r="7" fill="#e8b48a" /><path d="M62 89q3 3 6 0" stroke="#7a3b22" strokeWidth="1.3" fill="none" strokeLinecap="round" />
          <path className="dl-arm" d="M59 103L46 97" stroke="#e8b48a" strokeWidth="4.5" strokeLinecap="round" /></g>
      </svg>
      <i className="dl-road" />
      <span className="dl-bike"><img src={rider} alt="" /></span>
      <span className="dl-bottle"><Bottle /></span>
      <span className="dl-thanks">Thank you!</span>
    </div>
  </div>;
}

const Words = ({ greeting, copy }: { greeting: string; copy?: boolean }) => <div className={`br-text${copy ? ' copy' : ''}`} aria-hidden={copy || undefined}>
  <strong aria-label="Balaji Milk Delivery">{['Balaji', 'Milk', 'Delivery'].map((w, i) => <span key={w} aria-hidden="true" style={{ animationDelay: `${.1 + i * .18}s` }}>{w} </span>)}</strong>
  <b>Fresh Milk Delivered</b><small>{greeting}</small></div>;

/** Snowman of this shop: a milk-can hat, a leaf-green scarf and a bottle in his hand. */
const Snowman = () => <svg className="sn-man" viewBox="0 0 96 108" aria-hidden="true">
  <ellipse cx="46" cy="103" rx="33" ry="5" fill="#0f3a5c" opacity=".25" />
  <path d="M22 66L6 52M12 57L4 60" stroke="#7a4b24" strokeWidth="3.4" strokeLinecap="round" />
  <g className="sn-wave"><path d="M69 65L84 50" stroke="#7a4b24" strokeWidth="3.4" strokeLinecap="round" /><g transform="translate(79 22) scale(.95)"><path d="M5 1h6v5q4 3 4 8v12q0 3-3 3H4q-3 0-3-3V14q0-5 4-8z" fill="#fff" stroke="#2f7fb0" strokeWidth="1.6" /><path d="M4.5 0h7v4h-7z" fill="#e8561f" /><path d="M2 17h12v5H2z" fill="#8cbc3c" /></g></g>
  <path d="M46 52c21 0 31 14 31 28 0 15-12 23-31 23S15 95 15 80c0-14 10-28 31-28z" fill="#fff" stroke="#8fc3e2" strokeWidth="2.4" />
  <circle cx="46" cy="38" r="19" fill="#fff" stroke="#8fc3e2" strokeWidth="2.4" />
  <path d="M30 53q16 9 32 0l2 7q-18 9-36 0z" fill="#6f9c34" /><path d="M56 58l9 19-9 2-6-19z" fill="#5c8526" />
  <path d="M33 22h26l-3-15H36z" fill="#b9c9d3" stroke="#7f98a6" strokeWidth="2" /><path d="M29 22h34" stroke="#7f98a6" strokeWidth="5" strokeLinecap="round" /><path d="M39 7q7-7 14 0" stroke="#7f98a6" strokeWidth="2.6" fill="none" />
  <circle cx="39" cy="35" r="2.3" fill="#23364f" /><circle cx="53" cy="35" r="2.3" fill="#23364f" /><path d="M45 39l15 3-15 4z" fill="#f08a2c" /><path d="M37 45q7 7 15 3" stroke="#23364f" strokeWidth="2" fill="none" strokeLinecap="round" />
  <circle cx="34" cy="42" r="2.6" fill="#ffb7b0" /><circle cx="46" cy="72" r="2.6" fill="#355e1d" /><circle cx="46" cy="84" r="2.6" fill="#355e1d" />
</svg>;

const FLAKES = Array.from({ length: 26 }, (_, i) => ({ left: (i * 41 + 6) % 100, size: 3 + (i * 5) % 5, time: 2.6 + (i * 7) % 5 * .45, wait: (i * 13) % 30 / 10, drift: (i * 17) % 34 - 17 }));

/** Winter look of the shop-name slide: snow falls, fills the picture, then clears. The letters turn dark where snow covers them. */
function SnowSlide({ greeting }: { greeting: string }) {
  return <div className="slide-card snow">
    <svg className="sn-hills" viewBox="0 0 400 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 46q70-46 150-14t130-8 120 2v64H0z" fill="#8cc9e8" opacity=".55" /><path d="M0 66q90-34 190-10t210-14v48H0z" fill="#c9e8f7" /></svg>
    {[[4, 44], [15, 58], [27, 38]].map(([x, h]) => <svg key={x} className="sn-tree" style={{ left: `${x}%`, height: h }} viewBox="0 0 40 56" aria-hidden="true"><path d="M17 46h6v10h-6z" fill="#7a4b24" /><path d="M20 2l12 18H8zM20 14l15 19H5zM20 27l18 21H2z" fill="#2f7a52" /><path d="M20 2l6 9q-6 4-12 0zM12 24q8 6 16 0l3 4q-11 6-22 0z" fill="#fff" /></svg>)}
    <Words greeting={greeting} />
    <div className="sn-fill"><Words greeting={greeting} copy /></div>
    <div className="sn-top" aria-hidden="true"><svg viewBox="0 0 400 20" preserveAspectRatio="none"><path d="M0 12q25-14 55-5t60-1 62 0 58 0 60 0 55 0 50 3v11H0z" fill="#fff" /></svg></div>
    <Snowman />
    <div className="sn-sky" aria-hidden="true">{FLAKES.map((f, i) => <i key={i} style={{ left: `${f.left}%`, width: f.size, height: f.size, animationDuration: `${f.time}s`, animationDelay: `-${f.wait}s`, ['--drift' as string]: `${f.drift}px` }} />)}</div>
  </div>;
}

/** The shop name in large letters, with the tagline and today's greeting under it. December and January bring snow. */
export function BrandSlide({ greeting }: { greeting: string }) {
  if ([11, 0].includes(new Date().getMonth())) return <SnowSlide greeting={greeting} />;
  return <div className="slide-card brand">
    <Words greeting={greeting} />
    <svg className="br-milk" viewBox="0 0 800 60" preserveAspectRatio="none" aria-hidden="true"><path className="far" d="M0 26q50-18 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0v34H0z" /><path d="M0 34q50 18 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0v26H0z" /></svg>
    {[3, 94, 90, 7].map((x, i) => <i key={x} className="br-drop" style={{ left: `${x}%`, animationDelay: `${i * .7}s` }} />)}
  </div>;
}
