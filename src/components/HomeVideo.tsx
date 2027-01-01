import { useEffect, useRef } from 'react';
import first from '../assets/ride-first.webp';

const files = import.meta.glob('../assets/ride.mp4', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** The real delivery video, once src/assets/ride.mp4 is in the app. */
export const rideVideo: string | undefined = Object.values(files)[0];

const LEAVES_AT = 9.3; // seconds: the rider has given the milk and is riding away
const HOLD = 3500; // the shop name stays this long on the last picture before the ride starts again

/** Plays the ride again and again and says when the shop name should show. */
export default function HomeVideo({ src, onName, onFail }: { src: string; onName: (show: boolean) => void; onFail: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current!;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let wait = 0;
    const play = () => { if (!still && !document.hidden && !(v.ended && wait)) v.play().catch(() => onName(true)); };
    const time = () => onName(still || v.currentTime >= LEAVES_AT);
    const end = () => { onName(true); wait = window.setTimeout(() => { wait = 0; v.currentTime = 0; play(); }, HOLD); };
    const seen = () => document.hidden ? v.pause() : play();
    v.muted = true;
    v.addEventListener('timeupdate', time);
    v.addEventListener('ended', end);
    document.addEventListener('visibilitychange', seen);
    if (still) onName(true); else play();
    return () => { clearTimeout(wait); v.removeEventListener('timeupdate', time); v.removeEventListener('ended', end); document.removeEventListener('visibilitychange', seen); };
  }, [onName]);
  return <video ref={ref} className="ride-video" src={src} poster={first} muted playsInline preload="auto" aria-hidden="true" onError={onFail} />;
}
