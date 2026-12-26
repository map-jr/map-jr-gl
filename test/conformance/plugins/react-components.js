// maplibre-react-components: an app with a map, a source, a layer and a marker as React components (#5489).
import React from 'react';
import {createRoot} from 'react-dom/client';
import {RMap, RSource, RLayer, RMarker} from 'maplibre-react-components';
export async function run({wait, style}) {
    const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'react', style: 'position:absolute;inset:0'}));
    const seen = new Set(), h = React.createElement;
    let map = null;
    const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [-74.0, 40.71]}}]};
    const App = ({radius}) => h(RMap, {mapStyle: style, initialCenter: [-74.0065, 40.7085], initialZoom: 12, style: {width: '100%', height: '100%'},
        ref: r => { map = r ?? map; }, onLoad: () => seen.add('load'), onMoveEnd: () => seen.add('moveend')},
        h(RSource, {id: 'points', type: 'geojson', data}), h(RLayer, {id: 'points', type: 'circle', source: 'points', paint: {'circle-radius': radius, 'circle-color': '#e33'}}),
        h(RMarker, {longitude: -74.0065, latitude: 40.7085}));
    const root = createRoot(el, {onUncaughtError: e => seen.add('error: ' + e.message)});
    root.render(h(App, {radius: 8}));
    for (let i = 0; i < 100 && !(seen.has('load') && map?.getLayer?.('points')); i++) await wait(100);
    root.render(h(App, {radius: 14}));
    map?.jumpTo?.({center: [-73.99, 40.72], zoom: 13});
    await wait(800);
    const layer = !!map?.getLayer?.('points'), radius = layer && map.getPaintProperty('points', 'circle-radius'), marker = !!el.querySelector('.maplibregl-marker'), zoom = map?.getZoom?.();
    return {ok: seen.has('load') && seen.has('moveend') && layer && radius === 14 && marker && Math.abs(zoom - 13) < 0.01 && ![...seen].some(s => s.startsWith('error')),
        detail: `events: ${[...seen].join(', ')}; layer from <RLayer>: ${layer}; its radius after an update: ${radius}; marker: ${marker}; zoom after jumpTo: ${zoom?.toFixed(2)}`};
}
