// The map fills its parent element, so give the parent a height.
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import {MapboxOverlay} from '@deck.gl/mapbox';
import {ArcLayer} from '@deck.gl/layers';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const initialView = {center: [-74, 40.715], zoom: 11.8, pitch: 50};
const office = [-74.0105, 40.7075];
const trips = [
  {from: [-73.9857, 40.7484], riders: 9},
  {from: [-73.9897, 40.6925], riders: 6},
  {from: [-74.0324, 40.7196], riders: 4},
  {from: [-73.957, 40.7143], riders: 3},
];

function createPlugins() {
  const overlay = new MapboxOverlay({
    layers: [
      new ArcLayer({
        id: 'trips',
        data: trips,
        getSourcePosition: trip => trip.from,
        getTargetPosition: office,
        getSourceColor: [47, 127, 209],
        getTargetColor: [214, 69, 61],
        getWidth: trip => trip.riders,
      }),
    ],
  });
  return [plugin(overlay)];
}

export default function Trips() {
  // The state keeps the same plugin for every render.
  const [plugins] = useState(createPlugins);
  return (
    <MapJr
      mapStyle={style}
      initialView={initialView}
      attribution={{compact: true}}
      plugins={plugins}
    />
  );
}
