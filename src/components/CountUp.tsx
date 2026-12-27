import { useEffect, useRef, useState } from 'react';

/** A number that runs from its last value to the new one, so changes are seen as they happen. */
export default function CountUp({ value, format = String }: { value: number; format?: (n: number) => string }) {
  const [shown, setShown] = useState(0), at = useRef(0);
  useEffect(() => {
    const from = at.current;
    if (from === value) return;
    const finish = () => { at.current = value; setShown(value); };
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { finish(); return; }
    const start = performance.now(); let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 700));
      if (t >= 1) { finish(); return; }
      at.current = from + (value - from) * (1 - (1 - t) ** 3);
      setShown(Math.round(at.current));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    const safety = setTimeout(finish, 900); // the right figure always shows, even if frames stop
    return () => { cancelAnimationFrame(frame); clearTimeout(safety); };
  }, [value]);
  return <>{format(shown)}</>;
}
