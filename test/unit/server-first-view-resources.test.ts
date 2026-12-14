// `resources` of renderFirstView: the glyph files and the sprite that the map in the browser loads for the first view (#3394).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderFirstView, renderToSVG} from '../../src/server.ts';

const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const n = 2 ** 14, center: [number, number] = [(4823 + 0.5) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (6160 + 0.5) / n))) * 180 / Math.PI];
const at = 'https://maps.test/styles/';
const style = {
    version: 8,
    // (Relative to the style.)
    glyphs: '/fonts/{fontstack}/{range}.pbf',
    sprite: 'https://maps.test/sprites/basic',
    sources: {s: {type: 'vector', tiles: ['https://maps.test/t/{z}/{x}/{y}.pbf'], maxzoom: 14}},
    layers: [
        {id: 'water', type: 'fill', source: 's', 'source-layer': 'water', paint: {'fill-color': '#0af'}},
        {id: 'names', type: 'symbol', source: 's', 'source-layer': 'transportation_name', layout: {'text-field': ['get', 'name'], 'text-font': ['Open Sans Semibold']}},
        // A section of `format` with its own font stack: the map requests the glyph file of that stack for the text of the section.
        {id: 'more', type: 'symbol', source: 's', 'source-layer': 'transportation_name', layout: {'text-field': ['format', 'Ab', {'text-font': ['literal', ['Noto Sans Bold']]}], 'text-font': ['Open Sans Semibold']}},
    ],
};
const fetch = (async (url: string) => {
    if (url === at + 'style.json') return Response.json(style);
    if (url.endsWith('.json')) return Response.json({dot: {x: 0, y: 0, width: 1, height: 1, pixelRatio: 1}});
    return new Response(bytes);
}) as typeof globalThis.fetch;
const view = {center, zoom: 14, width: 300, height: 300, fetch};

test('renderFirstView: resources has the glyph files of the text of the view and the sprite at both pixel ratios', async () => {
    const {resources, tiles} = await renderFirstView({style: at + 'style.json', ...view});
    assert.ok(tiles.length > 0);
    const glyphs = resources.filter(r => r.type === 'Glyphs').map(r => r.url);
    // (The font stack is encoded as the map encodes it, and a range is 256 characters.)
    assert.ok(glyphs.includes('https://maps.test/fonts/Open%20Sans%20Semibold/0-255.pbf'), glyphs.join());
    assert.ok(glyphs.includes('https://maps.test/fonts/Noto%20Sans%20Bold/0-255.pbf'), glyphs.join());
    assert.ok(glyphs.every(u => /^https:\/\/maps\.test\/fonts\/(Open%20Sans%20Semibold|Noto%20Sans%20Bold)\/(\d+)-(\d+)\.pbf$/.test(u)) && new Set(glyphs).size === glyphs.length, glyphs.join());
    assert.deepEqual(resources.filter(r => r.type !== 'Glyphs').map(r => `${r.type} ${r.url} ${r.pixelRatio}`), [
        'SpriteJSON https://maps.test/sprites/basic.json 1', 'SpriteImage https://maps.test/sprites/basic.png 1',
        'SpriteJSON https://maps.test/sprites/basic@2x.json 2', 'SpriteImage https://maps.test/sprites/basic@2x.png 2']);
});

test('renderFirstView: resources is empty without glyphs and a sprite; renderToSVG has no resources', async () => {
    const {glyphs: _glyphs, sprite: _sprite, ...plain} = style;
    assert.deepEqual((await renderFirstView({style: plain, ...view})).resources, []);
    assert.equal('resources' in await renderToSVG({style: plain, ...view}), false);
});

test('renderFirstView: with colorScheme auto, each file is in resources once', async () => {
    const {resources} = await renderFirstView({style: at + 'style.json', colorScheme: 'auto', ...view});
    assert.equal(new Set(resources.map(r => r.url)).size, resources.length);
    assert.ok(resources.some(r => r.type === 'Glyphs'));
});

test('renderFirstView: a face of font-faces that covers a character is neither requested nor preloaded as a glyph file (#4204)', async () => {
    const requested: string[] = [];
    const spy = (async (url: string, init?: RequestInit) => { requested.push(url); return (fetch as (u: string, i?: RequestInit) => Promise<Response>)(url, init); }) as typeof globalThis.fetch;
    const face = (range?: string[]) => ({'Open Sans Semibold': [{url: 'https://maps.test/f.woff2', ...range && {'unicode-range': range}}]});
    const glyphFiles = (urls: string[]) => urls.filter(u => u.includes('/fonts/'));
    const covered = await renderFirstView({style: {...style, 'font-faces': face(['U+0000-00FF'])} as never, ...view, fetch: spy});
    // (The "Noto Sans Bold" section has no face, so its file stays. A character outside U+0000-00FF still asks for its file.)
    assert.ok(!glyphFiles(requested).some(u => u.includes('Open%20Sans%20Semibold/0-255')), glyphFiles(requested).join());
    assert.ok(glyphFiles(requested).some(u => u.includes('Noto%20Sans%20Bold/0-255')));
    assert.ok(!covered.resources.some(r => r.url.includes('Open%20Sans%20Semibold/0-255')), 'no preload of the covered file');
    // A face for other characters leaves the file.
    requested.length = 0;
    const other = await renderFirstView({style: {...style, 'font-faces': face(['U+0400-04FF'])} as never, ...view, fetch: spy});
    assert.ok(glyphFiles(requested).some(u => u.includes('Open%20Sans%20Semibold/0-255')));
    assert.ok(other.resources.some(r => r.url.includes('Open%20Sans%20Semibold/0-255')));
});
