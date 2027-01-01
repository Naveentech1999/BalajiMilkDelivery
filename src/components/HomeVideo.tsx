import { useEffect, useRef } from 'react';
import first from '../assets/ride-first.webp';

const files = import.meta.glob('../assets/ride.mp4', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** The real delivery video, once src/assets/ride.mp4 is in the app. */
export const rideVideo: string | undefined = Object.values(files)[0];

const LEAVES_AT = 9.3; // seconds: the rider has given the milk and is riding away
const HOLD = 3000; // the shop name stays this long on the last picture

/** Plays the ride once each time its slide is shown, says when the shop name should show and when it is over. */
export default function HomeVideo({ src, active, onName, onDone, onFail }: { src: string; active: boolean; onName: (show: boolean) => void; onDone: () => void; onFail: () => void }) {
  const ref = useRef<HTMLVideoElement>(null), over = useRef(onDone);
  over.current = onDone;
  useEffect(() => {
    const v = ref.current!;
    if (!active) { v.pause(); return; }
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let wait = 0, gone = false;
    const finish = () => { onName(true); clearTimeout(wait); wait = window.setTimeout(() => over.current(), HOLD); };
    // Battery saver can stop the video from playing: then the picture and the name are shown instead.
    const play = () => { if (!still && !document.hidden && !v.ended) v.play().catch(e => { if (!gone && (e as Error).name === 'NotAllowedError') finish(); }); };
    const time = () => onName(still || v.currentTime >= LEAVES_AT);
    const seen = () => (document.hidden ? v.pause() : play());
    v.muted = true; v.currentTime = 0; onName(still);
    v.addEventListener('timeupdate', time);
    v.addEventListener('ended', finish);
    document.addEventListener('visibilitychange', seen);
    play();
    return () => { gone = true; clearTimeout(wait); v.removeEventListener('timeupdate', time); v.removeEventListener('ended', finish); document.removeEventListener('visibilitychange', seen); };
  }, [active, onName]);
  return <video ref={ref} className="ride-video" src={src} poster={first} muted playsInline preload="auto" aria-hidden="true" onError={onFail} />;
}
