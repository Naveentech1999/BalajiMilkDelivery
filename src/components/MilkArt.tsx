import type { MilkProduct } from '../lib/types';
const COLORS: Record<string, string> = { Heritage: '#2f7d46', Vijaya: '#2b6cb0', Amul: '#c2413b', Jersey: '#d98a1f', Nandini: '#7a4ea3' };

/** Original bottle / pouch drawings; the colour tells brands apart. */
export default function MilkArt({ brand, unit = 'litre', size = 64 }: { brand: string; unit?: MilkProduct['unit']; size?: number }) {
  const c = COLORS[brand] || '#5b7f2e';
  return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <ellipse cx="32" cy="59" rx="18" ry="3.5" fill="#1d2b16" opacity=".12" />
    {unit === 'packet' ? <>
      <path d="M15 11l5 3 6-3 6 3 6-3 6 3 5-3-2 46q-15 4-30 0z" fill="#fff" stroke="#cfd8c4" strokeWidth="1.5" />
      <path d="M16.3 29h31.400l-.8 19q-15 3.500-29.800 0z" fill={c} />
      <path d="M32 33c-4 5-6 7-6 10a6 6 0 0012 0c0-3-2-5-6-10z" fill="#fff" />
    </> : <>
      <rect x="25" y="5" width="14" height="9" rx="2.500" fill={c} />
      <path d="M26 14h12v6q9 6 9 14v19q0 5-5 5H22q-5 0-5-5V34q0-8 9-14z" fill="#fff" stroke="#cfd8c4" strokeWidth="1.5" />
      <rect x="17.700" y="33" width="28.600" height="17" fill={c} />
      <path d="M32 35c-3.500 4.500-5 6-5 8.500a5 5 0 0010 0c0-2.500-1.500-4-5-8.500z" fill="#fff" />
    </>}
  </svg>;
}
