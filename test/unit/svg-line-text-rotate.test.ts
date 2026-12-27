// renderToSVG turns each letter of text along a line by `text-rotate`, about the same point as the map (`textQuads` in gl.ts; #5541, #5557).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {BASELINE, EM, EstimateShaper} from '../../src/labels/text.ts';
import {renderSVG} from '../../src/server/svg.ts';

const tr = new Transform(); tr.width = 200; tr.height = 100; tr.set([0, 0], 2, 0, 0);
const font = '400\u0000Noto Sans', size = 16, shaped = new EstimateShaper().shape('Exit', font, 10, 0, 1.2, size), n = shaped.lines[0].chars.length;

/** For each letter, where the SVG puts the point (u, v) of its frame (pixels along the line and down from its place). */
function letters(rotate: number, extra: {curve: number[]; ground?: number[]}): ((u: number, v: number) => number[])[] {
    const src = {font, haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, 1], spacing: 0, justify: 0, rotate};
    const label = {x: 100, y: 50, angle: 0, size, shaped, src, key: 'k', layer: 'l', tile: 't', ax: 100, ay: 50, depth: 1, opacity: 1, ...extra};
    const svg = renderSVG({tr, layers: [], items: new Map(), labels: [label as any], fontFamily: 'sans-serif'});
    const put = (a: number, b: number, c: number, d: number, e: number, f: number) => (u: number, v: number) => [a * u + c * v + e, b * u + d * v + f];
    if (extra.ground) return [...svg.matchAll(/<text transform="matrix\(([^)]*)\)"/g)].map(m => put(...m[1].split(' ').map(Number) as [number, number, number, number, number, number]));
    const [x, y, r] = ['x', 'y', 'rotate'].map(k => new RegExp(`<text [^>]*? ${k}="([^"]*)"`).exec(svg)![1].split(' ').map(Number));
    return x.map((_, i) => { const a = r[i] * Math.PI / 180; return put(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), x[i], y[i]); });
}

test('text-rotate turns each letter of text along a line in the SVG, as in the map (#5557)', () => {
    const curve = Array.from({length: n}, (_, i) => [i * 8 - 16, i * 2, 0.3 + i * 0.1]).flat(), ground = Array.from({length: n}, () => [0.9, -0.2, 0.6]).flat();
    for (const [name, extra] of [['flat', {curve}], ['on the ground', {curve, ground}]] as const) for (const rotate of [Math.PI / 2, -0.7, Math.PI]) {
        const plain = letters(0, extra), turned = letters(rotate, extra), c = Math.cos(rotate), s = Math.sin(rotate);
        assert.equal(turned.length, n);
        turned.forEach((at, i) => {
            // (The middle of the advance, 17/24 em above the middle of the line, stays. A point of the letter turns about it in the frame of the line.)
            const mu = shaped.lines[0].advances[i] * size / EM / 2, mv = -(17 + BASELINE * EM) * size / EM;
            for (const [u, v] of [[mu, mv], [0, 0], [10, 0], [0, -10]]) {
                const [x, y] = at(u, v), [wx, wy] = plain[i](mu + (u - mu) * c - (v - mv) * s, mv + (u - mu) * s + (v - mv) * c);
                assert.ok(Math.hypot(x - wx, y - wy) < 0.2, `${name}, ${rotate}, letter ${i}: ${x}, ${y} and not ${wx}, ${wy}`);
            }
        });
    }
});
