import { dateKey } from './format';

export type Scene = 'fireworks' | 'kite' | 'flag' | 'lamp' | 'colour' | 'moon' | 'garland' | 'pot' | 'rakhi' | 'tree';
/** hi: big line on the day, eve: big line the day before, note: small line on the day. */
export interface Festival { name: string; hi: string; eve: string; note: string; scene: Scene }
const f = (name: string, scene: Scene, note: string, hi = `Happy ${name}`): Festival => ({ name, hi, eve: `${name} tomorrow`, note, scene });

/** Same date every year. */
const EVERY_YEAR: Record<string, (year: number) => Festival> = {
  '01-01': y => ({ name: `New Year ${y}`, hi: `Happy New Year ${y}`, eve: `Welcome ${y}`, note: 'Health and happiness to every home', scene: 'fireworks' }),
  '01-26': () => f('Republic Day', 'flag', 'Proud to serve every home'),
  '08-15': () => f('Independence Day', 'flag', 'Proud to serve every home'),
  '10-02': () => f('Gandhi Jayanti', 'flag', 'Truth and simple living', 'Gandhi Jayanti'),
  '12-25': () => ({ ...f('Christmas', 'tree', 'Joy and peace to every home', 'Merry Christmas') }),
};
/** Dates that move every year: Telangana Government holiday list for 2027. Add the next year here. */
const BY_DATE: Record<string, Festival> = {
  '2027-01-14': f('Bhogi', 'kite', 'Warmth and new beginnings'),
  '2027-01-15': f('Sankranti', 'kite', 'A sweet harvest to every home'),
  '2027-01-16': f('Kanuma', 'kite', 'Thanks to the cattle who feed us'),
  '2027-03-06': f('Maha Shivaratri', 'lamp', 'Blessings to every home'),
  '2027-03-10': f('Ramzan', 'moon', 'Peace and joy to every home', 'Eid Mubarak'),
  '2027-03-23': f('Holi', 'colour', 'A colourful day to every home'),
  '2027-04-07': f('Ugadi', 'garland', 'A sweet Telugu New Year'),
  '2027-04-15': f('Sri Rama Navami', 'lamp', 'Blessings to every home'),
  '2027-05-17': f('Bakrid', 'moon', 'Peace and joy to every home', 'Eid Mubarak'),
  '2027-08-02': f('Bonalu', 'garland', 'Blessings to every home'),
  '2027-08-13': f('Varalakshmi Vratam', 'lamp', 'Blessings to every home'),
  '2027-08-17': f('Raksha Bandhan', 'rakhi', 'A bond of love and care'),
  '2027-08-26': f('Krishnashtami', 'pot', 'Milk, butter and blessings'),
  '2027-09-04': f('Vinayaka Chavithi', 'garland', 'Good luck to every home'),
  '2027-10-07': f('Bathukamma', 'garland', 'A festival of flowers'),
  '2027-10-09': f('Dasara', 'garland', 'Victory and good fortune'),
  '2027-10-29': f('Diwali', 'lamp', 'Light and joy to every home'),
};
const on = (d: Date): Festival | undefined => BY_DATE[dateKey(d)] || EVERY_YEAR[dateKey(d).slice(5)]?.(d.getFullYear());

/** Today's festival, or tomorrow's with the moment it starts. Nothing on ordinary days. */
export function festivalNow(now = new Date()): { festival: Festival; startsAt?: number } | undefined {
  const today = on(now);
  if (today) return { festival: today };
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), eve = on(next);
  return eve && { festival: eve, startsAt: next.getTime() };
}
