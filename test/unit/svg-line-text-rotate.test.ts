// renderToSVG turns each letter and image of text along a line by `text-rotate`, about the same point as the map (`textQuads` and `iconQuads` in gl.ts; #5541, #5557, #5602, #6129).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {BASELINE, EM, EstimateShaper} from '../../src/labels/text.ts';
import {renderSVG} from '../../src/server/svg.ts';

const tr = new Transform(); tr.width = 200; tr.height = 100; tr.set([0, 0], 2, 0, 0);
const font = '400\u0000Noto Sans', size = 16, shaped = new EstimateShaper().shape('Exit', font, 10, 0, 1.2, size), n = shaped.lines[0].chars.length;

/** For each letter, where the SVG puts the point (u, v) of its frame (pixels along the line and down from its baseline). */
function letters(rotate: number, extra: {curve: number[]; ground?: number[]; shaped?: typeof shaped}): ((u: number, v: number) => number[])[] {
    const src = {font, haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, 1], spacing: 0, justify: 0, rotate};
    const label = {x: 100, y: 50, angle: 0, size, shaped, src, key: 'k', layer: 'l', tile: 't', ax: 100, ay: 50, depth: 1, opacity: 1, ...extra};
    const svg = renderSVG({tr, layers: [], items: new Map(), labels: [label as any], fontFamily: 'sans-serif'});
    const put = (a: number, b: number, c: number, d: number, e: number, f: number) => (u: number, v: number) => [a * u + c * v + e, b * u + d * v + f];
    if (extra.ground) return [...svg.matchAll(/<text transform="matrix\(([^)]*)\)"(?: y="([^"]*)")?/g)].map(m => { const at = put(...m[1].split(' ').map(Number) as [number, number, number, number, number, number]), y = Number(m[2] ?? 0); return (u, v) => at(u, v + y); });
    const [x, y, r] = ['x', 'y', 'rotate'].map(k => new RegExp(`<text [^>]*? ${k}="([^"]*)"`).exec(svg)![1].split(' ').map(Number));
    return x.map((_, i) => { const a = r[i] * Math.PI / 180; return put(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), x[i], y[i]); });
}

test('text-rotate turns each letter of text along a line in the SVG, as in the map (#5557), also in a section of another font-scale (#6129)', () => {
    // (The second text is "Ex" with the font-scale 1.6 and "it" with 0.6 at the top of the line.)
    const sections = new EstimateShaper().shape('\ue0021.6|||\ue003Ex\ue0020.6|||top\ue003it', font, 10, 0, 1.2, size);
    assert.deepEqual(sections.lines[0].glyphs!.map(g => g.scale), [1.6, 1.6, 0.6, 0.6]);
    const curve = Array.from({length: n}, (_, i) => [i * 8 - 16, i * 2, 0.3 + i * 0.1]).flat(), ground = Array.from({length: n}, () => [0.9, -0.2, 0.6]).flat();
    for (const text of [shaped, sections]) for (const [name, extra] of [['flat', {curve, shaped: text}], ['on the ground', {curve, ground, shaped: text}]] as const) for (const rotate of [Math.PI / 2, -0.7, Math.PI]) {
        const plain = letters(0, extra), turned = letters(rotate, extra), c = Math.cos(rotate), s = Math.sin(rotate);
        assert.equal(turned.length, n);
        turned.forEach((at, i) => {
            // (The middle of the advance, 17/24 em above the middle of the line, stays: for a section, that distance from the baseline of the letter times its font-scale.
            // A point of the letter turns about it in the frame of the line.)
            const line = text.lines[0], mu = line.advances[i] * size / EM / 2, mv = -(17 + BASELINE * EM) * size / EM * (line.glyphs?.[i].scale ?? 1);
            for (const [u, v] of [[mu, mv], [0, 0], [10, 0], [0, -10]]) {
                const [x, y] = at(u, v), [wx, wy] = plain[i](mu + (u - mu) * c - (v - mv) * s, mv + (u - mu) * s + (v - mv) * c);
                assert.ok(Math.hypot(x - wx, y - wy) < 0.2, `${name}, ${rotate}, letter ${i}: ${x}, ${y} and not ${wx}, ${wy}`);
            }
        });
    }
});

test('text-rotate turns an image inside text along a line in the SVG, as in the map (#5602)', () => {
    const line = shaped.lines[0], withImage = {...shaped, images: ['n'], lines: [{...line, chars: line.chars.map((c, i) => i === 1 ? '\uE100' : c)}]};
    const curve = Array.from({length: n}, (_, i) => [i * 8 - 16, i * 2, 0.3 + i * 0.1]).flat(), ground = Array.from({length: n}, () => [0.9, -0.2, 0.6]).flat();
    const k = size / EM, mu = line.advances[1] * k / 2;
    for (const [name, extra] of [['flat', {curve}], ['on the ground', {curve, ground}]] as const) {
        // The corners of the image on the screen, and the frame of its place on the line.
        const corners = (rotate: number) => {
            const src = {font, haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, 1], spacing: 0, justify: 0, rotate};
            const label = {x: 100, y: 50, angle: 0, size, shaped: withImage, src, key: 'k', layer: 'l', tile: 't', ax: 100, ay: 50, depth: 1, opacity: 1, ...extra};
            const svg = renderSVG({tr, layers: [], items: new Map(), labels: [label as any], fontFamily: 'sans-serif', images: new Map([['n', {svg: '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="20"/>', width: 30, height: 20}]])});
            const use = /<use href="#[^"]*" x="([^"]*)" y="([^"]*)" width="([^"]*)" height="([^"]*)"(?: transform="(rotate|matrix)\(([^)]*)\)")?/.exec(svg)!;
            const [x, y, w, h] = use.slice(1, 5).map(Number), t = use[6].split(' ').map(Number);
            let [a, b, c, d, e, f] = t;
            if (use[5] === 'rotate') { const [deg, ox, oy] = t; [a, b] = [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180)]; [c, d] = [-b, a]; [e, f] = [ox - a * ox - c * oy, oy - b * ox - d * oy]; }
            return [[x, y], [x + w, y], [x, y + h]].map(([u, v]) => [a * u + c * v + e, b * u + d * v + f]);
        };
        const along = 'ground' in extra ? ground[3] : 1, ang = curve[5];
        const ax = Math.cos(ang) * along, ay = Math.sin(ang) * along, px = 'ground' in extra ? ground[4] : -ay, py = 'ground' in extra ? ground[5] : ax;
        const ox = 100 + curve[3], oy = 50 + curve[4], det = ax * py - ay * px;
        const local = ([x, y]: number[]) => [(py * (x - ox) - px * (y - oy)) / det, (ax * (y - oy) - ay * (x - ox)) / det];
        const plain = corners(0).map(local), pivot = [mu, plain[0][1] - 3];
        // (With no `text-rotate`, the middle of the image is 5 units above and 3 pixels below the middle of the line, #5936.)
        assert.ok(Math.abs((plain[0][1] + plain[2][1]) / 2 + (BASELINE * EM + 5) * k - 3) < 0.2, `${name}: ${plain}`);
        for (const rotate of [Math.PI / 4, -0.7, Math.PI]) corners(rotate).map(local).forEach(([u, v], i) => {
            const du = plain[i][0] - pivot[0], dv = plain[i][1] - pivot[1], c = Math.cos(rotate), s = Math.sin(rotate);
            assert.ok(Math.hypot(u - pivot[0] - du * c + dv * s, v - pivot[1] - du * s - dv * c) < 0.2, `${name}, ${rotate}, corner ${i}: ${u}, ${v}`);
        });
    }
});
