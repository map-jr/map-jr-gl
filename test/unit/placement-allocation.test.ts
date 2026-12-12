// What the placement of labels allocates (#3380). While the map moves, `placing` runs in each frame over every label
// near the view. Functions made in the loop of the labels (and the object that kept their values), lists for each
// candidate and each point of a line, and keys made of text made about 300 KB of the 0.9 MB of garbage of each frame of
// OpenFreeMap Liberty at New York (in the heap sampling profile of the browser). The test counts the bytes that the
// sampling heap profiler of V8 sees in `placing` and the functions that it calls, for the labels of four tiles of New
// York placed many times, for each label that it places. (Most labels of the tiles are tried and not placed, so this is
// far more than a placed label keeps.) In Node 22 that was about 50,000 bytes before #3380 and about 22,000 after.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Session} from 'node:inspector/promises';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {EstimateShaper} from '../../src/labels/text.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';

test('placing: the labels of a street map allocate less than 35,000 bytes for each placed label', async () => {
    const TILE = {z: 14, x: 4823, y: 6160}, n = 2 ** TILE.z;
    const layers = [
        {id: 'roads', type: 'symbol', source: 's', 'source-layer': 'transportation_name', layout: {'text-field': '{name}', 'symbol-placement': 'line', 'text-size': 13}},
        {id: 'shields', type: 'symbol', source: 's', 'source-layer': 'transportation_name', layout: {'text-field': '{ref}', 'symbol-placement': 'line', 'icon-image': 'shield', 'icon-text-fit': 'both', 'text-size': 10}},
        {id: 'pois', type: 'symbol', source: 's', 'source-layer': 'poi', layout: {'text-field': '{name}', 'text-size': 12, 'icon-image': 'dot', 'text-anchor': 'top', 'text-offset': [0, 0.6], 'text-optional': true}},
        {id: 'houses', type: 'symbol', source: 's', 'source-layer': 'housenumber', layout: {'text-field': '{housenumber}', 'text-size': 9}},
        {id: 'places', type: 'symbol', source: 's', 'source-layer': 'place', layout: {'text-field': '{name}', 'text-size': 16}},
    ].map(l => compileLayer(l as never)!);
    // (Each tile has labels of its own, as on a map: the same fixture, built once for each.)
    const bytes0 = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url))), tiles = new Map<string, {labels: ReturnType<typeof buildTile>['labels']}>();
    const ids = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([dx, dy]) => ({z: TILE.z, x: TILE.x + dx, y: TILE.y + dy, w: 0, key: `${TILE.z}/${TILE.x + dx}/${TILE.y + dy}`}));
    const sprite: Record<string, object> = {shield: {x: 0, y: 0, width: 24, height: 18, pixelRatio: 1, stretchX: [[4, 20]], stretchY: [[4, 14]], content: [4, 4, 20, 14]}, dot: {x: 30, y: 0, width: 12, height: 12, pixelRatio: 1}};
    const tr = new Transform();
    tr.width = 1000; tr.height = 700;
    tr.set([(TILE.x + 1) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (TILE.y + 1) / n))) * 180 / Math.PI], 14.6, 0, 0);
    for (const id of ids) tiles.set(id.key, {labels: buildTile(bytes0, TILE.z, layers, false).labels});
    const shaper = new EstimateShaper(), items = renderItems(tr, ids, key => tiles.get(key));
    const place = () => placeLabels(tr, items, layers, shaper, new CollisionGrid(), name => sprite[name] as never);
    const placed = place().length;
    assert.ok(placed > 300, `${placed} labels placed`);
    for (let i = 0; i < 30; i++) place();
    const session = new Session();
    session.connect();
    await session.post('HeapProfiler.startSampling', {samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true});
    const runs = 30;
    for (let i = 0; i < runs; i++) place();
    const {profile} = await session.post('HeapProfiler.stopSampling');
    session.disconnect();
    let bytes = 0;
    const walk = (node: typeof profile.head, inside: boolean) => {
        inside ||= node.callFrame.functionName === 'placing';
        if (inside) bytes += node.selfSize;
        for (const c of node.children) walk(c, inside);
    };
    walk(profile.head, false);
    const each = bytes / runs / placed;
    assert.ok(each < 35000, `placing allocates ${(bytes / runs / 1e3).toFixed(0)} KB for ${placed} labels (${each.toFixed(0)} bytes for each)`);
});
