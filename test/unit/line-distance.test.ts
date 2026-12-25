// The vertices of a line have the distance along the line only when the line has dashes or an image: nothing else reads it.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileLayer} from '../../src/style/style.ts';
import {LINE_THIN, LINE_VERTEX, buildTile, tessellate, toGL} from '../../src/tiles/tile.ts';
import type {TileLayers} from '../../src/tiles/tile.ts';
import {layerRules} from '../../src/engine/rules.ts';

const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const road = (id: string, paint: object) => ({id, type: 'line', source: 's', 'source-layer': 'transportation', paint: {'line-width': 4, ...paint}});

test('line distance: a plain line has vertices of 12 bytes, and a line with dashes or an image has the distance too', () => {
    const list = [road('plain', {}), road('dashed', {'line-dasharray': [2, 1]}), road('by-zoom', {'line-dasharray': ['step', ['zoom'], ['literal', [1, 0]], 16, ['literal', [2, 1]]]}),
        road('by-feature', {'line-dasharray': ['match', ['get', 'class'], 'path', ['literal', [2, 1]], ['literal', [1, 0]]]}), road('image', {'line-pattern': 'arrow'}), {...road('gradient', {'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#f00', 1, '#00f']})}];
    const ir = buildTile(bytes, 14, list.map(l => compileLayer(l)!), false), full = tessellate(ir.layers.plain)! as any, {layers} = toGL(ir).tile as any;
    assert.equal(layers.plain.thin, true);
    for (const id of ['dashed', 'by-zoom', 'by-feature', 'image', 'gradient']) assert.ok(!layers[id].thin && layers[id].v.length % LINE_VERTEX === 0, id);
    // (The other numbers of a vertex are as before.)
    const n = full.v.length / LINE_VERTEX;
    assert.equal(layers.plain.v.length, n * LINE_THIN);
    for (let i = 0; i < n; i++) assert.deepEqual(layers.plain.v.subarray(i * LINE_THIN, (i + 1) * LINE_THIN), full.v.subarray(i * LINE_VERTEX, i * LINE_VERTEX + LINE_THIN));
    assert.deepEqual(layers.dashed.v, full.v);
});

test('line distance: a line that gets dashes needs new tiles, and a change of its dashes does not', () => {
    const rules = (paint: object) => JSON.stringify(layerRules(road('a', paint)));
    assert.notEqual(rules({}), rules({'line-dasharray': [2, 1]}));
    assert.equal(rules({'line-dasharray': [2, 1]}), rules({'line-dasharray': [0, 1, 3]}));
    assert.equal(rules({}), rules({'line-dasharray': undefined}));
    // (A value that gives no dashes, as an expression that is not supported does, counts as dashes in the rules, so its line has the distance: dashes that come later need no new tiles.)
    for (const none of [['literal', null], ['measure-light', 'brightness']]) {
        const line = toGL(buildTile(bytes, 14, [compileLayer(road('a', {'line-dasharray': none}))!], false)).tile.layers.a as {thin?: boolean};
        assert.equal(line.thin, undefined);
        assert.equal(rules({'line-dasharray': none}), rules({'line-dasharray': [2, 1]}));
    }
});

test('line distance: a polygon ring with a gradient has the dashes of one without it, and the first color of the gradient (#5317)', () => {
    const ring: TileLayers = {road: {features: [{type: 3, properties: {}, geometry(_extent: number, coords: number[], ringEnds: number[]) { coords.push(1000, 2000, 3000, 2500, 3000, 1500); ringEnds.push(3); return 1; }} as any]}};
    const of = (paint: object) => tessellate(buildTile(ring, 14, [compileLayer({id: 'l', type: 'line', source: 's', 'source-layer': 'road', paint: {'line-width': 12, 'line-dasharray': [2, 1], ...paint}} as any)!], false).layers.l) as any;
    const gradient = {'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#000', 1, '#888']};
    for (const paint of [{}, {'line-offset': 10}]) {
        const plain = of(paint), g = of({...paint, ...gradient});
        assert.deepEqual(g.v, plain.v);
        assert.deepEqual(g.gain, plain.gain);
        assert.ok(g.color.every((c: number, i: number) => c === (i % 4 === 3 ? 255 : 0)), 'line-progress is 0');
    }
});
