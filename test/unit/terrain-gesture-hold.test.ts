// What a gesture and an animation hold at a point of the screen with 3D terrain (`hold` of src/geo/geo.ts, #5963).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Transform} from '../../src/geo/geo.ts';

test('3D terrain: a gesture at any point of the screen moves the map a little, and one that changes nothing leaves it (#5963)', () => {
    let steep = 0, skies = 0, lowered = 0;
    for (const zoom of [12, 13, 14.5]) for (const pitch of [40, 60, 80, 85]) {
        const tr = new Transform();
        tr.width = 800; tr.height = 600; tr.maxPitch = 85;
        tr.set([0.044, 10.04], zoom, 0, pitch);
        const x0 = tr.mx, y0 = tr.my;
        // (A peak of 4,000 m north of the center.)
        tr.heightAt = (mx, my) => 4000 * Math.exp(-(((mx - x0) / 8e-5) ** 2) - ((my - y0 + 2.5e-4) / 8e-5) ** 2);
        tr.groundRange = [0, 4000]; tr.elevation = tr.heightAt(x0, y0);
        const copy = (z: number, p = pitch) => { const t = Object.assign(new Transform(), tr); t.set(undefined, z, undefined, p); return t; };
        const moved = (t: Transform) => Math.hypot(t.mx - x0, t.my - y0) * tr.worldSize;
        const camera = tr.cameraPosition()[2];
        // (On flat ground a zoom about a point at the horizon moves the center by half of the way to it.)
        const edge = tr.screenToMerc(tr.cx, 0, 0), far = Math.hypot(edge[0] - x0, edge[1] - y0) * tr.worldSize;
        // (The height of the ground that the line of sight meets first. It goes from the camera through the plane at the height of the center.)
        const [ex, ey, eh] = tr.cameraPosition(), seen = (px: number, py: number) => {
            const [qx, qy] = tr.screenToMerc(px, py, 0, true);
            let h = 0;
            for (let i = 1; i < 20000; i++) { const t = i / 5000; h = tr.heightAt!(ex + (qx - ex) * t, ey + (qy - ey) * t); if (h >= eh + (tr.elevation - eh) * t) break; }
            return h;
        };
        for (let px = 20; px < 800; px += 95) for (let py = 4; py < 600; py += 11) {
            const view = `zoom ${zoom}, pitch ${pitch}, ${px},${py}`, sky = py - tr.cy < -tr.horizon(), ground = sky ? 0 : seen(px, py), gesture = tr.hold(px, py);
            for (const [name, hold] of [['gesture', gesture], ['animation', tr.hold(px, py, tr)]] as const) {
                const still = copy(zoom);
                still.setLocationAt(...hold);
                assert.ok(moved(still) < 1e-3, `${view}: a ${name} that changes nothing moves the map by ${moved(still)}`);
            }
            for (const to of [copy(zoom + 1), copy(zoom + 2), copy(zoom - 1)]) {
                to.setLocationAt(...tr.hold(px, py, copy(to.zoom)));
                assert.ok(moved(to) <= 2 * far, `${view}: an animation to zoom ${to.zoom} moves the map by ${moved(to)}, and the horizon is ${far} away`);
            }
            // A point above the horizon holds the center, and so does ground higher than 90% of the height of the camera. Lower ground is held. At the end
            // of a zoom in by one level the camera is at half of the height, so the point that is held is not higher than 45% of it, and ground higher
            // than 56% holds the center.
            const center = [tr.cx, tr.cy, tr.elevation], high = (ground - tr.elevation) / (camera - tr.elevation), zoomIn = tr.hold(px, py, copy(zoom + 1));
            const isGround = (held: number[]) => held[2] === px && held[3] === py && Math.abs(held[4] - ground) < 30;
            if (sky) skies++;
            else if (high > 0.6) steep++;
            if (sky) assert.deepEqual(gesture.slice(2), center, view);
            if (sky || high > 0.6) assert.deepEqual(zoomIn.slice(2), center, view);
            if (!sky && high < 0.85) assert.ok(isGround(gesture as number[]), `${view}: ${gesture}, and the ground is ${ground}`);
            if (!sky && high < 0.4) assert.ok(isGround(zoomIn as number[]), `${view}: ${zoomIn}, and the ground is ${ground}`);
            if (!sky && high > 0.48 && high < 0.53) lowered++, assert.ok(zoomIn[2] === px && zoomIn[3] === py && Math.abs(zoomIn[4]! - tr.elevation - 0.45 * (camera - tr.elevation)) < 1, `${view}: ${zoomIn}`);
        }
    }
    assert.ok(steep > 0 && lowered > 0 && skies > 20, `${steep} points about as high as the camera, ${lowered} lowered, ${skies} above the horizon`);
});

test('3D terrain: a camera less than one meter above level ground holds the ground, and not the center (#5963)', () => {
    const tr = new Transform();
    tr.width = 400; tr.height = 300; tr.maxPitch = 85; tr.maxZoom = 24;
    tr.set([0, 0], 23, 0, 85);
    tr.heightAt = () => 500; tr.groundRange = [500, 500]; tr.elevation = 500;
    assert.ok(tr.cameraPosition()[2] - 500 < 1);
    assert.deepEqual(tr.hold(200, 250).slice(2, 4), [200, 250]);
});
