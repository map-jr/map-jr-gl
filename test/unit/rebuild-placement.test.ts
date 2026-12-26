// A tile that is built again in place starts the placement of the labels only when it has something that the placement
// reads, before or after: labels, icons that labels avoid, or elevation data (#2980). A GeoJSON source of circles that
// got `setData` in each frame placed all labels of the map in each frame.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Engine} from '../../src/engine/engine.ts';

type IR = {labels: Record<string, unknown[]>; icons?: Record<string, {avoid?: boolean}>; empty?: true};

/** Builds the tile `key` again from `next`, over a tile built from `before`, and counts the placements and the frames. */
async function rebuild(before: IR | null, next: IR, sparse = false) {
    let placed = 0, frames = 0;
    const gl = (ir: IR) => ({labels: ir.labels, batches: {}, icons: ir.icons && Object.fromEntries(Object.entries(ir.icons).map(([k, src]) => [k, {src}]))});
    const t: any = {state: 'ok', used: 1, band: 0, gl: before && gl(before)};
    const e = Object.assign(Object.create(Engine.prototype), {
        backends: [{load: async () => next}], nextReq: 1, nextBackend: 0, tilesVersion: 0, reloaded: new Map(),
        tiles: new Map([['s|1/0/0', t]]), style: {sources: {s: {type: 'geojson', sparse}}},
        renderer: {createTile: gl, destroyTile() {}},
        build: () => ({}), sized: (_: unknown, g: unknown) => g, tapTile() {}, emit() {},
        invalidate() { placed++; }, repaint() { frames++; },
    });
    e.rebuild('s', {z: 1, x: 0, y: 0, w: 0, key: '1/0/0'}, 's|1/0/0', t);
    for (let i = 0; i < 5; i++) await Promise.resolve();
    assert.equal(placed + frames, 1, 'the rebuild asks for one frame');
    return placed;
}

const none: IR = {labels: {}}, label: IR = {labels: {names: [{}]}};

test('rebuild: a tile without labels in place of one without labels places no labels', async () => {
    assert.equal(await rebuild(none, none), 0);
    // (A layer of labels with no label in this tile, and icons that labels do not avoid, change nothing either.)
    assert.equal(await rebuild({labels: {names: []}}, {labels: {names: []}, icons: {pins: {avoid: false}}}), 0);
});

test('rebuild: a tile with labels or with icons that labels avoid, before or after, places the labels again', async () => {
    assert.equal(await rebuild(none, label), 1);
    assert.equal(await rebuild(label, none), 1);
    assert.equal(await rebuild(label, label), 1);
    assert.equal(await rebuild(none, {labels: {}, icons: {pins: {avoid: true}}}), 1);
    assert.equal(await rebuild({labels: {}, icons: {pins: {avoid: true}}}, none), 1);
    // (A tile that was not drawn yet, and a tile that the server has no more, where an ancestor stands in, change which tile is drawn.)
    assert.equal(await rebuild(null, none), 1);
    assert.equal(await rebuild(none, {labels: {}, empty: true}, true), 1);
});
