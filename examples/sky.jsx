// The map fills its parent element, so give the parent a height.
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/openfreemap-liberty.json';
// The light shades the sides of the 3D buildings. Its position is [distance, azimuth, polar angle], and a polar angle
// near 90 puts the sun near the horizon.
const times = {
  day: {
    sky: {'sky-color': '#5ea4f0', 'horizon-color': '#d8ecff', 'sky-horizon-blend': 0.6},
    light: {anchor: 'map', position: [1.15, 210, 30], color: '#ffffff', intensity: 0.5},
  },
  dusk: {
    sky: {'sky-color': '#2b2d5c', 'horizon-color': '#f59a5b', 'sky-horizon-blend': 0.8},
    light: {anchor: 'map', position: [1.15, 270, 80], color: '#ffb47a', intensity: 0.35},
  },
  // At night the sky-color is transparent, so the space-color and the stars of star-intensity show through the sky
  // above the horizon.
  night: {
    sky: {'sky-color': 'rgba(0, 0, 0, 0)', 'horizon-color': '#26335c', 'sky-horizon-blend': 0.5, 'space-color': '#070b1c', 'star-intensity': 0.8},
    light: {anchor: 'map', position: [1.15, 30, 50], color: '#9fb2e6', intensity: 0.15},
  },
};
const initialView = {center: [-74.013, 40.706], zoom: 15.5, pitch: 75, bearing: 30};
const controls = [navigation()];

export default function Sky() {
  const [time, setTime] = useState('day');
  // The props sky and light take the place of the sky and the light of the
  // style. A change does not load the style again.
  return (
    <MapJr
      mapStyle={style}
      sky={times[time].sky}
      light={times[time].light}
      initialView={initialView}
      maxPitch={85}
      controls={controls}
      attribution={{compact: true}}
    >
      <select aria-label="Time of day" value={time} onChange={e => setTime(e.target.value)}>
        {Object.keys(times).map(name => (
          <option key={name}>{name}</option>
        ))}
      </select>
    </MapJr>
  );
}
