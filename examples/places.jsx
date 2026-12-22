// The map fills its parent element, so give the parent a height.
import {useMemo, useState} from 'react';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/react';
import {points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

const colors = {museum: '#8a4fd3', park: '#2e9d5b'};
const places = [
  {name: 'The Met', kind: 'museum', lngLat: [-73.9632, 40.7794]},
  {name: 'MoMA', kind: 'museum', lngLat: [-73.9776, 40.7614]},
  {name: 'Whitney Museum', kind: 'museum', lngLat: [-74.0089, 40.7396]},
  {name: 'Central Park', kind: 'park', lngLat: [-73.9712, 40.7747]},
  {name: 'Bryant Park', kind: 'park', lngLat: [-73.9832, 40.7536]},
  {name: 'Battery Park', kind: 'park', lngLat: [-74.0165, 40.7033]},
];
const toPoints = list => points(list, {
  lngLat: place => place.lngLat,
  properties: ({name, kind}) => ({name, kind, color: colors[kind]}),
});

const pin = '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
const layers = [
  {
    id: 'pins', type: 'symbol', source: 'places',
    layout: {'icon-image': 'pin', 'icon-anchor': 'bottom', 'icon-allow-overlap': true, 'icon-ignore-placement': true},
  },
  {
    id: 'names', type: 'symbol', source: 'places',
    layout: {'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, 0.3]},
    paint: {'text-halo-color': '#fff', 'text-halo-width': 1.5},
  },
];

export default function Places() {
  const [museumsOnly, setMuseumsOnly] = useState(false);
  const [selected, setSelected] = useState(null);
  const data = useMemo(() => ({
    places: toPoints(museumsOnly ? places.filter(place => place.kind === 'museum') : places),
  }), [museumsOnly]);

  function toggle() {
    setMuseumsOnly(!museumsOnly);
    setSelected(null);
  }

  return <>
    <MapJr mapStyle={style} initialView={{center: [-73.985, 40.742], zoom: 11.4}} attribution={{compact: true}}
      images={{pin}} data={data} layers={layers} interactiveLayers={['pins']} onClick={event => setSelected(event.features[0] ?? null)}>
      {selected && (
        <MapOverlay lngLat={selected.geometry.coordinates} popup anchor="bottom" offset={[0, -31]} onClose={() => setSelected(null)}>
          {selected.properties.name} ({selected.properties.kind})
        </MapOverlay>
      )}
    </MapJr>
    <button onClick={toggle}>{museumsOnly ? 'Show all places' : 'Show only museums'}</button>
  </>;
}
