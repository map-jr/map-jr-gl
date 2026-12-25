// The types check the names and the values of a style: the paint and layout properties, the operator of an expression and the
// options of a source (#5353). `node test/examples.mjs` checks that it compiles against the built types (dist/types). It is not run.
import {createMap, type ExpressionSpecification, type LayerInput, type StyleSpecification} from '@map-jr/map-jr-gl';
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';
import json from './style.json';

declare const map: Map, size: number, on: boolean, full: StyleSpecification;
const el = document.body, url = 'https://demotiles.maplibre.org/style.json';

// Mistakes, in the layers and the sources of the description, in a style object and in `addLayer`.
// @ts-expect-error a misspelled paint property
createMap(el, {style: url, layers: [{id: 'a', type: 'circle', source: 's', paint: {'circle-radious': 3}}]});
// @ts-expect-error a value of the wrong type
createMap(el, {style: url, layers: [{id: 'a', type: 'circle', source: 's', paint: {'circle-radius': 'big'}}]});
// @ts-expect-error a misspelled operator
createMap(el, {style: url, layers: [{id: 'a', type: 'circle', source: 's', paint: {'circle-radius': ['matchh', 1]}}]});
// @ts-expect-error a misspelled operator of a filter
createMap(el, {style: url, layers: [{id: 'a', type: 'circle', source: 's', filter: ['al', ['has', 'x']]}]});
// @ts-expect-error a misspelled option of `live`
createMap(el, {style: url, sources: {a: {type: 'geojson', live: {glid: 3}}}});
// @ts-expect-error an option of `live` of the wrong type
createMap(el, {style: url, sources: {a: {type: 'geojson', live: {glide: 'x'}}}});
// @ts-expect-error a misspelled option of a source
createMap(el, {style: url, sources: {a: {type: 'geojson', clusterr: true}}});
// @ts-expect-error a misspelled option of a source of a style
createMap(el, {style: {version: 8, sources: {a: {type: 'geojson', clusterr: true}}, layers: []}});
// @ts-expect-error a misspelled paint property in a style
createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'a', type: 'circle', source: 's', paint: {'circle-radious': 3}}]}});
// @ts-expect-error a misspelled paint property in a layer that is added to an imported style
createMap(el, {style: {...json, layers: [...json.layers, {id: 'z', type: 'line', source: 'p', paint: {'line-widht': 2}}]}});
// @ts-expect-error a value of the light of the wrong type
createMap(el, {style: {version: 8, sources: {}, layers: [], light: {intensity: 'x'}}});
// @ts-expect-error a misspelled property of the sky
createMap(el, {style: {version: 8, sources: {}, layers: [], sky: {'sky-colour': '#fff'}}});
// @ts-expect-error a misspelled paint property in addLayer
map.addLayer({id: 'a', type: 'circle', source: 's', paint: {'circle-radious': 3}});
// @ts-expect-error a misspelled layer type in addLayer
map.addLayer({id: 'a', type: 'circl', source: 's'});

// A style of a JSON file, whose strings TypeScript gives the type `string`, alone and with changes.
createMap(el, {style: json});
createMap(el, {style: json as StyleSpecification});
createMap(el, {style: {light: json, dark: json}});
createMap(el, {style: {...json, name: 'x', layers: json.layers.filter(l => l.id !== 'bg')}});
createMap(el, {style: {...json, sources: {...json.sources, q: {type: 'geojson', data: 'x', cluster: true}}, layers: [...json.layers, {id: 'z', type: 'line', source: 'q', paint: {'line-width': 2}}]}});
createMap(el, {style: {...full, layers: full.layers.map(l => l.type === 'symbol' ? {...l, layout: {...l.layout, visibility: 'none'}} : l)}});

// Sources and layers that are declared apart from the call.
const sources = {q: {type: 'geojson', data: 'x', cluster: true}, d: {type: 'raster-dem', encoding: 'terrarium', url: 'x', preload: true}, c: {type: 'contour', source: 'd', thresholds: {11: [200, 1000]}}};
createMap(el, {style: url, sources});
const apart = {id: 'a', type: 'circle', source: 's', paint: {'circle-radius': 3}};
map.addLayer(apart);
createMap(el, {style: url, layers: ['a', 'b'].map((id): LayerInput => ({id, type: 'circle', source: 's', before: 'x', paint: {'circle-radius': size}}))});

// Expressions that the code builds at run time.
const color: ExpressionSpecification = ['match', ['get', 'kind']];
for (const kind of ['a', 'b']) color.push(kind, '#fff');
color.push('#000');
const pairs = [['a', '#fff'], ['b', '#000']], steps = ['step', ['zoom'], 1, 3, 4] as const, untyped: any[] = ['get', 'n'];
createMap(el, {style: url, layers: [
    {id: 'a', type: 'circle', source: 's', paint: {'circle-color': color, 'circle-radius': on ? 3 : ['*', 2, ['get', 'n']], 'circle-color-transition': {duration: 3}}},
    {id: 'b', type: 'circle', source: 's', paint: {'circle-color': ['match', ['get', 'kind'], ...pairs.flat(), '#000'], 'circle-radius': steps, 'circle-blur': untyped}},
    {id: 'c', type: 'line', source: 's', filter: ['!in', 'kind', 'x'], layout: {visibility: on ? 'visible' : 'none'}, paint: {'line-width': {stops: [[10, 1], [14, 3]]}, 'line-dash-offset': 2}},
]});
