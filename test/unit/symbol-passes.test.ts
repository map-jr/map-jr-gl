import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GLRenderer} from '../../src/engine/gl.ts';
import {compileLayer} from '../../src/style/style.ts';

test('consecutive road layers between labels cost one break in the labels, and paint is read once per frame (#4612)', () => {
    const symbol = (id: string) => compileLayer({id, type: 'symbol', source: 'v', layout: {'text-field': id}})!;
    const road = (id: string) => compileLayer({id, type: 'line', source: 'v'})!;
    const first = symbol('water'), last = symbol('city');
    const layers = [first, road('casing'), road('road'), road('bridge'), last];
    const labels = [{layer: first.id}, {layer: last.id}];
    const tile = {labels: {water: [1], city: [1]}};
    const reads: number[] = [], draws: string[][] = [];
    first.p.color = {...first.p.color, eval: (z: number) => { reads.push(z); return [1, 0, 0, 1]; }};
    // Record the groups the renderer sends to WebGL, without needing a context or any geometry.
    const empty = () => {};
    const renderer = Object.assign(Object.create(GLRenderer.prototype), {
        canvas: {}, occluding: [], gl: {enable: empty, blendFunc: empty, viewport: empty, clearColor: empty, clear: empty, activeTexture: empty, bindVertexArray: empty},
        linkNew: empty, dropRamps: empty, drawSky: empty, drawIcons: empty,
        iconQuads(_labels: unknown, _custom: unknown, _icon: unknown, _s: unknown, cuts: number[], at: number[]) { at.push(...cuts.map(() => 0)); return []; },
        textQuads: () => [],
        drawLayers(...args: any[]) {
            const group = layers.slice(args[6], args[7]).filter(l => l.type !== 'symbol');
            if (group.length) draws.push(group.map(l => l.id));
        },
        drawLabels(...args: any[]) {
            draws.push(args[1].map((l: {layer: string}) => l.layer));
            return (GLRenderer.prototype as any).drawLabels.apply(this, args);
        }
    });
    const scene = {tr: {zoom: 15}, layers, labels, items: new Map([['v', [{tile}]]]), atlas: {}};
    renderer.render(scene);
    assert.deepEqual(draws, [['water'], ['casing', 'road', 'bridge'], ['city']]);
    scene.tr.zoom = 16;
    renderer.render(scene);
    assert.deepEqual(reads, [15, 16]);
});
