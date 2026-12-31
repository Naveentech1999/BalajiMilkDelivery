import { Children, useEffect, useRef, useState, type ReactNode } from 'react';

const STAY = [9600, 6500], AFTER_TOUCH = 12000;

/** STAY: the first slide has a longer picture to play; the others share the second time. */
/** Slides that swipe by finger and move on by themselves. Only the slide in view is animated. */
export default function Carousel({ label, children }: { label: string; children: ReactNode }) {
  const slides = Children.toArray(children), n = slides.length;
  const track = useRef<HTMLDivElement>(null), hold = useRef(0);
  const [at, setAt] = useState(0);
  // Moves only the track sideways, never the page.
  const go = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const wait = () => { hold.current = Date.now() + AFTER_TOUCH; };
  useEffect(() => {
    if (n < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(function next() {
      if (document.hidden || Date.now() < hold.current) { again = setTimeout(next, 1000); return; }
      go((at + 1) % n);
    }, STAY[Math.min(at, STAY.length - 1)]);
    let again: ReturnType<typeof setTimeout> | undefined;
    return () => { clearTimeout(t); clearTimeout(again); };
  }, [at, n]);
  return <section className="carousel" aria-roledescription="carousel" aria-label={label}>
    <div className="car-track" ref={track} onPointerDown={wait} onTouchMove={wait} onFocus={wait}
      onScroll={e => { const el = e.currentTarget, i = Math.min(n - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth))); if (i !== at) setAt(i); }}>
      {slides.map((s, i) => <div key={i} className={`car-slide${i === at ? ' on' : ''}`} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${n}`} {...(i === at ? {} : { inert: '' })}>{s}</div>)}
    </div>
    <div className="car-dots">{slides.map((_, i) => <button key={i} type="button" className={i === at ? 'on' : ''} aria-label={`Show slide ${i + 1}`} aria-current={i === at} onClick={() => { wait(); go(i); }}><i /></button>)}</div>
  </section>;
}
