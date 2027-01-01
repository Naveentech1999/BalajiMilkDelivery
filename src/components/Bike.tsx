import rider from '../assets/rider-cut.webp';

const Wheel = ({ at }: { at: string }) => <svg className={`wheel ${at}`} viewBox="-20 -20 40 40" aria-hidden="true"><g><circle r="15" fill="none" stroke="#c7cfbf" strokeWidth="2" strokeDasharray="16 7.5" /><path d="M-14 0H14M0-14V14" stroke="#aab4a0" strokeWidth="2" /><circle r="4.5" fill="#e6ebdf" /></g></svg>;

/** The shop's rider, cut out of his picture, with wheels that turn. */
export default function Bike() {
  return <span className="bike"><img src={rider} alt="Milk delivery rider on a green scooter" /><Wheel at="rear" /><Wheel at="front" /></span>;
}
