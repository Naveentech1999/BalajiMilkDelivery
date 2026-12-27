import { useEffect, useState } from 'react';
import rider from '../assets/rider.png';

type Part = 'morning' | 'afternoon' | 'evening' | 'night';
const TEXT: Record<Part, [string, string, string]> = {
  morning: ['Good morning', 'Fresh milk', 'every morning!'],
  afternoon: ['Good afternoon', 'Pure milk,', 'happy homes!'],
  evening: ['Good evening', 'Get ready for', 'tomorrow!'],
  night: ['Good night', 'Rest well, milk', 'comes at dawn!'],
};
const partOf = (h: number): Part => h >= 4 && h < 12 ? 'morning' : h >= 12 && h < 16 ? 'afternoon' : h >= 16 && h < 20 ? 'evening' : 'night';

/** Top card of Home: greeting, sky and message follow the time of day; the bar follows today's register. */
export default function HomeBanner({ ready, done, total, onOpen }: { ready: boolean; done: number; total: number; onOpen: () => void }) {
  const [part, setPart] = useState(() => partOf(new Date().getHours()));
  useEffect(() => {
    const check = () => setPart(partOf(new Date().getHours()));
    const t = setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check); };
  }, []);
  const [hello, line1, line2] = TEXT[part];
  const all = ready && total > 0 && done >= total;
  return <section className={`banner sky-${part}`}>
    <i className="orb" aria-hidden="true" />
    <span className="rider"><img src={rider} alt="Milk delivery rider on a scooter" /></span>
    <div className="banner-text"><small>{hello}</small><h1>{line1}<br /><em>{line2}</em></h1>
      <p>{!ready ? 'Loading today…' : all ? `All ${total} marked today ✓` : `${done} of ${total} marked today`}</p>
      <span className="day-bar" aria-hidden="true"><b style={{ width: `${ready && total ? Math.round(done / total * 100) : 0}%` }} /></span>
      <button className="cta" onClick={onOpen}>{all ? 'VIEW REGISTER' : 'DELIVER NOW'}</button></div>
  </section>;
}
