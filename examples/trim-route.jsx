// The map fills its parent element, so give the parent a height.
import {useMemo, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const route = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-74.0134, 40.7033], [-74.0105, 40.7048], [-74.0079, 40.7061], [-74.0062, 40.7092], [-74.0041, 40.7119], [-74.0012, 40.7131], [-73.9985, 40.7108], [-73.9969, 40.7061]]}};
const data = {route};
const initialView = {center: [-74.0052, 40.7082], zoom: 13.6};

export default function TrimRoute() {
  const [progress, setProgress] = useState(1);
  // `line-progress` is 0 at the start of the line and 1 at its end. The line is transparent after `progress`.
  const layers = useMemo(() => [{
    id: 'route',
    type: 'line',
    source: 'route',
    layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-width': 6, 'line-gradient': ['step', ['line-progress'], '#3887be', progress, 'rgba(0, 0, 0, 0)']},
  }], [progress]);
  return (
    <>
      <MapJr mapStyle={style} initialView={initialView} data={data} layers={layers} attribution={{compact: true}} />
      <input type="range" min="0" max="1" step="0.01" aria-label="Progress" value={progress} onChange={e => setProgress(Number(e.target.value))} />
    </>
  );
}
