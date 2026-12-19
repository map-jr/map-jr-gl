// The map fills its parent element, so give the parent a height.
import {useMemo, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const layers = [{id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 10, 'circle-color': '#d6453d', 'circle-stroke-width': 3, 'circle-stroke-color': '#fff'}}];
const interactiveLayers = ['dot'];

export default function DragFeature() {
  const [position, setPosition] = useState([-74.0065, 40.7085]);
  const [dragging, setDragging] = useState(false);
  const data = useMemo(() => ({dot: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: position}}}), [position]);

  // A press on the dot takes the gesture: with preventDefault(), the map does not pan. The map waits for `features` before it starts a drag.
  function press(event) {
    if (!event.features.length) return;
    event.preventDefault();
    setDragging(true);
  }
  const move = event => { if (dragging) setPosition(event.lngLat); };
  const release = () => setDragging(false);

  return (
    <MapJr
      mapStyle={style} initialView={{center: position, zoom: 14}} attribution={{compact: true}}
      data={data} layers={layers} interactiveLayers={interactiveLayers}
      onMousedown={press} onTouchstart={press} onMousemove={move} onTouchmove={move}
      onMouseup={release} onTouchend={release} onTouchcancel={release}
    >
      <p className="note">{dragging ? 'Moving' : 'Drag the dot.'} It is at {position[0].toFixed(5)}, {position[1].toFixed(5)}</p>
    </MapJr>
  );
}
