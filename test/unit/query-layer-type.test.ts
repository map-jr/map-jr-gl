// A circle layer finds a feature at its vertices only, and a fill layer never finds a point, as in MapLibre GL JS
// (`circleIntersection`, `polygonIntersectsMultiPolygon`) (#4256).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {queryGeoJSON} from '../../src/compat/sync-query.ts';

const data = {type: 'FeatureCollection', features: [
    {type: 'Feature', properties: {name: 'point'}, geometry: {type: 'Point', coordinates: [0, 0]}},
    {type: 'Feature', properties: {name: 'polygon'}, geometry: {type: 'Polygon', coordinates: [[[-10, -10], [10, -10], [10, 10], [-10, 10], [-10, -10]]]}},
]};
const names = (kind: 'circle' | 'fill' | undefined, at: number[]) => {
    const tr = new Transform();
    tr.width = 800; tr.height = 600; tr.set([0, 0], 2, 0, 0);
    const [x, y] = tr.project(at[0], at[1]);
    return queryGeoJSON('s', {data}, tr, [x - 1, y - 1, x + 1, y + 1], [{layer: 'l', radius: kind === 'circle' ? 5 : 0, kind}]).map(f => f.properties.name).sort();
};

test('a circle layer finds a polygon at its vertices and not inside it', () => {
    assert.deepEqual(names(undefined, [5, 0]), ['polygon']);
    assert.deepEqual(names('circle', [5, 0]), []);
    assert.deepEqual(names('circle', [10, 10]), ['polygon']);
    assert.deepEqual(names('circle', [0, 0]), ['point']);
});

test('a fill layer finds a polygon and never a point', () => {
    assert.deepEqual(names(undefined, [0, 0]).includes('point'), true);
    assert.deepEqual(names('fill', [0, 0]), ['polygon']);
    assert.deepEqual(names('fill', [5, 0]), ['polygon']);
});
