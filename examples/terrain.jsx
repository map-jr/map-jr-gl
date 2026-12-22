import {useRef, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

export default function Terrain() {
  const map = useRef(null);
  const [relief, setRelief] = useState({source: 'terrarium', exaggeration: 1.5});
  const [unit, setUnit] = useState('m');
  const [meters, setMeters] = useState(null);
  const height = Math.round(unit === 'm' ? meters : meters * 3.28084);

  return (
    <>
      <div style={{height: 500}}>
        <MapJr
          ref={map}
          mapStyle="https://styles.map-jr.org/1/elevation.json"
          initialView={{center: [7.6586, 45.9763], zoom: 12.4, pitch: 60, bearing: 25}}
          terrain={relief}
          globalState={{'elevation-unit': unit}}
          controls={[
            navigation(),
            terrain({source: 'terrarium', exaggeration: 1.5, onTerrainChange: setRelief}),
          ]}
          attribution={{compact: true}}
          onClick={async event => setMeters(await map.current.queryElevation(event.lngLat))}
        />
      </div>
      <button onClick={() => setUnit(unit === 'm' ? 'ft' : 'm')}>{unit === 'm' ? 'Show feet' : 'Show meters'}</button>
      <p>{meters === null ? 'Click the map to read a height.' : `Height: ${height} ${unit}`}</p>
    </>
  );
}
