// `renderElement` with `initialView.bounds` in a flat projection writes the camera of the box as the projection draws it,
// at which the map starts, and not that of the fit in Mercator (#5997). The expected camera is that of `fit` of reproject.ts
// on a transform as the map sets it up, which fit-drawn.test.ts holds to the edges of the view.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderElement, renderToSVG} from '../../src/server.ts';
import {IDENTITY, fitBox, flatName, globeStops, sides, typeOf} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {of} from '../../src/geo/reproject.ts';

const dots = {type: 'FeatureCollection', features: [[0, 50], [-5, 45], [20, 60]].map(coordinates => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates}}))};
const style = (projection?: object) => ({version: 8, ...(projection ? {projection} : {}), sources: {dots: {type: 'geojson', data: dots}},
    layers: [{id: 'dots', type: 'circle', source: 'dots', paint: {'circle-radius': 3, 'circle-color': '#0f0'}}]});
const size = {width: 800, height: 500}, europe = [-10, 36, 30, 70];
const cameraOf = (html: string) => [...html.match(/ center="([^"]*)"/)![1].split(','), html.match(/ zoom="([^"]*)"/)![1]].map(Number);
const circles = (svg: string) => [...svg.matchAll(/<circle cx="([^"]*)" cy="([^"]*)"/g)].map(m => [+m[1], +m[2]]);
const element = async (description: object, options: object = {}) => cameraOf(await renderElement({attribution: false, ...description} as any, {...size, ...options}));
const same = (a: number[], b: number[], what: string) => assert.ok(a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-3), `${what}: ${a} and ${b}`);

/** The camera at which a map of `size` starts with `bounds`: `cameraForBounds` of map.ts, with the camera set as `fitStart` sets it. */
function mapCamera(projection: object, bounds: number[], {padding = 0, own = 0 as number | object, bearing = 0, maxZoom = 22} = {}) {
    const name = typeOf(projection as any), t = new Transform(), pad = sides(padding), all = pad.map((v, i) => v + sides(own as number)[i]);
    Object.assign(t, size, {padding: sides(own as number), flat: flatName(name), globeStops: globeStops(name), globe: of(flatName(name)!)});
    const fit = t.globe!.fit(t, bounds, fitBox(bounds, t.width, t.height, all, pad, maxZoom, bearing), all, pad, maxZoom, bearing);
    t.set(fit.center, fit.zoom, bearing);
    return [t.lng, t.lat, t.zoom];
}

test('the element of a flat projection has the camera of the map for Europe (#5997)', async () => {
    // (The numbers of the issue, of `createMap` in Chromium.)
    for (const [type, camera] of [['equal-earth', [10, 50.89, 2.94]], ['equirectangular', [10, 53, 2.64]], ['albers', [6.86, 50.54, 2.94]]] as [string, number[]][]) {
        const got = await element({style: style({type}), initialView: {bounds: europe}});
        assert.ok(got.every((v, i) => Math.abs(v - camera[i]) < 0.006), `${type}: ${got} and ${camera}`);
        same(got, mapCamera({type}, europe), type);
    }
});

test('padding, a bearing, fitMaxZoom, a box over the date line, an interpolation and the parameters of a conic projection (#5997)', async () => {
    const interpolate = {type: ['interpolate', ['linear'], ['zoom'], 3, 'equal-earth', 5, 'mercator']};
    for (const [projection, bounds, view, padding, o] of [
        [{type: 'equal-earth'}, europe, {fitPadding: {top: 20, left: 100}, bearing: 30}, {right: 120}, {padding: {top: 20, left: 100} as any, own: {right: 120}, bearing: 30}],
        [{type: 'equirectangular'}, europe, {fitMaxZoom: 2}, undefined, {maxZoom: 2}],
        [{type: 'equal-earth'}, [160, -40, -150, 10], {fitPadding: 40}, undefined, {padding: 40}],
        [interpolate, europe, {}, undefined, {}],
        [{type: 'albers', center: [10, 50], parallels: [40, 60]}, europe, {}, undefined, {}],
        [{type: 'lambert-conformal-conic', center: [10, 50], parallels: [40, 60]}, europe, {}, undefined, {}],
    ] as [object, number[], object, object?, object?][]) {
        const got = await element({style: style(projection), initialView: {bounds, ...view}, ...(padding ? {padding} : {})});
        same(got, mapCamera(projection, bounds, o), `${JSON.stringify(projection)} ${bounds}`);
    }
});

test('the projection of the description or of a style URL, and a style that cannot be fetched (#5997)', async t => {
    const albers = mapCamera({type: 'equal-earth'}, europe), flat = await element({style: style(), initialView: {bounds: europe}});
    assert.ok(Math.abs(albers[2] - flat[2]) > 0.3);
    same(await element({style: style(), projection: {type: 'equal-earth'}, initialView: {bounds: europe}}), albers, 'the projection of the description');
    const json = async () => new Response(JSON.stringify(style({type: 'equal-earth'})));
    same(await element({style: 'https://example.com/style.json', initialView: {bounds: europe}}, {fetch: json}), albers, 'a style URL');
    t.mock.method(console, 'error', () => {});
    same(await element({style: 'https://example.com/style.json', initialView: {bounds: europe}}, {fetch: async () => new Response('', {status: 500})}), flat, 'no style, so the fit in Mercator');
});

test('the first view is a Mercator map at the camera of the element, and an image with "bounds" keeps the fit in Mercator (#5997)', async t => {
    t.mock.method(console, 'warn', () => {});
    const description = {style: style({type: 'equal-earth'}), attribution: false, initialView: {bounds: europe}} as any;
    const html = await renderElement(description, size), [lng, lat, zoom] = cameraOf(html);
    const at = await renderToSVG({style: style() as any, center: [lng, lat], zoom, ...size});
    assert.deepEqual(circles(html), circles(at.svg));
    const box = async (projection?: object) => circles((await renderToSVG({style: style(projection) as any, bounds: europe as any, ...size})).svg);
    assert.deepEqual(await box({type: 'equal-earth'}), await box());
});

test('Mercator and a projection that the library does not know keep the fit in Mercator (#5997)', async () => {
    const flat = await element({style: style(), initialView: {bounds: europe}});
    for (const type of ['mercator', 'winkel-tripel', 'EPSG:3413', 5]) {
        same(await element({style: style(), projection: {type}, initialView: {bounds: europe}}), flat, String(type));
    }
});

test('the element and an image of "identity" fit the box in its own world (#5997)', async () => {
    const description = {style: style({type: 'identity'}), attribution: false, initialView: {bounds: europe}} as any;
    const [lng, lat, zoom] = await element(description), fit = fitBox(europe, size.width, size.height, sides(0), sides(0), 22, 0, [0, 0], IDENTITY);
    same([lng, lat, zoom], [fit.center.lng, fit.center.lat, fit.zoom], 'identity');
    const {svg} = await renderToSVG({style: style({type: 'identity'}) as any, bounds: europe as any, ...size});
    assert.equal(circles(svg).length, 3);
    assert.ok(circles(svg).every(([x, y]) => x >= 0 && x <= size.width && y >= 0 && y <= size.height), JSON.stringify(circles(svg)));
});
