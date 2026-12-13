import { useEffect, useState } from 'react';
import MilkArt from './MilkArt';

const files = import.meta.glob('../assets/brands/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const CHANGE_EVERY_MS = 2500;

/** All pictures of a brand: "<brand>.webp" first, then "<brand>-2.webp", "<brand>-3.webp", ... */
function photosOf(brand: string) {
  const slug = brand.toLowerCase().replace(/\s+/g, '-');
  const number = (path: string) => Number(path.match(/-(\d+)\.webp$/)?.[1] || 1);
  return Object.keys(files)
    .filter(path => new RegExp(`/${slug}(-\\d+)?\\.webp$`).test(path))
    .sort((a, b) => number(a) - number(b))
    .map(path => files[path]);
}

/** Shows a brand's packet pictures one after another; a drawn bottle for brands without pictures. */
export default function BrandImage({ brand }: { brand: string }) {
  const photos = photosOf(brand);
  const [step, setStep] = useState(0);
  const [loaded, setLoaded] = useState<string[]>([]);
  // A failed picture also counts, so the skeleton never stays for ever.
  const done = (src: string) => setLoaded(list => (list.includes(src) ? list : [...list, src]));
  useEffect(() => {
    if (photos.length < 2) return;
    const timer = setInterval(() => setStep(s => s + 1), CHANGE_EVERY_MS);
    return () => clearInterval(timer);
  }, [photos.length]);
  if (!photos.length) return <MilkArt brand={brand} size={52} />;
  // All pictures stay loaded, so changing them never flashes an empty box.
  const current = step % photos.length;
  return <span className={'brand-photo' + (loaded.includes(photos[current]) ? '' : ' skeleton')}>{photos.map((src, i) =>
    <img key={src} src={src} alt="" className={i === current ? 'on' : ''} onLoad={() => done(src)} onError={() => done(src)} ref={img => { if (img?.complete && img.naturalWidth) done(src); }} />)}</span>;
}
