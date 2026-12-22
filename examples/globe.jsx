import {useRef} from 'react';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/react';
import {globe, navigation} from '@map-jr/map-jr-gl/controls';

const cities = [
  {name: 'New York', center: [-74.0, 40.7]},
  {name: 'Nairobi', center: [36.8, -1.3]},
  {name: 'Tokyo', center: [139.7, 35.7]},
];
const projection = {type: 'globe'};
const sky = {'space-color': '#010b19', 'star-intensity': 0.6};
const controls = [navigation(), globe()];

export default function Globe() {
  const map = useRef(null);
  return (
    <>
      <div style={{height: 500}}>
        <MapJr
          ref={map}
          mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
          initialView={{center: [10, 30], zoom: 1.5}}
          projection={projection}
          sky={sky}
          controls={controls}
          attribution={{compact: true}}
        >
          {cities.map(city => <MapOverlay key={city.name} lngLat={city.center} anchor="bottom" />)}
        </MapJr>
      </div>
      {cities.map(city => (
        <button key={city.name} onClick={() => map.current.moveTo({center: city.center, duration: 2000})}>{city.name}</button>
      ))}
    </>
  );
}
