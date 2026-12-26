// The server renderer draws an icon that `icon-text-fit` stretches as the map draws it: a grid of parts, in which only
// the parts in `stretchX` and `stretchY` grow and the corners keep their size (#3196).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';
// @ts-expect-error (a JavaScript module of the browser tests)
import {sdfSheetPNG} from '../png.mjs';

const sheet: Uint8Array = sdfSheetPNG();
const icons = {shield: {x: 8, y: 4, width: 16, height: 16, pixelRatio: 1, stretchX: [[4, 12]], stretchY: [[4, 12]]}};
const fetch = (async (url: string) => String(url).endsWith('sprite.json')
    ? new Response(JSON.stringify(icons))
    : String(url).endsWith('sprite.png') ? new Response(sheet, {headers: {'content-type': 'image/png'}}) : new Response('', {status: 404})) as unknown as typeof globalThis.fetch;
const style = {version: 8, sprite: 'https://example.test/sprite',
    sources: {p: {type: 'geojson', data: {type: 'Feature', geometry: {type: 'Point', coordinates: [0, 0]}, properties: {}}}},
    // (An `icon-size` that is a function of the zoom, of value 1, keeps the image of the parts smoothed: on a still map with a
    // constant `icon-size` of 1 it has whole pixels, see server-icon-nearest.test.ts.)
    layers: [{id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'shield', 'icon-text-fit': 'both', 'text-field': 'WIDE ROAD NAME', 'icon-size': ['interpolate', ['linear'], ['zoom'], 0, 1, 22, 1]}}]};
const view = {center: [0, 0] as [number, number], zoom: 2, width: 300, height: 100, attribution: false as const, fetch, style};

test('a stretched sprite icon is nine parts whose corners keep their size, and whose middle shows the stretch zone', async () => {
    const {svg} = await renderToSVG(view);
    const parts = [...svg.matchAll(/<svg x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)" viewBox="([\d. ]+)" preserveAspectRatio="none"><use xlink:href="#sprite"\/><\/svg>/g)]
        .map(m => ({x: +m[1], y: +m[2], w: +m[3], h: +m[4], viewBox: m[5]}));
    // (Nine parts and the sixteen parts of the border of one texel, into which the map fades the icon, #3957.)
    assert.equal(parts.length, 25);
    // (The parts are cut at whole pixels, and their views of the image move with the cut, #3757. A fitted icon is not snapped,
    // so each end of a view moves by up to half a device pixel, which is less than one pixel of the image in a part that is
    // drawn larger, #3958.)
    const near = (viewBox: string, want: string) => viewBox.split(' ').every((v, i) => Math.abs(+v - +want.split(' ')[i]) < 1);
    // The four corners are 4 by 4 pixels of the image, drawn 4 by 4 pixels.
    for (const viewBox of ['8 4 4 4', '20 4 4 4', '8 16 4 4', '20 16 4 4']) {
        const p = parts.find(q => near(q.viewBox, viewBox));
        assert.ok(p, `a part with the viewBox ${viewBox}`);
        assert.deepEqual([p.w, p.h], [4, 4]);
    }
    // The middle is the stretch zone, wider than the image: the icon is fitted around the text.
    const mid = parts.find(q => near(q.viewBox, '12 8 8 8'))!;
    assert.ok(mid.w > 50 && mid.h > 8, `the middle is ${mid.w} by ${mid.h}`);
    // The parts meet: each column starts where the one at its left ends.
    const xs = [...new Set(parts.map(p => p.x))].sort((a, b) => a - b), right = (x: number) => parts.find(p => p.x === x)!;
    assert.equal(xs.length, 5);
    for (let i = 0; i + 1 < xs.length; i++) assert.ok(Math.abs(xs[i] + right(xs[i]).w - xs[i + 1]) < 0.02, `column ${i} meets the next`);
});

test('a stretched sprite icon fades into a border of one transparent texel, as the map draws it (#3957)', async () => {
    const {svg} = await renderToSVG(view);
    // The parts of the border show the texel at the edge of the image: the left column shows the first column of the image.
    const left = [...svg.matchAll(/<svg x="([\d.-]+)" y="[\d.-]+" width="([\d.]+)" height="[\d.]+" viewBox="([\d.-]+) [\d.-]+ ([\d.]+) [\d.]+"/g)]
        .map(m => ({x: +m[1], w: +m[2], u: +m[3], uw: +m[4]})).sort((a, b) => a.x - b.x)[0];
    assert.ok(left.w === 1 && left.u >= 8 && left.u + left.uw <= 9.01, `the left part of the border is ${JSON.stringify(left)}`);
    // Two masks, one for each axis, fade the icon from 0 in the border to 1 in the texel at the edge.
    const masks = [...svg.matchAll(/<g mask="url\(#(\w+)\)">/g)].map(m => m[1]);
    assert.equal(masks.length, 2);
    for (const id of masks) {
        const gradient = svg.match(new RegExp(`<mask id="${id}"[^>]*><rect [^>]*fill="url\\(#(\\w+)\\)"`))?.[1];
        const stops = [...(svg.match(new RegExp(`<linearGradient id="${gradient}"[^>]*>(.*?)</linearGradient>`))?.[1] ?? '').matchAll(/stop-opacity="([\d.]+)"/g)].map(m => +m[1]);
        assert.deepEqual(stops, [0, 0.5, 1, 1, 0.5, 0], `the gradient of the mask ${id}`);
    }
});
