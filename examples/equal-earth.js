// The module script of a page that has <div id="map" style="height: 500px"></div>. A line of text below the map names
// the projection.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);

const map = createMap(container, {
  style,
  // Equal Earth turns into Mercator between zoom 4 and 8. A style moves that range with an interpolate expression of
  // the zoom between 'equal-earth' and 'mercator'.
  projection: {type: 'equal-earth'},
  initialView: {center: [10, 30], zoom: 1},
  controls: [navigation()],
  attribution: {compact: true},
});

map.listen('projectiontransition', e => { readout.textContent = `Projection: ${e.newProjection}`; });
readout.textContent = 'Projection: equal-earth';
