// A layer that is visible is in the tiles, so to hide it needs no new tiles, also the first time. `layerRules` is what
// the tiles are built from: the page marks a layer that it hides or shows with `keep`, and the rules stay as they were.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {layerRules} from '../../src/engine/rules.ts';

const same = (a: any, b: any) => JSON.stringify(layerRules(a)) === JSON.stringify(layerRules(b));
const layer = (visibility?: unknown, keep?: boolean) => ({id: 's', type: 'symbol', source: 'v', layout: {'text-field': 'A', ...visibility !== undefined && {visibility}}, ...keep && {keep}});

test('to hide a visible layer for the first time, and to show it again, keeps the rules of the tiles', () => {
    assert.ok(same(layer(), layer('none', true)), 'the first hide');
    assert.ok(same(layer('visible'), layer('none', true)), 'the first hide of a layer that the style names as visible');
    assert.ok(same(layer('none', true), layer('visible', true)), 'shown again');
    assert.ok(same(layer(), layer('visible')));
});

test('a layer that the style hides and the page has not shown is not in the tiles: to show it builds them', () => {
    assert.ok(!same(layer('none'), layer('visible', true)));
    assert.ok(!same(layer('none'), layer()));
});

test('a visibility that is an expression is part of the rules', () => {
    const byState = ['case', ['global-state', 'on'], 'visible', 'none'];
    assert.ok(!same(layer(byState), layer()));
    assert.ok(!same(layer(byState), layer(['case', ['global-state', 'off'], 'visible', 'none'])));
});
