import {useRef, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation, scale, fullscreen} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];

export default function Basic() {
  const map = useRef(null);
  const [renderer, setRenderer] = useState(null);
  return <>
    <div style={{height: 400}}>
      <MapJr
        ref={map}
        mapStyle={style}
        initialView={{center: NYC, zoom: 13.6}}
        controls={[navigation(), scale({position: 'bottom-left'}), fullscreen({position: 'top-left'})]}
        attribution={{compact: true}}
        onLoad={() => setRenderer(map.current.state.get().renderer)}
      />
    </div>
    <p>{renderer ? `${renderer} rendering` : 'Starting'}</p>
  </>;
}
