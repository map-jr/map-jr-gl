// The map fills its parent element, so give the parent a height.
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];
const initialView = {center: [10, 30], zoom: 1};
const controls = [navigation()];

export default function EqualEarth() {
  const [projection, setProjection] = useState('equal-earth');
  // Equal Earth and equirectangular turn into Mercator between zoom 4 and 8,
  // and the globe between zoom 11 and 12.
  return (
    <MapJr
      mapStyle={style}
      projection={{type: projection}}
      initialView={initialView}
      controls={controls}
      attribution={{compact: true}}
    >
      <select
        aria-label="Projection"
        value={projection}
        onChange={e => setProjection(e.target.value)}
      >
        {projections.map(name => (
          <option key={name}>{name}</option>
        ))}
      </select>
    </MapJr>
  );
}
