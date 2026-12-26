// The server renderer draws background-pattern and fill-pattern as an SVG <pattern> of the sprite image, placed as the map
// places it: the image repeats in world pixels at the whole zoom below the zoom of the view, from the corner of the world (#3191).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

// A sprite image of 16 by 16 pixels at a pixelRatio of 2: 8 by 8 world pixels.
const fetch = (async (url: string) => String(url).endsWith('sprite.json')
    ? new Response(JSON.stringify({dots: {x: 8, y: 0, width: 16, height: 16, pixelRatio: 2}}))
    : new Response('', {status: 404})) as unknown as typeof globalThis.fetch;
const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-10, -10], [10, -10], [10, 10], [-10, 10], [-10, -10]]]}};
const style = (layers: object[]) => ({version: 8, sprite: 'https://example.test/sprite', sources: {g: {type: 'geojson', data: square}}, layers});
// The center at zoom 2.5 is 1029.69 world pixels from the left of the world at zoom 2, which is not a multiple of 8.
const view = {center: [1, 0] as [number, number], zoom: 2.5, width: 100, height: 100, attribution: false as const, fetch};
const centerX = 2048 * 181 / 360, centerY = 1024, k = 2 ** 0.5;

const matrix = (text: string) => text.split(/[\s,]+/).map(Number);
/** `a` after `b`, as SVG composes the transform of a group and the patternTransform inside it. */
const compose = (a: number[], b: number[]) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
/** Checks that the pattern (screen matrix `m`) has 8 world pixels for each image and its origin at a multiple of 8 world pixels. */
function placed(m: number[]) {
    assert.ok(Math.abs(m[0] - k) < 1e-3 && Math.abs(m[3] - k) < 1e-3 && Math.abs(m[1]) < 1e-6 && Math.abs(m[2]) < 1e-6, `scale ${m}`);
    for (const [at, center] of [[m[4], centerX], [m[5], centerY]]) {
        const world = (at - 50) / k + center, off = ((world % 8) + 8) % 8;
        assert.ok(off < 0.02 || off > 7.98, `the origin is ${world} world pixels from the corner of the world`);
    }
}

test('a background-pattern is a <pattern> of the sprite image with the origin and the size of the map', async () => {
    const {svg} = await renderToSVG({...view, style: style([{id: 'paper', type: 'background', paint: {'background-pattern': 'dots', 'background-opacity': 0.5}}])});
    const pat = /<pattern id="(p\d+)" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="matrix\(([^)]*)\)"><svg width="8" height="8" viewBox="8 0 16 16" preserveAspectRatio="none"><use xlink:href="#sprite"\/><\/svg><\/pattern>/.exec(svg);
    assert.ok(pat, svg);
    assert.match(svg, new RegExp(`<rect width="100%" height="100%" fill="url\\(#${pat[1]}\\)" fill-opacity="0.5"/>`));
    placed(matrix(pat[2]));
});

test('a fill-pattern fills the features of each tile with a <pattern> whose origin matches the map', async () => {
    const {svg} = await renderToSVG({...view, style: style([{id: 'hatched', type: 'fill', source: 'g', paint: {'fill-pattern': 'dots', 'fill-color': 'rgba(0, 0, 0, 0)'}}])});
    const paths = [...svg.matchAll(/<g transform="matrix\(([^)]*)\)"[^>]*><path fill="url\(#(p\d+)\)"/g)];
    assert.ok(paths.length > 0, svg);
    for (const [, group, id] of paths) {
        const pat = new RegExp(`<pattern id="${id}" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="matrix\\(([^)]*)\\)">`).exec(svg);
        assert.ok(pat, svg);
        placed(compose(matrix(group), matrix(pat[1])));
    }
});

test('a pattern whose image the sprite does not have draws nothing, as in the map', async () => {
    const {svg} = await renderToSVG({...view, style: style([{id: 'paper', type: 'background', paint: {'background-pattern': 'none', 'background-color': '#f00'}}, {id: 'hatched', type: 'fill', source: 'g', paint: {'fill-pattern': 'none'}}])});
    assert.doesNotMatch(svg, /<pattern|url\(#p|#f00/);
});
