import { useEffect, useState } from 'react';
import { festivalNow } from '../lib/festivals';
import { partOf } from '../lib/daypart';
import HomeScene from './HomeScene';
import HomeVideo, { rideVideo } from './HomeVideo';

/** Small line over the shop name: a festival wish on its day and the day before, otherwise the time of day. */
function greeting() {
  const fest = festivalNow();
  if (!fest) return `Good ${partOf()}`;
  const { hi, eve } = fest.festival;
  return !fest.startsAt ? hi : /^(Happy|Merry|Eid)/.test(hi) ? `Advance ${hi}` : eve;
}

/** Top card of Home: the bike delivers milk along the road, the shop name is on the right, the bar follows today's register. */
export default function HomeBanner({ ready, done, total, onOpen }: { ready: boolean; done: number; total: number; onOpen: () => void }) {
  const [, tick] = useState(0), [named, setNamed] = useState(false), [broken, setBroken] = useState(false);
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
    <div className="ride"><HomeVideo src={rideVideo} onName={setNamed} onFail={() => setBroken(true)} /><div className={`banner-text${named ? ' show' : ''}`}>{name}</div></div>
    <div className="ride-foot"><div>{progress}{bar}</div>{button}</div>
  </section>;
  return <section className={`banner sky-${partOf()}`}>
    <HomeScene />
    <div className="banner-text">{name}{progress}{bar}{button}</div>
  </section>;
}
