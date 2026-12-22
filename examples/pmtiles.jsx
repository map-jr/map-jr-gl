// The map fills its parent element, so give the parent a height.
import {useRef, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const sources = {admin: {type: 'vector', url: 'https://styles.map-jr.org/data/natural-earth-5.1.2.pmtiles'}};
const layers = [
  {id: 'states', type: 'line', source: 'admin', 'source-layer': 'states', minzoom: 3,
    paint: {'line-color': '#7c66dc', 'line-width': 0.6}},
  {id: 'countries', type: 'line', source: 'admin', 'source-layer': 'countries',
    paint: {'line-color': '#5746af', 'line-width': 2}},
];
const initialView = {center: [-98, 39], zoom: 3.2};

export default function Boundaries() {
  const map = useRef(null);
  const [names, setNames] = useState('');

  async function showNames(event) {
    const features = await map.current.querySource('admin', event.lngLat);
    setNames(features.map(f => f.properties.name).join(', '));
  }

  return (
    <>
      <MapJr
        ref={map}
        mapStyle={style}
        initialView={initialView}
        sources={sources}
        layers={layers}
        attribution={{compact: true}}
        onClick={showNames}
      />
      <p>{names || 'Click the map to see the country and the state.'}</p>
    </>
  );
}
