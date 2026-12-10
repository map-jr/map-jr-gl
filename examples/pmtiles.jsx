// The map fills its parent element, so give the parent a height.
import {useRef, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const boundaryFile = 'https://styles.map-jr.org/data/natural-earth-5.1.2.pmtiles';

// Additions to the style: a PMTiles file on a usual file host. The map reads the tiles that it needs with HTTP
// range requests.
const boundaries = {
  sources: {
    admin: {type: 'vector', url: 'pmtiles://' + boundaryFile},
  },
  layers: [
    {id: 'states', type: 'line', source: 'admin', 'source-layer': 'states', minzoom: 3,
      paint: {'line-color': '#7c66dc', 'line-width': 0.6, 'line-opacity': 0.6}},
    {id: 'countries', type: 'line', source: 'admin', 'source-layer': 'countries',
      paint: {'line-color': '#5746af', 'line-width': 2}},
  ],
};

// The legend is in a corner of the map. It takes no pointer events, so a click on it reaches the map.
const legend = {position: 'absolute', top: '8px', left: '8px', zIndex: 1, pointerEvents: 'none', display: 'flex', flexDirection: 'column', padding: '7px 10px', borderRadius: '8px', background: '#fffe', color: '#222', font: '12px/1.5 system-ui,sans-serif', boxShadow: '0 1px 4px #0003'};
const line = border => ({display: 'inline-block', width: '22px', marginRight: '7px', verticalAlign: 'middle', borderTop: border});

export default function Boundaries() {
  const map = useRef(null);
  const [names, setNames] = useState('Click to list the country and the state or province');

  async function ask(event) {
    const features = await map.current.querySource('admin', event.lngLat);
    setNames(features.map(f => f.properties.name).filter(Boolean).join(' · ') || 'Nothing here');
  }

  return <>
    <MapJr ref={map} mapStyle={style} {...boundaries} initialView={{center: [-98, 39], zoom: 3.2}} attribution={{compact: true}} onClick={ask}>
      <div style={legend}>
        <b>From one PMTiles file</b>
        <div><span style={line('2px solid #5746af')}></span>Country borders</div>
        <div><span style={line('1px solid #7c66dc')}></span>States and provinces (from zoom 3)</div>
        <small>The base map below them is a usual tile source.</small>
      </div>
    </MapJr>
    <p>{names}</p>
  </>;
}
