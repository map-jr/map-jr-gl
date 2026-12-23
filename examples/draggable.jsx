import {useState} from 'react';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];

export default function Draggable() {
  const [position, setPosition] = useState(NYC);
  const [moving, setMoving] = useState(false);

  function move(lngLat, dragging) {
    setPosition(lngLat);
    setMoving(dragging);
  }

  return (
    <>
      <div style={{height: 400}}>
        <MapJr mapStyle={style} initialView={{center: NYC, zoom: 14}} attribution={{compact: true}}>
          <MapOverlay lngLat={position} anchor="bottom" color="#d6453d" draggable onDrag={p => move(p, true)} onDragEnd={p => move(p, false)} />
        </MapJr>
      </div>
      <p>{moving ? 'Moving:' : 'Drag the pin. It is at'} {position[0].toFixed(5)}, {position[1].toFixed(5)}</p>
    </>
  );
}
