// A fill or line layer whose paths all have one opacity draws them opaque in its layer group, which has the opacity,
// and each tile reaches one pixel under its neighbor, so that no lighter line shows along the edges of tiles (#3321).
// A layer whose features blend with each other keeps a translucent path for each look and the clip of the tile.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const box = (x: number, y: number, r: number, o?: number) => ({type: 'Feature', properties: o === undefined ? {} : {o},
    geometry: {type: 'Polygon', coordinates: [[[x - r, y - r], [x - r, y + r], [x + r, y + r], [x + r, y - r], [x - r, y - r]]]}});
const svgOf = async (features: object[], layer: object, view: object = {}) => (await renderToSVG({center: [0.3, 0.2], zoom: 2.3, width: 300, height: 200, ...view, style: {version: 8,
    sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [{id: 'f', source: 'g', ...layer}]}} as any)).svg;
const layerOf = (svg: string) => /<g data-layer="f"[^>]*>.*<\/g>/.exec(svg)![0];

test('svg: a fill of one opacity across tiles is opaque in a layer group with the opacity, and each tile reaches one pixel further', async () => {
    const svg = await svgOf([box(0, 0, 60)], {type: 'fill', paint: {'fill-color': '#0000ff', 'fill-opacity': 0.5}}), g = layerOf(svg);
    assert.match(g, /^<g data-layer="f" opacity="0.5">/);
    assert.doesNotMatch(g, /fill-opacity/);
    assert.doesNotMatch(g, /url\(#c\d+\)/);
    // A tile of zoom 2.3 is 512 * 2^0.3 = 630.35 pixels, and a pixel is 4 path units (the `precision` of 0.25 pixel; #3668).
    const [, w, h] = /<clipPath id="w\d+"><rect x="0" y="0" width="([\d.]+)" height="([\d.]+)"/.exec(svg)!, tile = 512 * 2 ** 0.3 * 4;
    assert.ok(Math.abs(+w - tile - 4) < 0.01 && Math.abs(+h - tile - 4) < 0.01, `${w} ${h}`);
});

test('svg: the opacity of the layer group is the product of fill-opacity and the opacity of the layer', async () => {
    const g = layerOf(await svgOf([box(0, 0, 60)], {type: 'fill', paint: {'fill-color': 'rgba(0, 0, 255, 0.5)', 'fill-opacity': 0.8}}));
    assert.match(g, /^<g data-layer="f" opacity="0.4">/);
});

test('svg: a tilted view grows the clip of each tile by its edges, and keeps the opaque paths in the layer group', async () => {
    const svg = await svgOf([box(0, 0, 60)], {type: 'fill', paint: {'fill-color': '#0000ff', 'fill-opacity': 0.5}}, {pitch: 50, bearing: 17});
    assert.match(layerOf(svg), /^<g data-layer="f" opacity="0.5"><rect width="300" height="200" fill="none"\/><g transform="matrix\(0.5 0 0 0.5 0 0\)" clip-path="url\(#w0\)"><path fill="#0000ff" d=/);
    const ring = (id: string) => /<clipPath id="X"><path d="M([^"z]*)z"/.source.replace('X', id), points = (id: string) => new RegExp(ring(id)).exec(svg)![1].split(' ').map(Number);
    const c = points('c0'), w = points('w0'), area = (q: number[]) => Math.abs(q.reduce((s, v, i) => i % 2 ? s : s + v * q[(i + 3) % q.length] - q[(i + 2) % q.length] * q[i + 1], 0)) / 2;
    assert.equal(c.length, w.length);
    assert.ok(area(w) > area(c), `${w} is larger than ${c}`);
});

test('svg: in a tilted view a layer group of wide clips with an opacity starts with an empty rectangle of the image, also when its paths are opaque', async () => {
    // (Without it, Chromium without a GPU drew blocks of 256 pixels in wrong colors; #3321.)
    for (const paint of [{'fill-opacity': 0.5}, {'fill-opacity': 1, 'fill-layer-opacity': 0.3}]) {
        const svg = await svgOf([box(0, 0, 60)], {type: 'fill', paint: {'fill-color': '#0000ff', ...paint}}, {pitch: 50, bearing: 17}), g = layerOf(svg);
        assert.match(g, /^<g data-layer="f" opacity="[\d.]+"><rect width="300" height="200" fill="none"\/><g [^>]*clip-path="url\(#w0\)"/, JSON.stringify(paint) + ': ' + g.slice(0, 200));
    }
    const opaque = layerOf(await svgOf([box(0, 0, 60)], {type: 'fill', paint: {'fill-color': '#0000ff'}}, {pitch: 50, bearing: 17}));
    assert.match(opaque, /^<g data-layer="f"><g /);
});

test('svg: a tilted layer whose features in the tiles of the view are all off the image writes no "undefined"', async () => {
    for (let lon = -40; lon <= 40; lon += 2) for (let lat = -30; lat <= 30; lat += 4) {
        const r = 0.3, ring = [[lon - r, lat - r], [lon - r, lat + r], [lon + r, lat + r], [lon + r, lat - r], [lon - r, lat - r]];
        const {svg} = await renderToSVG({center: [0.3, 0.2], zoom: 4.3, pitch: 60, bearing: 17, width: 600, height: 400, style: {version: 8, sources: {g: {type: 'geojson', data: {type: 'Polygon', coordinates: [ring]}}},
            layers: [{id: 'f', type: 'fill', source: 'g', paint: {'fill-color': '#00f', 'fill-opacity': 0.5}}]}} as any);
        assert.doesNotMatch(svg, /undefined/, `${lon} ${lat}`);
    }
});

test('svg: a fill whose features have their own opacity keeps a translucent path for each and the clip of the tile', async () => {
    const g = layerOf(await svgOf([box(-20, 0, 10, 0.3), box(20, 0, 10, 0.6)], {type: 'fill', paint: {'fill-color': '#0000ff', 'fill-opacity': ['get', 'o']}}));
    assert.match(g, /^<g data-layer="f">/);
    assert.match(g, /fill-opacity="0.3"/);
    assert.match(g, /fill-opacity="0.6"/);
    assert.match(g, /url\(#c\d+\)/);
    assert.doesNotMatch(g, /url\(#w\d+\)/);
});

test('svg: overlapping translucent features of a fill (#3311) and a fill with an outline keep their translucent paths', async () => {
    const lap = layerOf(await svgOf([box(0, 0, 20), box(5, 5, 20)], {type: 'fill', paint: {'fill-color': '#0000ff', 'fill-opacity': 0.5}}));
    assert.match(lap, /^<g data-layer="f">/);
    assert.equal(lap.match(/fill-opacity="0.5"/g)?.length, 2 * 4, 'two features in each of the four tiles: ' + lap);
    const outline = layerOf(await svgOf([box(0, 0, 60)], {type: 'fill', paint: {'fill-color': '#0000ff', 'fill-opacity': 0.5, 'fill-outline-color': '#ff0000'}}));
    assert.match(outline, /^<g data-layer="f">.*fill-opacity="0.5"/);
});

test('svg: a line of one look has its opacity on the layer group, and lines of two looks keep theirs', async () => {
    const line = (x: number, w?: number) => ({type: 'Feature', properties: {w}, geometry: {type: 'LineString', coordinates: [[x, -60], [x, 60]]}});
    const one = layerOf(await svgOf([line(-10), line(10)], {type: 'line', paint: {'line-color': '#ff0000', 'line-width': 4, 'line-opacity': 0.5}}));
    assert.match(one, /^<g data-layer="f" opacity="0.5">/);
    assert.doesNotMatch(one, /stroke-opacity/);
    const two = layerOf(await svgOf([line(-10, 4), line(10, 6)], {type: 'line', paint: {'line-color': '#ff0000', 'line-width': ['get', 'w'], 'line-opacity': 0.5}}));
    assert.match(two, /^<g data-layer="f">/);
    assert.match(two, /stroke-opacity="0.5"/);
});

test('svg: a line with line-gap-width keeps the mask of its gap when its opacity moves to the layer group, and a blurred line keeps its opacity', async () => {
    const line = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-10, -60], [-10, 60]]}};
    const svg = await svgOf([line], {type: 'line', paint: {'line-color': '#ff0000', 'line-width': 4, 'line-gap-width': 6, 'line-opacity': 0.5}}), gap = layerOf(svg);
    assert.match(gap, /^<g data-layer="f" opacity="0.5">/);
    assert.doesNotMatch(gap, /stroke-opacity/);
    const id = /<path [^>]*mask="url\(#(m\d+)\)"/.exec(gap)?.[1];
    assert.ok(id && new RegExp(`<mask id="${id}"[^>]*>.*?stroke="#000"`).test(svg), gap);
    const blur = layerOf(await svgOf([line], {type: 'line', paint: {'line-color': '#ff0000', 'line-width': 4, 'line-blur': 2, 'line-opacity': 0.5}}));
    assert.match(blur, /^<g data-layer="f"><g filter="url\(#f\d+\)">/);
    assert.match(blur, /stroke-opacity="0.5"/);
    assert.match(blur, /url\(#c\d+\)/);
});
