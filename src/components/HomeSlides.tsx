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

/** The shop name in large letters, with the tagline and today's greeting under it. */
export function BrandSlide({ greeting }: { greeting: string }) {
  return <div className="slide-card brand">
    <div className="br-text"><strong aria-label="Balaji Milk Delivery">{['Balaji', 'Milk', 'Delivery'].map((w, i) => <span key={w} aria-hidden="true" style={{ animationDelay: `${.1 + i * .18}s` }}>{w} </span>)}</strong>
      <b>Fresh Milk Delivered</b><small>{greeting}</small></div>
    <svg className="br-milk" viewBox="0 0 800 60" preserveAspectRatio="none" aria-hidden="true"><path className="far" d="M0 26q50-18 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0v34H0z" /><path d="M0 34q50 18 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0v26H0z" /></svg>
    {[3, 94, 90, 7].map((x, i) => <i key={x} className="br-drop" style={{ left: `${x}%`, animationDelay: `${i * .7}s` }} />)}
  </div>;
}
