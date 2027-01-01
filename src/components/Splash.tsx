import rider from '../assets/rider-cut.webp';
import Wordmark from './Wordmark';

/** Opening screen: only the bike riding through and the shop name, nothing around them. */
export default function Splash() {
  return <div className="splash" role="status">
    <span className="sp-ride"><img src={rider} alt="" /></span>
    <h1><Wordmark /></h1>
    <p>Fresh Milk Delivered Daily</p>
  </div>;
}
