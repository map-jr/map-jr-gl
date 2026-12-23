// The server render requests only the images that a feature of the tiles of the view or a pattern names (#5112), not each image
// that an expression of the style can name.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

(globalThis as any).__DEV__ = false;

const names = ['icon-a', 'icon-unused', 'rich', 'rich-unused', 'first', 'second', 'third-unused', 'fill', 'fill-unused', 'ground', 'ground-zoomed-out', 'slot', 'slot-unused'];
const images = Object.fromEntries(names.map(n => [n, `https://x.test/${n}.svg`]));
const svg = (fill: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="${fill}"/></svg>`;
const point = (lng: number, properties: Record<string, unknown>) => ({type: 'Feature', properties, geometry: {type: 'Point', coordinates: [lng, 0]}});
const match = (...list: string[]) => ['match', ['get', 'kind'], ...list.flatMap(n => [n, n]), 'none'];
const symbol = (id: string, layout: object) => ({id, type: 'symbol', source: 'p', filter: ['==', ['get', 'layer'], id], layout: {'icon-allow-overlap': true, 'text-allow-overlap': true, ...layout}});
const style = {
    version: 8,
    sources: {
        p: {type: 'geojson', data: {type: 'FeatureCollection', features: [
            point(-20, {layer: 'icons', kind: 'icon-a'}), point(-10, {layer: 'text', kind: 'rich'}),
            point(0, {layer: 'fallback'}), point(10, {layer: 'template', color: '#0f0'}),
        ]}},
        area: {type: 'geojson', data: {type: 'Feature', properties: {kind: 'fill'}, geometry: {type: 'Polygon', coordinates: [[[-30, -30], [30, -30], [30, 30], [-30, 30], [-30, -30]]]}}},
    },
    layers: [
        {id: 'ground', type: 'background', paint: {'background-pattern': 'ground'}},
        {id: 'later', type: 'background', minzoom: 10, paint: {'background-pattern': 'ground-zoomed-out'}},
        {id: 'area', type: 'fill', source: 'area', paint: {'fill-pattern': match('fill', 'fill-unused')}},
        symbol('icons', {'icon-image': match('icon-a', 'icon-unused')}),
        symbol('text', {'text-field': ['format', ['image', match('rich', 'rich-unused')]]}),
        symbol('fallback', {'icon-image': ['coalesce', ['image', 'first'], ['image', 'second']]}),
        symbol('template', {'icon-image': ['match', ['get', 'layer'], 'template', 'slot', 'slot-unused']}),
    ],
};

test('only the images that the view names are requested, and a template from a URL has its slots filled', async () => {
    const requested: string[] = [];
    const fetchFn = (async (u: RequestInfo | URL) => {
        const name = String(u).slice('https://x.test/'.length, -'.svg'.length);
        requested.push(name);
        if (name === 'first') return new Response('', {status: 404});
        return new Response(svg(name === 'slot' ? '{{color}}' : 'red'), {headers: {'content-type': 'image/svg+xml'}});
    }) as typeof fetch;
    const warn = console.warn;
    console.warn = () => {};
    let out: string;
    try { out = (await renderToSVG({style: style as any, center: [0, 0], zoom: 2, width: 400, height: 300, images, fetch: fetchFn})).svg; } finally { console.warn = warn; }
    assert.deepEqual(requested.sort(), ['fill', 'first', 'ground', 'icon-a', 'rich', 'second', 'slot']);
    assert.match(out, /fill="#0f0"/);
    assert.doesNotMatch(out, /\{\{/);
});
