// The map fills its parent element, so give the parent a height.
import {useMemo, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const layers = [{id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 10, 'circle-color': '#d6453d', 'circle-stroke-width': 3, 'circle-stroke-color': '#fff'}}];
// The user can drag the features of this layer. A press on the dot does not pan the map.
const interactiveLayers = [{layer: 'dot', draggable: true}];

export default function DragFeature() {
  const [position, setPosition] = useState([-74.0065, 40.7085]);
  const [dragging, setDragging] = useState(false);
  const data = useMemo(() => ({dot: {type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: position}}}), [position]);

  // The map does not move the dot: the new position goes into `data`.
  function drag(event) {
    setPosition(event.lngLat);
    setDragging(event.phase !== 'end');
  }

  return (
    <MapJr
      mapStyle={style} initialView={{center: position, zoom: 14}} attribution={{compact: true}}
      data={data} layers={layers} interactiveLayers={interactiveLayers} onFeatureDrag={drag}
    >
      <p className="note">{dragging ? 'Moving' : 'Drag the dot.'} It is at {position[0].toFixed(5)}, {position[1].toFixed(5)}</p>
    </MapJr>
  );
}
