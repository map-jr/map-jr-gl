import {MapJr} from '@map-jr/map-jr-gl/react';

export default function CityMap() {
  return (
    <div style={{height: 400}}>
      <MapJr mapStyle="https://styles.map-jr.org/1/elevation-zero.json" initialView={{center: [-74.0065, 40.7085], zoom: 13.6}} />
    </div>
  );
}
