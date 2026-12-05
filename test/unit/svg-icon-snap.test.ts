// renderToSVG puts an upright icon on whole pixels, as the map does, and a rotated icon where it falls (#3224).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Transform} from '../../src/geo/geo.ts';
import {renderSVG} from '../../src/server/svg.ts';

const draw = (angle: number, color?: number[]) => {
    const tr = new Transform(); tr.width = 200; tr.height = 100; tr.set([0, 0], 2, 0, 0);
    const icon = {name: 'dot', custom: true, x: 100.3, y: 50.7, w: 11, h: 11, angle, color, opacity: 1, k: 1, rect: [0, 0, 11, 11]};
    const label = {x: 100.3, y: 50.7, angle, size: 16, key: 'k', layer: 'l', tile: 't', ax: 100.3, ay: 50.7, depth: 1, opacity: 1, icon, src: {icon: {halo: [0, 0, 0, 0], haloWidth: 0, haloBlur: 0}}};
    const images = new Map([['dot', {svg: '<svg xmlns="http://www.w3.org/2000/svg" width="11" height="11"><path d="M0 0h11v11z"/></svg>', width: 11, height: 11}]]);
    const svg = renderSVG({tr, layers: [], items: new Map(), labels: [label as any], images, fontFamily: 'sans-serif'});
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

test('an upright distance-field icon has its corner on a whole pixel, and a rotated one is not moved', () => {
    assert.deepEqual(draw(0, [1, 0, 0, 1]), [95, 45]);
    const [x, y] = draw(0.5, [1, 0, 0, 1]);
    assert.ok(Math.abs(x - 94.8) < 0.01 && Math.abs(y - 45.2) < 0.01, `${x}, ${y}`);
});
