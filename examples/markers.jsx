// The map fills its parent element, so give the parent a height.
import {useMemo, useState} from 'react';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/react';
import {points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
const dot = '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.5" fill="{{color}}" stroke="#fff" stroke-width="1.5"/></svg>';
const pin = '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';

const colors = ['#d6453d', '#2f7fd1', '#2e9d5b', '#8a4fd3', '#e08a1e'];
const places = Array.from({length: 50000}, (_, i) => {
  const r = Math.sqrt(Math.random()) * 0.35, a = Math.random() * 2 * Math.PI;
  return {lngLat: [NYC[0] + r * Math.cos(a) * 1.3, NYC[1] + r * Math.sin(a)], props: {color: colors[i % 5]}};
});
const some = places.slice(0, 500);
const pointsOf = list => points(list, {lngLat: p => p.lngLat, properties: p => p.props});
const always = {'icon-image': 'dot', 'icon-allow-overlap': true, 'icon-ignore-placement': true};
const layers = [
  {id: 'dots', type: 'symbol', source: 'rest', layout: always},
  // Dots below zoom 12, pins from zoom 12.
  {id: 'dots-below-pins', type: 'symbol', source: 'some', maxzoom: 12, layout: always},
  // Pins hide when they would overlap.
  {id: 'pins', type: 'symbol', source: 'some', minzoom: 12, layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'}},
];

export default function Markers() {
  const [selected, setSelected] = useState(null);
  const images = useMemo(() => ({dot, pin}), []);
  // Keep the same object between renders, or the map loads the data again.
  const data = useMemo(() => ({rest: pointsOf(places.slice(500)), some: pointsOf(some)}), []);

  return (
    <MapJr mapStyle={style} initialView={{center: NYC, zoom: 11.4}} images={images} data={data} layers={layers}
      interactiveLayers={['pins', 'dots-below-pins', 'dots']} onClick={e => setSelected(e.features[0] ?? null)}>
      {selected && (
        <MapOverlay lngLat={selected.geometry.coordinates} offset={[0, selected.layer.id === 'pins' ? -30 : -6]} popup onClose={() => setSelected(null)}>
          Marker at {selected.geometry.coordinates.map(v => v.toFixed(3)).join(', ')}
        </MapOverlay>
      )}
    </MapJr>
  );
}
