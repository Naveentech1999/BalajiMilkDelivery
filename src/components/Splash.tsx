import rider from '../assets/rider-ride.mp4';
import Wordmark from './Wordmark';
export default function Splash() {
  return <div className="splash" role="status">
    {/* plays once: the clip itself rides in from the left and out to the right */}
    <video src={rider} autoPlay muted playsInline />
    <h1><Wordmark /></h1>
    <p>Fresh milk, delivered daily</p>
  </div>;
}
