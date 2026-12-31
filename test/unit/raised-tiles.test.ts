// The tiles that the globe needs only for symbols that `symbol-height-offset` raises (#6025, src/geo/raised-tiles.ts).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EXTENT, mercX, mercY, type TileID} from '../../src/geo/geo.ts';
import {EngineTransform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {withRaised} from '../../src/geo/raised-tiles.ts';

const make = (center: [number, number], zoom: number, bearing: number, pitch: number, stops = [11, 1, 12, 0]) => {
    const tr = new EngineTransform();
    tr.width = tr.height = 500; tr.maxPitch = 179;
    tr.globe = globe; tr.globeStops = stops;
    tr.set(center, zoom, bearing, pitch);
    return tr;
};
const holder = (tiles: TileID[], mx: number, my: number) => tiles.filter(t => Math.floor(mx * 2 ** t.z) === t.x && Math.floor(my * 2 ** t.z) === t.y);
const PLACE: TileID = {z: 0, x: 0, y: 0, w: 0, key: '0/0/0'};

test('globe: a symbol 500 km high has its tile while the ground of that tile is out of view (#6025)', () => {
    const mx = mercX(2.3522), my = mercY(45.9188);
    for (const [center, zoom, bearing, pitch] of [[[2.3522, 52.0566], 4.3, 180, 95], [[2.3522, 52.0566], 4.3, 179.9, 95], [[-6, 46], 4.3, 90, 95], [[12, 42], 4.5, -60, 93], [[2.3, 39], 4.2, 0, 95]] as [[number, number], number, number, number][]) {
        const tr = make(center, zoom, bearing, pitch), base = tr.tileCover(0, 18), all = withRaised(tr, base, 5e5, 0, 18, 512);
        assert.equal(holder(base, mx, my).length, 0, `${center} ${bearing}: the ground is out of view`);
        assert.equal(holder(all, mx, my).length, 1, `${center} ${bearing}: the symbol has a tile`);
    }
});

test('globe: in random views each raised point on the screen has one tile, the tiles in view stay, and at most 48 more come (#6025)', () => {
    let seed = 7, points = 0, late = 0;
    const r = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    for (let i = 0; i < 600; i++) {
        const tr = make([r() * 360 - 180, r() * 160 - 80], r() * 11, r() * 360, r() * 100), high = [1e3, 3e4, 5e5, 2e6][i % 4], ground = i % 3 ? 0 : 3000 * r();
        if (i % 2) { tr.roll = r() * 360 - 180; tr.padding = [r() * 100, r() * 100, r() * 100, r() * 100]; }
        // (3D terrain: the ground is at `ground` everywhere.)
        if (ground) { tr.heightAt = () => ground; tr.elevation = ground; tr.groundRange = [ground, ground]; }
        const base = tr.tileCover(0, 18), all = withRaised(tr, base, high, 0, 18, 512), where = `${tr.lng},${tr.lat} zoom ${tr.zoom} bearing ${tr.bearing} pitch ${tr.pitch} height ${high}`;
        assert.deepEqual(all.slice(0, base.length), base, where);
        assert.ok(all.length <= base.length + 48, where);
        assert.equal(withRaised(tr, base, 0, 0, 18, 512), base);
        const c = Math.hypot(...globe.frame(tr).cam), reach = Math.acos(Math.min(1, 1 / c)) + Math.acos(1 / (1 + (high + ground) / 6371008.8)), RAD = Math.PI / 180;
        for (let k = 0; k < 100; k++) {
            const a = r() * 2 * Math.PI, d = reach * (k % 2 ? Math.sqrt(r()) : 10 ** (-4 * r())), h = ground + high * (k % 3 ? 1 : r());
            const lat = Math.asin(Math.sin(tr.lat * RAD) * Math.cos(d) + Math.cos(tr.lat * RAD) * Math.sin(d) * Math.cos(a));
            const lng = tr.lng + Math.atan2(Math.sin(a) * Math.sin(d) * Math.cos(tr.lat * RAD), Math.cos(d) - Math.sin(tr.lat * RAD) * Math.sin(lat)) / RAD;
            if (Math.abs(lat / RAD) > 85) continue;
            const mx = mercX(lng) - Math.floor(mercX(lng)), my = mercY(lat / RAD), [x, y, w] = tr.projectTile(PLACE, mx * EXTENT, my * EXTENT, h);
            if (!(w > 0) || x < 0 || y < 0 || x > tr.width || y > tr.height || globe.hidden(tr, mx, my, 0, h)) continue;
            points++; late += +!holder(base, mx, my).length;
            assert.equal(holder(all, mx, my).length, 1, `${where}: ${lng},${lat / RAD}`);
        }
    }
    assert.ok(points > 10000 && late > 200, `${points} points on the screen, ${late} of them without a tile in view`);
});
