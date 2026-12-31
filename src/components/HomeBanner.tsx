import { useCallback, useEffect, useState } from 'react';
import { festivalNow } from '../lib/festivals';
import Carousel from './Carousel';
import { BrandSlide, DeliverySlide } from './HomeSlides';
import FestivalBanner from './FestivalBanner';
import { partOf, type Part } from '../lib/daypart';
import rider from '../assets/rider.png';

const TEXT: Record<Part, [string, string, string]> = {
  morning: ['Good morning', 'Fresh milk', 'every morning!'],
  afternoon: ['Good afternoon', 'Pure milk,', 'happy homes!'],
  evening: ['Good evening', 'Get ready for', 'tomorrow!'],
  night: ['Good night', 'Rest well, milk', 'comes at dawn!'],
};

/** Top card of Home: greeting, sky and message follow the time of day; the bar follows today's register. */
export default function HomeBanner({ ready, done, total, onOpen }: { ready: boolean; done: number; total: number; onOpen: () => void }) {
  const [part, setPart] = useState(() => partOf()), [fest, setFest] = useState(() => festivalNow());
  const refresh = useCallback(() => setFest(festivalNow()), []);
  useEffect(() => {
    const check = () => { setPart(partOf()); refresh(); };
    const t = setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check); };
  }, [refresh]);
  const [hello, line1, line2] = TEXT[part];
  const all = ready && total > 0 && done >= total;
  const progress = !ready ? 'Loading today…' : all ? `All ${total} marked today ✓` : `${done} of ${total} marked today`;
  // The day before, greet in advance; on the day itself, with the festival's own words.
  const wish = fest && (fest.startsAt ? /^(Happy|Merry|Eid)/.test(fest.festival.hi) ? `Advance ${fest.festival.hi}` : fest.festival.eve : fest.festival.hi);
  const first = fest
    ? <FestivalBanner festival={fest.festival} startsAt={fest.startsAt} onEnd={refresh} progress={progress} all={all} onOpen={onOpen} />
    : <section className={`banner sky-${part}`}>
    <i className="orb" aria-hidden="true" />
    <span className="rider"><img src={rider} alt="Milk delivery rider on a scooter" /></span>
    <div className="banner-text"><small>{hello}</small><h1>{line1}<br /><em>{line2}</em></h1>
      <p>{progress}</p>
      <span className="day-bar" aria-hidden="true"><b style={{ width: `${ready && total ? Math.round(done / total * 100) : 0}%` }} /></span>
      <button className="cta" onClick={onOpen}>{all ? 'VIEW REGISTER' : 'DELIVER NOW'}</button></div>
  </section>;
  return <Carousel label="Greetings">
    {first}
    <DeliverySlide greeting={wish || `${hello}! Pure and on time`} />
    <BrandSlide greeting={wish || hello} note={fest ? fest.festival.note : 'Pure milk, happy homes'} />
  </Carousel>;
}
