import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { SALE_BRANDS } from '../lib/billing';
import BrandImage from './BrandImage';
import type { Part } from '../lib/daypart';
import HomeScene, { NAME_AT, SCENE_SECONDS } from './HomeScene';

const HOLD = 2.5; // seconds the shop name stays after the ride
const STAY = 4500; // how long each picture slide stays

/** Slides in the Home card: the drawn delivery first, then three pictures, round and round. It can be swiped too. */
export default function HomeCarousel({ part, name, onSales, onBills, onCustomers }: { part: Part; name: ReactNode; onSales: () => void; onBills: () => void; onCustomers: () => void }) {
  const track = useRef<HTMLDivElement>(null), held = useRef(false);
  const [at, setAt] = useState(0), [named, setNamed] = useState(false), [moved, setMoved] = useState(0);
  const [round, setRound] = useState(0), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slides: { label: string; body: ReactNode }[] = [
    { label: 'Delivery', body: <>{at === 0 && !calm ? <HomeScene key={round} part={part} /> : <HomeScene part={part} still={calm ? 4 : 0} />}<div className={`banner-text${named || calm ? ' show' : ''}`}>{name}</div></> },
    { label: 'Milk brands', body: <div className="slide-packs"><h2>All your milk brands</h2><p>{SALE_BRANDS.join(' · ')}</p><div className="packs" aria-hidden="true">{['Heritage', 'Vijaya', 'Amul', 'Mother Dairy'].map(b => <BrandImage key={b} brand={b} />)}</div><button className="cta" onClick={onSales}>SEE MILK SALES</button></div> },
    { label: 'Monthly bills', body: <><HomeScene part={part} still={3.9} view="24 118 450 282" /><div className="slide-text"><h2>Monthly bills</h2><p>Ready to share on WhatsApp</p><button className="cta" onClick={onBills}>SHARE BILLS</button></div></> },
    { label: 'Customers', body: <><HomeScene part={part} still={1.15} view="0 118 450 282" /><div className="slide-text"><h2>New home to deliver?</h2><p>Add the customer and start</p><button className="cta" onClick={onCustomers}>ADD CUSTOMER</button></div></> },
  ];
  const count = slides.length;
  const show = (i: number, smooth = true) => { const t = track.current; if (t) t.scrollTo({ left: i * t.clientWidth, behavior: smooth ? 'smooth' : 'instant' }); };
  const next = () => { if (!held.current && !document.hidden) show(at + 1); else setMoved(n => n + 1); };

  // The ride plays once each time its slide is shown; the shop name comes in as he leaves.
  useEffect(() => {
    if (at !== 0) return;
    setNamed(false); setRound(n => n + 1);
    const name = setTimeout(() => setNamed(true), NAME_AT * 1000);
    return () => clearTimeout(name);
  }, [at]);

  // After the last slide comes a copy of the first picture; from there it jumps to the real first slide unseen.
  const settle = useCallback(() => {
    const t = track.current; if (!t || !t.clientWidth) return;
    const i = Math.round(t.scrollLeft / t.clientWidth);
    if (i >= count) { t.scrollTo({ left: 0, behavior: 'instant' }); setAt(0); } else setAt(i);
  }, [count]);
  useEffect(() => {
    const t = track.current!; let wait = 0;
    const scrolled = () => { clearTimeout(wait); wait = window.setTimeout(settle, 90); };
    t.addEventListener('scroll', scrolled, { passive: true });
    const size = new ResizeObserver(() => t.scrollTo({ left: Math.round(t.scrollLeft / (t.clientWidth || 1)) * t.clientWidth, behavior: 'instant' }));
    size.observe(t);
    return () => { clearTimeout(wait); t.removeEventListener('scroll', scrolled); size.disconnect(); };
  }, [settle]);
  useEffect(() => {
    if (calm) return;
    const timer = setTimeout(next, at === 0 && !moved ? (SCENE_SECONDS + HOLD) * 1000 : STAY);
    return () => clearTimeout(timer);
  }, [at, moved]);
  useEffect(() => { setMoved(0); }, [at]);

  const hold = (on: boolean) => () => { held.current = on; };
  return <div className="ride">
    <div className="slides" ref={track} role="region" aria-roledescription="carousel" aria-label="Balaji Milk Delivery" onTouchStart={hold(true)} onTouchEnd={hold(false)} onTouchCancel={hold(false)}>
      {slides.map((s, i) => <div className="slide" key={s.label} role="group" aria-roledescription="slide" aria-label={`${s.label}, ${i + 1} of ${count}`}>{s.body}</div>)}
      <div className="slide" aria-hidden="true"><HomeScene part={part} still={0} /></div>
    </div>
    <div className="dots">{slides.map((s, i) => <button type="button" key={s.label} className={i === at ? 'on' : ''} aria-label={`Show ${s.label}`} aria-current={i === at} onClick={() => show(i)} />)}</div>
  </div>;
}
