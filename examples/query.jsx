import {useRef, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

export default function Query() {
  // The ref has the methods of the map.
  const map = useRef(null);
  const clicks = useRef(0);
  const [answer, setAnswer] = useState('Click the map to list what is there.');

  async function query(event) {
    const click = ++clicks.current;
    const features = await map.current.queryFeatures(event.point, {radius: 8});
    if (click !== clicks.current) return; // a newer click is waiting for its answer
    const list = features.map(f => `${f.sourceLayer} ${f.properties.name ?? ''}`.trim()).join(', ');
    setAnswer(`${features.length} features within 8 pixels: ${list}`);
  }

  return (
    <>
      <div style={{height: 500}}>
        <MapJr
          ref={map}
          mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
          initialView={{center: [-74.0065, 40.7085], zoom: 16.2}}
          cursor="crosshair"
          onClick={query}
        />
      </div>
      <p>{answer}</p>
    </>
  );
}
