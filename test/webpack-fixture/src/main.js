import {createMap} from '@map-jr/map-jr-gl';

const text = id => value => { document.getElementById(id).textContent = value; };
const map = createMap('map', {
    style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#dde6ee'}}]},
    initialView: {center: [15, 40], zoom: 2},
    data: {place: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [15, 40]}}},
    layers: [{id: 'place', type: 'circle', source: 'place', paint: {'circle-radius': 8}}],
});
map.state.subscribe(s => s.idle, async idle => {
    if (!idle) return;
    text('state')('loaded');
    text('dots')(String((await map.queryFeatures([15, 40], {layers: ['place']})).length));
});
