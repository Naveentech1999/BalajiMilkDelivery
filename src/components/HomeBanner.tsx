import { useEffect, useState } from 'react';
import { festivalNow } from '../lib/festivals';
import { partOf } from '../lib/daypart';
import HomeScene from './HomeScene';
import HomeCarousel from './HomeCarousel';
import { rideVideo } from './HomeVideo';

/** Small line over the shop name: a festival wish on its day and the day before, otherwise the time of day. */
function greeting() {
  const fest = festivalNow();
  if (!fest) return `Good ${partOf()}`;
  const { hi, eve } = fest.festival;
  return !fest.startsAt ? hi : /^(Happy|Merry|Eid)/.test(hi) ? `Advance ${hi}` : eve;
}

/** Top card of Home: the delivery video and picture slides, with today's progress below. The drawn street shows if the video cannot load. */
export default function HomeBanner({ ready, done, total, onOpen, ...links }: { ready: boolean; done: number; total: number; onOpen: () => void; onSales: () => void; onBills: () => void; onCustomers: () => void }) {
  const [, tick] = useState(0), [broken, setBroken] = useState(false);
  useEffect(() => {
    const check = () => tick(n => n + 1);
    const t = setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check); };
  }, []);
  const all = ready && total > 0 && done >= total;
  const name = <><small>{greeting()}</small><h1>Balaji Milk <em>Delivery</em></h1><strong className="tagline">Fresh Milk Delivered Daily</strong></>;
  const progress = <p>{!ready ? 'Loading today…' : all ? `All ${total} marked today ✓` : `${done} of ${total} marked today`}</p>;
  const bar = <span className="day-bar" aria-hidden="true"><b style={{ width: `${ready && total ? Math.round(done / total * 100) : 0}%` }} /></span>;
  const button = <button className="cta" onClick={onOpen}>{all ? 'VIEW REGISTER' : 'DELIVER NOW'}</button>;
  if (rideVideo && !broken) return <section className="banner with-video">
    <HomeCarousel video={rideVideo} name={name} onFail={() => setBroken(true)} {...links} />
    <div className="ride-foot"><div>{progress}{bar}</div>{button}</div>
  </section>;
  return <section className={`banner sky-${partOf()}`}>
    <HomeScene />
    <div className="banner-text">{name}{progress}{bar}{button}</div>
  </section>;
}
