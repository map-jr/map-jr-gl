// Needs <div id="map" style="height: 400px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});

// Runs each time the zoom changes.
map.state.subscribe(state => state.view.zoom, zoom => console.log(zoom));
