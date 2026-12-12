// renderToSVG puts an upright icon on whole pixels where the map does, and a rotated icon where it falls (#3224). A
// distance-field icon is on whole pixels only where the map draws it from the buffers of the tile (#3327).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {renderSVG} from '../../src/server/svg.ts';
import {compileLayer} from '../../src/style/style.ts';

const draw = (angle: number, color?: number[], layout?: Record<string, unknown>, text = '') => {
    const tr = new Transform(); tr.width = 200; tr.height = 100; tr.set([0, 0], 2, 0, 0);
    const icon = {name: 'dot', custom: true, x: 100.3, y: 50.7, w: 11, h: 11, angle, color, opacity: 1, k: 1, img: {x: 0, y: 0, width: 11, height: 11}};
    const src = {text, angle: null, icon: {halo: [0, 0, 0, 0], haloWidth: 0, haloBlur: 0, overlap: !!layout?.['icon-allow-overlap'], fit: 'none'}};
    const label = {x: 100.3, y: 50.7, angle, size: 16, key: 'k', layer: 'l', tile: 't', ax: 100.3, ay: 50.7, depth: 1, opacity: 1, icon, src};
    const layers = layout ? [compileLayer({id: 'l', type: 'symbol', source: 's', layout: {'icon-image': 'dot', ...layout}})!] : [];
    const images = new Map([['dot', {svg: '<svg xmlns="http://www.w3.org/2000/svg" width="11" height="11"><path d="M0 0h11v11z"/></svg>', width: 11, height: 11}]]);
    const svg = renderSVG({tr, layers, items: new Map(), labels: [label as any], images, fontFamily: 'sans-serif'});
    const m = svg.match(/<use href="#i0" x="([\d.-]+)" y="([\d.-]+)"/);
    assert.ok(m, svg);
    return [Number(m[1]), Number(m[2])];
};

test('an upright icon has its corner on a whole pixel', () => {
    assert.deepEqual(draw(0), [95, 45]);
});

test('a rotated icon is not moved', () => {
    const [x, y] = draw(0.5);
    assert.ok(Math.abs(x - 94.8) < 0.01 && Math.abs(y - 45.2) < 0.01, `${x}, ${y}`);
});

test('a distance-field icon among the placed labels is not moved, as the map draws it', () => {
    const [x, y] = draw(0, [1, 0, 0, 1], {});
    assert.ok(Math.abs(x - 94.8) < 0.01 && Math.abs(y - 45.2) < 0.01, `${x}, ${y}`);
    assert.deepEqual(draw(0, [1, 0, 0, 1]).map(v => Math.round(v * 10) / 10), [94.8, 45.2]);
});

test('an upright distance-field icon that the map draws from the buffers of the tile has its corner on a whole pixel, and a rotated one is not moved', () => {
    assert.deepEqual(draw(0, [1, 0, 0, 1], {'icon-allow-overlap': true}), [95, 45]);
    // (With text, the icon is a placed label.)
    const [tx, ty] = draw(0, [1, 0, 0, 1], {'icon-allow-overlap': true}, 'A');
    assert.ok(Math.abs(tx - 94.8) < 0.01 && Math.abs(ty - 45.2) < 0.01, `${tx}, ${ty}`);
    const [x, y] = draw(0.5, [1, 0, 0, 1], {'icon-allow-overlap': true});
    assert.ok(Math.abs(x - 94.8) < 0.01 && Math.abs(y - 45.2) < 0.01, `${x}, ${y}`);
});
