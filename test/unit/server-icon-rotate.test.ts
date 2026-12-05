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
    assert.match(svg, /<g transform="rotate\(90 50 50\)"><svg x="46" y="46" width="8" height="8" viewBox="24 0 8 8" preserveAspectRatio="none"><use href="#sprite"\/><\/svg><\/g>/);
    assert.doesNotMatch(svg, /<svg(?![^>]*xmlns)[^>]*\stransform=/);
    // An icon that is not turned has no group.
    assert.match((await renderToSVG({...view, style: style({})})).svg, /<\/defs><g data-layer="s"><svg x="46"/);
});

test('a sprite icon on the ground of a tilted map is drawn with its frame on a group around its nested <svg>', async () => {
    const {svg} = await renderToSVG({...view, pitch: 50, style: style({'icon-pitch-alignment': 'map', 'icon-rotate': 30})});
    assert.match(svg, /<g transform="matrix\([^)]+\)"><svg [^>]*viewBox="24 0 8 8"/);
    assert.doesNotMatch(svg, /<svg(?![^>]*xmlns)[^>]*\stransform=/);
});
