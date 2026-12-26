// The server renderer turns a sprite icon with a group around its nested <svg>, because WebKit does not apply a
// transform on a nested <svg> and drew the icon without its rotation (#3251).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';
// @ts-expect-error (a JavaScript module of the browser tests)
import {sdfSheetPNG} from '../png.mjs';

const sheet: Uint8Array = sdfSheetPNG();
const fetch = (async (url: string) => String(url).endsWith('sprite.json')
    ? new Response(JSON.stringify({box: {x: 24, y: 0, width: 8, height: 8, pixelRatio: 1}}))
    : String(url).endsWith('sprite.png') ? new Response(sheet, {headers: {'content-type': 'image/png'}}) : new Response('', {status: 404})) as unknown as typeof globalThis.fetch;
const style = (layout: Record<string, unknown>) => ({version: 8, sprite: 'https://example.test/sprite',
    sources: {p: {type: 'geojson', data: {type: 'Feature', geometry: {type: 'Point', coordinates: [0, 0]}, properties: {}}}},
    layers: [{id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'box', ...layout}}]});
const view = {center: [0, 0] as [number, number], zoom: 2, width: 100, height: 100, attribution: false as const, fetch};

test('a rotated sprite icon is turned by a group around its nested <svg>, and no nested <svg> has a transform', async () => {
    const {svg} = await renderToSVG({...view, style: style({'icon-rotate': 90})});
    assert.match(svg, /<g transform="rotate\(90 50 50\)"><svg x="46.5" y="46.5" width="7" height="7" viewBox="24.5 0.5 7 7" preserveAspectRatio="none"><use xlink:href="#sprite"\/><\/svg><\/g>/);
    assert.doesNotMatch(svg, /<svg(?![^>]*xmlns)[^>]*\stransform=/);
    // An icon that is not turned has no group.
    assert.match((await renderToSVG({...view, style: style({})})).svg, /<\/defs><g data-layer="s"><svg x="46"/);
});

test('a sprite icon on the ground of a tilted map is drawn with its frame on a group around its nested <svg>', async () => {
    const {svg} = await renderToSVG({...view, pitch: 50, style: style({'icon-pitch-alignment': 'map', 'icon-rotate': 30})});
    assert.match(svg, /<g transform="matrix\([^)]+\)"><svg [^>]*viewBox="24.5 0.5 7 7"/);
    assert.doesNotMatch(svg, /<svg(?![^>]*xmlns)[^>]*\stransform=/);
});

test('a turned sprite icon shows only its own rectangle of the sheet, cut in by half a pixel at its edge (#4002)', async () => {
    // (`box` is at x 24 to 32 of the sheet, and the icon next to it starts at x 32: the browser smooths the edge of a turned
    // icon and reads the pixels across it, so the clip stays half a pixel inside the rectangle of the icon.)
    const {svg} = await renderToSVG({...view, style: style({'icon-rotate': 30})});
    const m = svg.match(/<g transform="rotate\(30 50 50\)"><svg x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" viewBox="([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)"/);
    assert.ok(m, svg);
    const [x, y, w, h, vx, vy, vw, vh] = m.slice(1).map(Number);
    assert.ok(vx >= 24 && vx + vw <= 32 && vy >= 0 && vy + vh <= 8, `the view is inside the rectangle of the icon: ${m[0]}`);
    assert.ok(vx + vw <= 31.6 && vx >= 24.4, 'the view keeps off the edge of the rectangle');
    assert.ok(Math.abs(w / vw - 1) < 1e-9 && Math.abs(h / vh - 1) < 1e-9, 'the icon keeps its scale');
    assert.ok(x >= 46 && x + w <= 54 && y >= 46 && y + h <= 54);
});
