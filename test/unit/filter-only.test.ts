// `filterOnly` of src/tiles/value-index.ts: a feature that passes the filter has one of the values that it names.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileFilter} from '../../src/style/expr.ts';
import {filterOnly} from '../../src/tiles/value-index.ts';

const FILTERS: [unknown, {key: string; values: unknown[]} | null][] = [
    [['==', 'class', 'minor'], {key: 'class', values: ['minor']}],
    [['in', 'class', 'minor', 'service', 'minor'], {key: 'class', values: ['minor', 'service']}],
    [['all', ['==', '$type', 'LineString'], ['in', 'class', 'a', 'b'], ['!=', 'brunnel', 'tunnel']], {key: 'class', values: ['a', 'b']}],
    [['all', ['in', 'class', 'a', 'b'], ['==', 'level', 2]], {key: 'level', values: [2]}],
    [['==', ['get', 'class'], 'path'], {key: 'class', values: ['path']}],
    [['==', 'path', ['get', 'class']], {key: 'class', values: ['path']}],
    [['all', ['match', ['get', 'class'], ['a', 'b'], true, 'c', false, 'd', true, false], ['has', 'name']], {key: 'class', values: ['a', 'b', 'd']}],
    [['in', ['get', 'class'], ['literal', ['a', 1, true]]], {key: 'class', values: ['a', 1, true]}],
    // Filters that name no such property.
    [['!=', 'class', 'minor'], null], [['!in', 'class', 'a'], null], [['any', ['==', 'class', 'a'], ['==', 'class', 'b']], null],
    [['==', '$type', 'Point'], null], [['==', '$id', 3], null], [['none', ['==', 'class', 'a']], null], [['has', 'class'], null],
    [['==', 'class', null], null], [['==', ['get', 'a'], ['get', 'b']], null], [['match', ['get', 'class'], 'a', true, true], null],
    [['match', ['get', 'class'], 'a', 'yes', false], null], [['in', ['get', 'class'], 'abc'], null], [['==', ['get', 'class', ['get', 'o']], 'a'], null],
    [['!', ['==', ['get', 'class'], 'a']], null], [['==', ['zoom'], 3], null], [undefined, null], [['all'], null],
    [['in', 'class', ...Array.from({length: 17}, (_, i) => 'v' + i)], null],
];

test('filterOnly names the property and its values, or nothing', () => {
    for (const [filter, want] of FILTERS) assert.deepEqual(filterOnly(filter), want, JSON.stringify(filter));
});

test('a feature that passes a filter has one of the values of filterOnly', () => {
    const values = ['a', 'b', 'c', 'd', 'minor', 'service', 'path', 1, 2, '1', true, false, null, undefined, 'tunnel', 'constructor'];
    let seed = 3, passed = 0;
    const rnd = (n: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
    for (const [filter, only] of FILTERS) {
        if (!only) continue;
        const test = compileFilter(filter)!;
        for (let i = 0; i < 400; i++) {
            const properties: Record<string, unknown> = {};
            for (const key of ['class', 'level', 'brunnel', 'name']) { const v = values[rnd(values.length)]; if (v !== undefined) properties[key] = v; }
            const f = {type: 1 + rnd(3), id: i, properties, geometry: () => 0};
            if (!test({zoom: 14, f: f as never})) continue;
            passed++;
            assert.ok(only.values.includes(properties[only.key]), `${JSON.stringify(filter)} passes ${JSON.stringify(properties)}`);
        }
    }
    assert.ok(passed > 100, `${passed} features passed`);
});

test('buildTile gives the same tile with and without the values of filterOnly', async () => {
    const {buildTile} = await import('../../src/tiles/tile.ts'), {compileLayer} = await import('../../src/style/style.ts');
    let seed = 11;
    const rnd = (n: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
    const classes = ['minor', 'service', 'path', 'primary', 'rail'];
    const features = Array.from({length: 300}, (_, i) => {
        const type = 1 + rnd(3), x = rnd(8000), y = rnd(8000), cls = classes[rnd(classes.length)];
        const ring = type === 1 ? [x, y] : type === 2 ? [x, y, x + 40, y + 10, x + 80, y + 60] : [x, y, x + 50, y, x + 50, y + 50, x, y + 50, x, y];
        return {type, id: i, properties: {class: cls, name: 'n' + i, rank: rnd(5)}, geometry(_: number, coords: number[], ends: number[]) { coords.push(...ring); ends.push(coords.length / 2); return 1; }};
    });
    const layers = [
        {id: 'a', type: 'line', source: 's', 'source-layer': 'roads', filter: ['all', ['==', '$type', 'LineString'], ['in', 'class', 'minor', 'service']], paint: {'line-width': ['get', 'rank']}},
        {id: 'b', type: 'fill', source: 's', 'source-layer': 'roads', filter: ['==', ['get', 'class'], 'rail'], paint: {'fill-color': ['match', ['get', 'rank'], 1, '#f00', '#00f']}},
        {id: 'c', type: 'circle', source: 's', 'source-layer': 'roads', filter: ['match', ['get', 'class'], ['path', 'primary'], true, false], layout: {'circle-sort-key': ['get', 'rank']}},
        {id: 'd', type: 'symbol', source: 's', 'source-layer': 'roads', filter: ['==', 'class', 'primary'], layout: {'text-field': '{name}'}},
        {id: 'e', type: 'line', source: 's', 'source-layer': 'roads', filter: ['!=', 'class', 'rail']},
    ].map(l => compileLayer(l as never));
    assert.deepEqual(layers.map(l => !!l.only), [true, true, true, true, false]);
    const data = () => ({roads: {features}}) as never;
    const withIndex = buildTile(data(), 14, layers, false), without = buildTile(data(), 14, layers.map(l => ({...l, only: undefined})), false);
    assert.ok(Object.keys(withIndex.layers).length >= 4 && withIndex.labels.d.length > 10);
    assert.deepEqual(withIndex, without);
});
