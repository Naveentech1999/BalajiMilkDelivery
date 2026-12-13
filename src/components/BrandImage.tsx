import MilkArt from './MilkArt';
import amul from '../assets/brands/amul.webp';
import heritage from '../assets/brands/heritage.webp';
import jersey from '../assets/brands/jersey.webp';
import motherDairy from '../assets/brands/mother-dairy.webp';
import nandini from '../assets/brands/nandini.webp';
import vijaya from '../assets/brands/vijaya.webp';

const PHOTOS: Record<string, string> = { Heritage: heritage, Vijaya: vijaya, Amul: amul, Jersey: jersey, Nandini: nandini, 'Mother Dairy': motherDairy };

/** Packet photo for known brands; a drawn bottle for any other brand. */
export default function BrandImage({ brand }: { brand: string }) {
  return PHOTOS[brand] ? <img className="brand-photo" src={PHOTOS[brand]} alt="" /> : <MilkArt brand={brand} size={52} />;
}
