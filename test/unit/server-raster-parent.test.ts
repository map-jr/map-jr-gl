// A linked raster tile that fails in the browser shows its parent tile, as in the map (#3319).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
const fetch = (async () => new Response(png, {headers: {'content-type': 'image/png'}})) as typeof fetch;
const render = (paint: object, more: object = {}, minzoom = 0) => renderToSVG({
    style: {version: 8, sources: {r: {type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], tileSize: 256, minzoom}},
        layers: [{id: 'r', type: 'raster', source: 'r', paint}]},
    center: [10, 10], zoom: 4.5, width: 300, height: 300, fetch, ...more,
} as never).then(r => r.svg);
const hrefs = (svg: string) => [...svg.matchAll(/<image[^>]* href="https:\/\/tiles\.test\/(\d+)\/(\d+)\/(\d+)\.png"/g)].map(m => m.slice(1).map(Number));

test('a linked raster tile has its parent tile under it, one image for each parent', async () => {
    const svg = await render({});
    const all = hrefs(svg), z = Math.max(...all.map(t => t[0])), children = all.filter(t => t[0] === z), parents = all.filter(t => t[0] === z - 1);
    assert.ok(children.length >= 4, svg);
    assert.equal(all.length, children.length + parents.length, svg);
    // Each child has its parent, drawn before (under) it, and no parent is written twice.
    const keys = parents.map(t => t.join('/'));
    assert.equal(new Set(keys).size, keys.length, svg);
    for (const [cz, x, y] of children) assert.ok(keys.includes(`${cz - 1}/${x >> 1}/${y >> 1}`), `parent of ${cz}/${x}/${y}`);
    const at = (t: number[]) => svg.indexOf(`tiles.test/${t.join('/')}.png`);
    assert.ok(Math.max(...parents.map(at)) < Math.min(...children.map(at)), svg);
    assert.ok(parents.length < children.length, svg);
});

test('raster-opacity is on the group of the layer, and the tiles are opaque in it', async () => {
    const svg = await render({'raster-opacity': 0.5});
    assert.match(svg, /<g data-layer="r" opacity="0.5">/);
    assert.doesNotMatch(svg, /<g transform="[^"]+" clip-path="[^"]+" opacity=/, svg);
    assert.match(await render({'raster-opacity': 0.5}, {pitch: 50}), /<g data-layer="r" opacity="0.5">/);
});

test('embedded tiles, tiles at minzoom and a tilted view get no parent', async () => {
    const tilted = await render({}, {pitch: 50});
    assert.equal(new Set(hrefs(tilted).map(t => t[0])).size, 1, tilted);
    const inline = hrefs(await render({}, {inlineImages: true}));
    assert.equal(inline.length, 0);
    const svg = await render({}, {}, 6);
    assert.ok(hrefs(svg).every(t => t[0] === 6), svg);
});
