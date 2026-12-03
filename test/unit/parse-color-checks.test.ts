import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseColor} from '../../src/style/expr.ts';

// rgb() and hsl() as `parseCssColor` of MapLibre GL JS 6.17 reads them (#2893).
const near = (a: number[] | null, b: number[]) => {
    assert.ok(a, 'a color');
    b.forEach((v, i) => assert.ok(Math.abs(a[i] - v) < 1e-9, `${a} vs ${b}`));
};

test('a channel and the alpha of rgb() are clamped', () => {
    near(parseColor('rgb(300,0,0)'), [1, 0, 0, 1]);
    near(parseColor('rgb(-5,0,0)'), [0, 0, 0, 1]);
    near(parseColor('rgb(255,0,0,2)'), [1, 0, 0, 1]);
    near(parseColor('rgb(255 0 0 / -1)'), [1, 0, 0, 0]);
    near(parseColor('rgb(150% 0% 0% / 200%)'), [1, 0, 0, 1]);
    near(parseColor('rgba(255, 0, 0, 50%)'), [1, 0, 0, 0.5]);
});

test('a malformed rgb() is null', () => {
    for (const s of ['rgb(a,b,c)', 'rgb(1,2)', 'rgb(255, 0 0)', 'rgb(255 0 0 0.5)', 'rgb(255, 0, 0 / 1)', 'rgb(50%, 0, 0)', 'rgb(1e,0,0)', 'rgb(1.2.3,0,0)', 'rgb(1,2,3,4,5)']) assert.equal(parseColor(s), null, s);
});

test('hsl() needs % for the saturation and the lightness, and reads only the unit deg', () => {
    assert.equal(parseColor('hsl(120,100,50)'), null);
    assert.equal(parseColor('hsl(120, 100%, 50)'), null);
    assert.equal(parseColor('hsl(0.5turn 100% 50%)'), null);
    assert.equal(parseColor('hsl(1rad 100% 50%)'), null);
    assert.equal(parseColor('hsl(120, 100% 50%)'), null);
    near(parseColor('hsl(120deg 100% 50%)'), [0, 1, 0, 1]);
    near(parseColor('hsl(120, 100%, 50%)'), [0, 1, 0, 1]);
    near(parseColor('hsl(-240 100% 50%)'), [0, 1, 0, 1]);
    near(parseColor('hsl(480 100% 50%)'), [0, 1, 0, 1]);
});

test('the saturation, the lightness and the alpha of hsl() are clamped', () => {
    near(parseColor('hsl(0 200% 50%)'), [1, 0, 0, 1]);
    near(parseColor('hsl(0 100% 150%)'), [1, 1, 1, 1]);
    near(parseColor('hsla(0, 100%, 50%, 3)'), [1, 0, 0, 1]);
    near(parseColor('hsl(0 100% 50% / -10%)'), [1, 0, 0, 0]);
    near(parseColor('hsl(240 100% 50% / 25%)'), [0, 0, 1, 0.25]);
    assert.equal(parseColor('hsl(a 100% 50%)'), null);
});
