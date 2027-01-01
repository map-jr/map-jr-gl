// renderToSVG draws an image inside `format` text in its place on the line, as the browser does (#1079).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {renderSVG} from '../../src/server/svg.ts';
import {BASELINE, EstimateShaper, EM, lineMiddle} from '../../src/labels/text.ts';

test('renderToSVG draws images inside format text', () => {
    const tr = new Transform(); tr.width = 200; tr.height = 100; tr.set([0, 0], 2, 0, 0);
    const shaper = new EstimateShaper();
    shaper.images = name => name === 'arrow' ? {width: 20, height: 10, pixelRatio: 1} : undefined;
    const shaped = shaper.shape('Exit arrow', '400\u0000Noto Sans', 10, 0, 1.2, 16);
    const src = {font: '400\u0000Noto Sans', haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, 1], spacing: 0, justify: 0};
    const label = {x: 100, y: 50, angle: 0, size: 16, shaped, src, key: 'k', layer: 'l', tile: 't', ax: 100, ay: 50, depth: 1, opacity: 1};
    const images = new Map([['arrow', {svg: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="10"><path d="M0 0h20v10z"/></svg>', width: 20, height: 10}]]);
    const svg = renderSVG({tr, layers: [], items: new Map(), labels: [label as any], images, fontFamily: 'sans-serif'});
    const use = svg.match(/<use href="#i0" x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)"/);
    assert.ok(use, 'the image is drawn: ' + svg);
    const [x, y, w, h] = use.slice(1).map(Number), line = shaped.lines[0], k = 16 / EM;
    assert.deepEqual([w, h], [20, 10], 'the image keeps its own size');
    // (An image starts one pixel after its place, as in MapLibre GL JS, so it ends one pixel after the line; #3963, #4039.)
    assert.ok(Math.abs(x + w - (100 + line.width / 2 * k + 1)) < 0.1, `the image ends one pixel after the line: x ${x}, line ends at ${100 + line.width / 2 * k}`);
    // (Its middle is 5 units above the middle of its line plus its `dy`, and 3 pixels lower, as the map puts it; #4039.)
    assert.ok(Math.abs(y + h / 2 - (50 + (lineMiddle(shaped, 0) + line.glyphs!.at(-1)!.dy! - 5) * k + 3)) < 0.1, `the image is on the line as the map puts it: ${y + h / 2}`);
});

/** The place of an image of font-scale 2 in the SVG, at text-size 40: in a label at a point, and in the same text along a line that is straight and level, whose glyphs start where those of the label at the point do. */
function places(): {point: number[]; line: number[]} {
    const tr = new Transform(); tr.width = 400; tr.height = 200; tr.set([0, 0], 2, 0, 0);
    const shaper = new EstimateShaper();
    shaper.images = () => ({width: 20, height: 10, pixelRatio: 1});
    const shaped = shaper.shape('Exit\uE000arrow\uE001', '400\u0000Noto Sans', 10, 0, 1.2, 40), size = 40, k = size / EM, line = shaped.lines[0], n = line.chars.length;
    // (The image with the font-scale 2 of a section, as `markStyles` gives it.)
    line.glyphs = line.glyphs!.map((g, i) => i < n - 1 ? g : {...g, scale: 2});
    const src = {font: '400\u0000Noto Sans', haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, 1], spacing: 0, justify: 0, rotate: 0};
    const images = new Map([['arrow', {svg: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="10"/>', width: 20, height: 10}]]);
    let pen = -line.width / 2 * k;
    const curve = line.advances.flatMap(a => { const x = pen; pen += a * k; return [x, (lineMiddle(shaped, 0) + BASELINE * EM) * k, 0]; });
    const [point, along] = [{}, {curve}].map(extra => {
        const label = {x: 200, y: 100, angle: 0, size, shaped, src, key: 'k', layer: 'l', tile: 't', ax: 200, ay: 100, depth: 1, opacity: 1, ...extra};
        const svg = renderSVG({tr, layers: [], items: new Map(), labels: [label as any], images, fontFamily: 'sans-serif'});
        return /<use href="#i0" x="([\d.-]+)" y="([\d.-]+)"/.exec(svg)!.slice(1).map(Number);
    });
    return {point, line: along};
}

test('renderToSVG draws an image inside text along a line at the height of the map (#5936)', () => {
    const {point, line} = places();
    assert.ok(Math.abs(line[1] - point[1]) < 0.1, `y ${line[1]} along a line and ${point[1]} at a point`);
});

test('renderToSVG draws an image inside text along a line as far along as the map (#5939)', () => {
    const {point, line} = places();
    assert.ok(Math.abs(line[0] - point[0]) < 0.1, `x ${line[0]} along a line and ${point[0]} at a point`);
});

test('renderToSVG draws an image in a later row of text along a line at the height of the map (#5946)', () => {
    const tr = new Transform(); tr.width = 400; tr.height = 300; tr.set([0, 0], 2, 0, 0);
    const shaper = new EstimateShaper();
    shaper.images = () => ({width: 20, height: 10, pixelRatio: 1});
    const src = {font: '400\u0000Noto Sans', haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, 1], spacing: 0, justify: 0, rotate: 0};
    const images = new Map([['arrow', {svg: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="10"/>', width: 20, height: 10}]]);
    for (const scales of [[2, 1], [1, 2], [2, 0.5, 1]]) {
        // (One row for each scale, each with a letter and an image. The section with the scale is the letter.)
        const size = 24, k = size / EM, one = shaper.shape('A\uE000arrow\uE001\uE000arrow\uE001', '400\u0000Noto Sans', 100, 0, 1.2, size);
        let top = 0;
        const rows = scales.map(scale => { const row = {...one.lines[0], scale, top, glyphs: one.lines[0].glyphs!.map(g => ({...g}))}; top += one.lineHeight * scale; return row; });
        const shaped = {...one, lines: rows, height: top};
        const curve = rows.flatMap((row, r) => { let pen = -row.width / 2 * k; return row.advances.flatMap(a => { const x = pen; pen += a * k; return [x, (lineMiddle(shaped, r) + BASELINE * EM * row.scale) * k, 0]; }); });
        const [point, along] = [{}, {curve}].map(extra => {
            const label = {x: 200, y: 150, angle: 0, size, shaped, src, key: 'k', layer: 'l', tile: 't', ax: 200, ay: 150, depth: 1, opacity: 1, ...extra};
            const svg = renderSVG({tr, layers: [], items: new Map(), labels: [label as any], images, fontFamily: 'sans-serif'});
            return [...svg.matchAll(/<use href="#i0" x="([\d.-]+)" y="([\d.-]+)"/g)].map(m => Number(m[2]));
        });
        assert.equal(along.length, scales.length * 2, 'each image is drawn');
        along.forEach((y, i) => assert.ok(Math.abs(y - point[i]) < 0.1, `rows of ${scales}, image ${i}: y ${y} along a line and ${point[i]} at a point`));
    }
});
