import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const earthquakes = 'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';

// The layer and the legend read the same list: each color starts at a magnitude.
const steps = [
  {from: 0, color: '#f6c85f'},
  {from: 2, color: '#ee8a3c'},
  {from: 4, color: '#d6453d'},
  {from: 6, color: '#7a1733'},
];
const layer = {
  id: 'earthquakes',
  type: 'circle',
  source: 'earthquakes',
  filter: ['>=', ['get', 'mag'], ['global-state', 'minimum']],
  paint: {
    'circle-color': ['step', ['get', 'mag'], steps[0].color, ...steps.slice(1).flatMap(step => [step.from, step.color])],
    'circle-radius': 5,
    'circle-stroke-color': '#fff',
    'circle-stroke-width': 1,
  },
};

const data = {earthquakes};

export default function FilterSlider() {
  const [minimum, setMinimum] = useState(0);
  return (
    <>
      <div style={{height: 400}}>
        <MapJr mapStyle={style} initialView={{center: [-103.6, 40.7], zoom: 3}} data={data} layers={[layer]} globalState={{minimum}}
          attribution={{compact: true}} />
      </div>
      <label>
        Smallest magnitude <input type="range" min="0" max="7" step="0.5" value={minimum} onChange={e => setMinimum(Number(e.target.value))} />
      </label>
      <p>
        {steps.map(({from, color}) => <span key={from}><span style={{color}}> ● </span>from {from}</span>)}
      </p>
    </>
  );
}
