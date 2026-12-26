// A GeoJSON source on a map with addProjection(): the workers load the file map-jr-gl-worker-crs.js, which runs as a
// classic script, and the script of importScriptInWorkers is a module (#5321).
import {addProjection, createMap, importScriptInWorkers} from '@map-jr/map-jr-gl';

const R = 6378137 * Math.PI / 180, text = id => value => { document.getElementById(id).textContent = value; };
const plate = {forward: ([lng, lat]) => [lng * R, lat * R], inverse: ([x, y]) => [x / R, y / R]};
const script = new Blob([`
  const R = ${R};
  self.setProjectionHandler(() => ({forward: ([lng, lat]) => [lng * R, lat * R], inverse: ([x, y]) => [x / R, y / R]}));
  export {};
`], {type: 'text/javascript'});
await importScriptInWorkers(URL.createObjectURL(script));
addProjection({name: 'custom:plate', definition: 'plate', projection: plate, tileMatrixSet: {origin: [-180 * R, 180 * R], extentAtZoom0: 360 * R}});
const map = createMap('map', {
    style: {version: 8, projection: {type: 'custom:plate'}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#dde6ee'}}]},
    initialView: {center: [15, 40], zoom: 2},
    data: {place: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [15, 40]}}},
    layers: [{id: 'place', type: 'circle', source: 'place', paint: {'circle-radius': 8}}],
});
map.state.subscribe(s => s.idle, async idle => {
    if (!idle) return;
    text('state')('loaded');
    // (A query at the place of the point: a source that is cut in Mercator has it elsewhere.)
    text('dots')(String((await map.queryFeatures(map.project([15, 40]), {layers: ['place']})).length));
});
