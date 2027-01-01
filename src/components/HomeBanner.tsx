import { useEffect, useState } from 'react';
import { festivalNow } from '../lib/festivals';
import { partOf } from '../lib/daypart';
import rider from '../assets/rider-cut.webp';

/** Small line over the shop name: a festival wish on its day and the day before, otherwise the time of day. */
function greeting() {
  const fest = festivalNow();
  if (!fest) return `Good ${partOf()}`;
  const { hi, eve } = fest.festival;
  return !fest.startsAt ? hi : /^(Happy|Merry|Eid)/.test(hi) ? `Advance ${hi}` : eve;
}

/** Top card of Home: the bike rides on the left, the shop name is on the right, the bar follows today's register. */
export default function HomeBanner({ ready, done, total, onOpen }: { ready: boolean; done: number; total: number; onOpen: () => void }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const check = () => tick(n => n + 1);
    const t = setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check); };
  }, []);
  const all = ready && total > 0 && done >= total;
  return <section className={`banner sky-${partOf()}`}>
    <i className="orb" aria-hidden="true" />
    <span className="rider"><img src={rider} alt="Milk delivery rider on a scooter" /></span>
    <div className="banner-text"><small>{greeting()}</small><h1>Balaji Milk <em>Delivery</em></h1><strong className="tagline">Fresh Milk Delivered</strong>
      <p>{!ready ? 'Loading today…' : all ? `All ${total} marked today ✓` : `${done} of ${total} marked today`}</p>
      <span className="day-bar" aria-hidden="true"><b style={{ width: `${ready && total ? Math.round(done / total * 100) : 0}%` }} /></span>
      <button className="cta" onClick={onOpen}>{all ? 'VIEW REGISTER' : 'DELIVER NOW'}</button></div>
  </section>;
}
