// renderToSVG leaves the placeholder of an image out of the text along a line, and still draws the image (#4815).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {renderSVG} from '../../src/server/svg.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

test('renderToSVG writes no image placeholder into line text', () => {
    const tr = new Transform(); tr.width = 200; tr.height = 100; tr.set([0, 0], 2, 0, 0);
    const shaper = new EstimateShaper();
    shaper.images = name => name === 'arrow' ? {width: 20, height: 10, pixelRatio: 1} : undefined;
    const shaped = shaper.shape('Exit \uE000arrow\uE001', '400\u0000Noto Sans', 10, 0, 1.2, 16);
    const n = shaped.lines[0].chars.length;
    const src = {font: '400\u0000Noto Sans', haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, 1], spacing: 0, justify: 0};
    const images = new Map([['arrow', {svg: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="10"><path d="M0 0h20v10z"/></svg>', width: 20, height: 10}]]);
    const curve = Array.from({length: n}, (_, i) => [i * 8 - 40, 0, 0]).flat();
    const ground = Array.from({length: n}, () => [1, 0, 1]).flat();
    for (const [name, extra] of [['curve', {curve}], ['curve+ground', {curve, ground}]] as const) {
        const label = {x: 100, y: 50, angle: 0, size: 16, shaped, src, key: 'k', layer: 'l', tile: 't', ax: 100, ay: 50, depth: 1, opacity: 1, ...extra};
        const svg = renderSVG({tr, layers: [], items: new Map(), labels: [label as any], images, fontFamily: 'sans-serif'});
        const texts = (svg.match(/<text[\s\S]*?<\/text>/g) ?? []).join('');
        assert.equal([...texts].filter(c => c >= '\uE000' && c <= '\uF8FF').length, 0, name);
        assert.ok(/<use /.test(svg), `${name}: the image is drawn`);
    }
});
