import Bike from './Bike';
import Wordmark from './Wordmark';

/** Opening screen: only the bike riding in, the road under it and the shop name. */
export default function Splash() {
  return <div className="splash" role="status">
    <div className="sp-ride"><Bike /><i className="sp-road" /></div>
    <h1><Wordmark /></h1>
    <p>Fresh Milk Delivered</p>
  </div>;
}
