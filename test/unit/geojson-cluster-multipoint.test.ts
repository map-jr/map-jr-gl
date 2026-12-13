// The positions of a MultiPoint are clustered one by one, as in MapLibre GL JS (#4258).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareSource} from '../../src/tiles/geojson.ts';

test('cluster: a MultiPoint of three close points gives one cluster of three', () => {
    const data = {type: 'Feature', id: 7, properties: {name: 'a'}, geometry: {type: 'MultiPoint', coordinates: [[0, 0], [0.0001, 0], [0, 0.0001]]}};
    const {clusters, features} = prepareSource(data, {cluster: true});
    assert.equal(features.length, 0);
    const top = clusters!.at(0)!;
    assert.equal(top.length, 1);
    assert.equal(top[0].properties.point_count, 3);
    const leaves = clusters!.leaves(top[0].properties.cluster_id as number);
    assert.equal(leaves.length, 3);
    assert.equal(leaves[0].properties.name, 'a');
    assert.equal(leaves[0].id, 7);
});
