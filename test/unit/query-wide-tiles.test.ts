// The tiles that a query asks on a flat tilted map (`tilesUnderBox` of src/tiles/query.ts) when the rectangle, grown by the reach of
// labels or circles, reaches near the horizon: those of the view that it touches (#5723), as for each rectangle (#5772). And on the globe, for a large rectangle (#5784).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {pitchedCircles, tilesUnderBox} from '../../src/tiles/query.ts';
import * as globe from '../../src/geo/globe.ts';

test('a query of a rectangle that reaches near the horizon asks drawn tiles and does not throw (#5723)', () => {
    const src = {minzoom: 0, maxzoom: 14, tileSize: 512};
    for (const [zoom, pitch, bearing] of [[5, 60, 0], [10, 70, 40], [10, 85, 0]]) {
        const tr = new Transform();
        tr.width = 800; tr.height = 600; tr.maxPitch = 85;
        tr.set([8, 47], zoom, bearing, pitch);
        const drawn = tr.tileCover(0, 14), view = `${zoom} ${pitch} ${bearing}`;
        const tiles = tilesUnderBox(tr, [-453, -453, 1253, 1053], src, 0, true);
        assert.ok(tiles.every(t => drawn.some(d => d.z === t.z && d.x === t.x && d.y === t.y)), `${view}: only drawn tiles`);
        // The box has the whole screen, so each drawn tile under a point of the screen is asked.
        for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
            const [mx, my] = tr.screenToGround(100 * i, 75 * j);
            const d = drawn.find(d => Math.floor(mx * 2 ** d.z) === d.x && Math.floor(my * 2 ** d.z) === d.y);
            if (d) assert.ok(tiles.some(t => t.z === d.z && t.x === d.x && t.y === d.y), `${view}: ${d.key}`);
        }
    }
});

test('a query on a flat map asks the drawn tile under each point of the screen, and no other tile (#5772)', () => {
    let seed = 11, checked = 0;
    const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let k = 0; k < 400; k++) {
        const tr = new Transform(), src = {minzoom: k % 5 ? 0 : 6, maxzoom: k % 3 ? 14 : 8, tileSize: 512};
        tr.width = 800; tr.height = 600; tr.maxPitch = 85;
        const view = [[random() * 360 - 180, random() * 140 - 70], random() * 16, random() * 360, k % 4 ? random() * 85 : 0, k % 6 ? 0 : random() * 180 - 90] as const;
        tr.set(...view as any);
        const drawn = tr.tileCover(src.minzoom, src.maxzoom, 512), of = (t: {z: number; x: number; y: number}) => `${t.z}/${t.x}/${t.y}`, keys = new Set(drawn.map(of)), whole = tilesUnderBox(tr, [0, 0, 800, 600], src);
        assert.ok(whole.every(t => keys.has(of(t))), JSON.stringify(view));
        for (let i = 0; i < 20; i++) {
            const x = random() * 800, y = random() * 600, [lng, lat] = tr.unproject(x, y), [px, py] = tr.project(lng, lat), mx = tr.proj.x(lng, lat), my = tr.proj.y(lng, lat);
            const under = drawn.filter(t => { const n = 2 ** t.z; return Math.floor(mx * n) === t.x + t.w * n && Math.floor(my * n) === t.y; }), tiles = tilesUnderBox(tr, [x, y, x, y], src), at = `${JSON.stringify(view)} at ${x}, ${y}`;
            assert.ok(tiles.every(t => keys.has(of(t))), at);
            // (A point in the sky has no place.)
            if (y - tr.cy < -tr.cameraDistance / Math.tan(tr.pitch * Math.PI / 180) && !tr.roll) assert.equal(tiles.length, 0, at);
            if (Math.hypot(px - x, py - y) > 0.5) continue;
            if (!under.length) continue;
            checked++;
            assert.deepEqual(tiles.map(of), under.map(of), at);
            assert.ok(whole.some(t => of(t) === of(under[0])), at);
        }
    }
    assert.ok(checked > 4000, String(checked));
});

test('a query of a large rectangle on the globe asks each tile only for the ground near it, and leaves out no place (#5784)', () => {
    // (The same views in each run.)
    let seed = 7;
    const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, inside = (v: number, a: number, b: number) => v >= a - 1 && v <= b + 1;
    let asked = 0, all = 0, checked = 0;
    for (let k = 0; k < 400; k++) {
        const tr: any = new Transform();
        [tr.width, tr.height] = k % 2 ? [375, 700] : [1300, 800]; tr.maxPitch = 85; tr.globe = globe; tr.globeStops = [0, 1];
        const view = [[random() * 360 - 180, random() * 170 - 85], random() * 9, random() * 360, k % 3 ? random() * 85 : 0, k % 4 ? 0 : random() * 180 - 90];
        tr.set(...view);
        const pad = random() * (k % 5 ? 60 : 500), box = [-pad, -pad, tr.width + pad, tr.height + pad], tiles = tilesUnderBox(tr, box, {minzoom: 0, maxzoom: 14, tileSize: 512}, 0, true);
        const drawn = tr.tileCover(0, 14, 512);
        // (A tile that is asked twice gives a feature without an id two times.)
        assert.equal(new Set(tiles.map(t => `${t.z}/${t.x}/${t.y}`)).size, tiles.length, JSON.stringify(view));
        const side = (a: number, b: number) => Math.max(0, Math.min(4096, b) - Math.max(0, a)) / 4096;
        for (const {box: b} of tiles) asked += side(b[0], b[2]) * side(b[1], b[3]);
        all += drawn.length;
        for (let i = 0; i < 100; i++) {
            const x = i % 4 ? box[0] + random() * (box[2] - box[0]) : box[i % 8 ? 0 : 2], y = box[1] + random() * (box[3] - box[1]), [lng, lat] = tr.unproject(x, y), [px, py] = tr.project(lng, lat);
            const mx = tr.proj.x(lng, lat), my = tr.proj.y(lng, lat), at = (t: {z: number; x: number; y: number}) => { const n = 2 ** t.z; return [(((mx % 1) + 1) % 1 * n - t.x) * 4096, (my * n - t.y) * 4096]; };
            // (A place that the map does not show there, or that is in no tile that the map draws.)
            if (Math.hypot(px - x, py - y) > 0.5 || Math.abs(lat) > 85 || globe.hidden(tr, mx, my) || !drawn.some((t: any) => at(t).every(v => v >= 0 && v <= 4096))) continue;
            checked++;
            assert.ok(tiles.some(t => { const [u, v] = at(t); return inside(u, 0, 4096) && inside(v, 0, 4096) && inside(u, t.box[0], t.box[2]) && inside(v, t.box[1], t.box[3]); }), `${JSON.stringify(view)} in ${box}: no tile is asked for ${lng}, ${lat}`);
        }
    }
    assert.ok(checked > 10000, String(checked));
    // (Before the fix each tile was asked for all of its ground: 1.)
    assert.ok(asked / all < 0.8, String(asked / all));
});

// A circle of a tilted map grows toward the camera, so a circle of a feature below the screen can cover a point far up, also in the sky.
test('a query on a tilted map asks the tile of each circle that reaches the point, also from below the screen and into the sky (#5772)', () => {
    let seed = 5, checked = 0, below = 0, sky = 0;
    const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, src = {minzoom: 0, maxzoom: 14, tileSize: 512};
    for (let k = 0; k < 300; k++) {
        const tr = new Transform();
        tr.width = 800; tr.height = 600; tr.maxPitch = 85;
        tr.set([random() * 360 - 180, random() * 140 - 70], 3 + random() * 12, random() * 360, 55 + random() * 30, k % 3 ? 0 : random() * 90 - 45);
        const r = 10 + random() * 200, set = {layer: 'c', sourceLayer: '', radius: r, pitch: [false, true] as [boolean, boolean]};
        for (const t of tr.tileCover(0, 14, 512)) for (let j = 0; j < 8; j++) {
            const n = 2 ** t.z, u = random(), v = random(), mx = (t.x + u) / n + t.w, my = (t.y + v) / n;
            const depth = tr.perspectiveAt(mx, my), [sx, sy] = tr.mercToScreen(mx, my);
            if (!(depth > 0)) continue;
            // (A point of the screen that the circle of this place covers.)
            const a = random() * 2 * Math.PI, d = random() * 0.98 * r * depth, x = sx + Math.cos(a) * d, y = sy + Math.sin(a) * d;
            if (!(x >= 0 && x <= 800 && y >= 0 && y <= 600)) continue;
            const q = pitchedCircles(tr, [x, y, x, y], [set])!, tiles = tilesUnderBox(tr, q.box, src, 0, true, undefined, q.near);
            checked++;
            if (sy > 600) below++;
            if (tr.rolled(x - tr.cx, y - tr.cy, true)[1] < -tr.cameraDistance / Math.tan(tr.pitch * Math.PI / 180)) sky++;
            assert.ok(tiles.some(a => a.z === t.z && a.x === t.x && a.y === t.y && u * 4096 >= a.box[0] - 1 && u * 4096 <= a.box[2] + 1 && v * 4096 >= a.box[1] - 1 && v * 4096 <= a.box[3] + 1),
                `zoom ${tr.zoom} pitch ${tr.pitch} roll ${tr.roll}, radius ${r}: the circle at ${sx}, ${sy} covers ${x}, ${y}`);
        }
    }
    assert.ok(checked > 3000 && below > 100 && sky > 100, `${checked} ${below} ${sky}`);
});

test('a query of a point in the sky asks no tile without a circle (#5772)', () => {
    const tr = new Transform();
    tr.width = 800; tr.height = 600; tr.maxPitch = 85;
    tr.set([8, 47], 10, 0, 85);
    for (const pad of [0, 50]) assert.deepEqual(tilesUnderBox(tr, [400, 100, 400, 100], {minzoom: 0, maxzoom: 14, tileSize: 512}, pad).filter(t => t.box.every(Number.isFinite)), [], String(pad));
});

// From a globe to a flat projection, or from one flat projection to another, the camera and `globeness` can stay as they are.
test('a new projection gives other tiles to a query with the same camera (#5772)', () => {
    const tr: any = new Transform(), src = {minzoom: 0, maxzoom: 14, tileSize: 512};
    tr.width = 800; tr.height = 600; tr.globeStops = [0, 1];
    tr.set([10, 0], 3);
    for (const z of [3, 2, 3]) {
        tr.globe = {...globe, covering: () => [{z, x: 2 ** (z - 1), y: 2 ** (z - 1), w: 0, key: `${z}/${2 ** (z - 1)}/${2 ** (z - 1)}`}]};
        assert.deepEqual(tilesUnderBox(tr, [0, 0, 800, 600], src).map(t => t.z), [z]);
    }
});
