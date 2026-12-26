import {useRef} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

export default function PrintMap() {
  const map = useRef(null);

  async function save() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await map.current.toBlob());
    link.download = 'map.png';
    link.click();
  }

  return (
    <>
      <div style={{height: 500}}>
        <MapJr ref={map} mapStyle="https://styles.map-jr.org/1/elevation-zero.json" initialView={{center: [7.45, 46.948], zoom: 13}} />
      </div>
      <button onClick={() => window.print()}>Print</button>
      <button onClick={save}>Save as an image</button>
      <style>{'@media print { button { display: none; } }'}</style>
    </>
  );
}
