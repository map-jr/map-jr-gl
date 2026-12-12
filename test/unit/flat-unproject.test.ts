// `unproject` in the flat projections of reproject.ts gives the place that `project` puts back on the point, within 1 px,
// for each point of the view that shows a place of the world, also at a pitch of 60 (#2924). In the zoom range where
// the plane mixes with Mercator, the start of Newton's method could be past the latitude of Mercator, where the method
// stopped at once, or far from the place near the top of a pitched view: a place missed the point by 24 to 1,900 px.
// (From zoom 8 the map is Mercator and does not use the plane.)
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {globeStops} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {of} from '../../src/geo/reproject.ts';

const W = 1000, H = 640;

for (const name of ['equirectangular', 'equal-earth']) {
    test(`unproject ${name} at pitch 60: project gives the point back within 1 px`, () => {
        for (const zoom of [1, 3, 5, 6, 7]) for (const lat0 of [0, 50, 80]) {
            const tr = new Transform();
            tr.width = W; tr.height = H; tr.globeStops = globeStops(name); tr.flat = name;
            tr.globe = of(name) as unknown as Transform['globe'];
            tr.set([10, lat0], zoom, 20, 60, 0);
            // Places of the world on a grid over the view: each place that is on the screen comes back to its point.
            const [w, s, e, n] = zoom <= 3 ? [-180, -85, 180, 85] : tr.globe!.bounds(tr), south = Math.max(-85, s - 1), north = Math.min(85, n + 1);
            let count = 0;
            for (let i = 0; i <= 80; i++) for (let j = 0; j <= 80; j++) {
                const [x, y] = tr.project(w - 1 + (e - w + 2) * i / 80, south + (north - south) * j / 80);
                if (!(x >= 0 && x <= W && y >= 0 && y <= H)) continue;
                const [lng, lat] = tr.unproject(x, y), [x2, y2] = tr.project(lng, lat);
                assert.ok(Math.hypot(x2 - x, y2 - y) < 1, `${name} zoom ${zoom} center latitude ${lat0}: the point ${x.toFixed(1)}, ${y.toFixed(1)} gives ${lng}, ${lat}, which is at ${x2.toFixed(1)}, ${y2.toFixed(1)}`);
                count++;
            }
            assert.ok(count > 0, `${name} zoom ${zoom} center latitude ${lat0}: no place on the screen`);
        }
    });
}
