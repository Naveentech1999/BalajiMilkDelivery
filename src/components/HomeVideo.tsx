import { useEffect, useRef } from 'react';
import type { Part } from '../lib/daypart';

const videos = import.meta.glob('../assets/ride-*.mp4', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const pictures = import.meta.glob('../assets/ride-*.webp', { eager: true, import: 'default' }) as Record<string, string>;
/** The cartoon delivery video of one part of the day and its first picture. Only that one is downloaded. */
export const rideOf = (part: Part) => ({ video: videos[`../assets/ride-${part}.mp4`], first: pictures[`../assets/ride-${part}.webp`] });

const LEAVES_AT = 5.8; // seconds: the rider has given the milk and is riding away
const HOLD = 3000; // the shop name stays this long on the last picture

/** Plays the ride once each time its slide is shown, says when the shop name should show and when it is over. */
export default function HomeVideo({ part, active, onName, onDone, onFail }: { part: Part; active: boolean; onName: (show: boolean) => void; onDone: () => void; onFail: () => void }) {
  const { video, first } = rideOf(part), ref = useRef<HTMLVideoElement>(null), over = useRef(onDone);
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
  }, [active, onName, video]);
  return <video ref={ref} className="ride-video" src={video} poster={first} muted playsInline preload="auto" aria-hidden="true" onError={onFail} />;
}
