// Text on the ground in the flat projections of reproject.ts (#2775). The plane is not conformal, and text on the
// ground keeps its shape and its size on the sphere, as on the globe: equirectangular at 60° N is twice as wide as tall,
// and the text is not.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {globeStops} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {of} from '../../src/geo/reproject.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const id = {z: 0, x: 0, y: 0, w: 0, key: '0/0/0'};

/** The placed labels of `geometry`, in the projection `name` (as the engine has it), on a view of 800 pixels at zoom 2. */
function place(name: string, geometry: object, center: [number, number], layout: object): any[] {
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'text-size': 16, ...layout}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry} as any), 0, 0, 0);
    const labels = buildTile(data, 0, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 800;
    tr.globe = {...globe, ...of(name)} as unknown as Transform['globe']; tr.globeStops = globeStops(name);
    tr.set(center, 2, 0, 0);
    const icons = () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1} as any);
    return (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(), icons);
}

/** Of a frame [ax, ay, bx, by] (screen pixels for one pixel of text along x and along y): the two lengths and the cosine between them. */
const shape = (f: number[]) => { const a = Math.hypot(f[0], f[1]), b = Math.hypot(f[2], f[3]); return {a, b, cos: (f[0] * f[2] + f[1] * f[3]) / a / b}; };
const near = (v: number, to: number) => Math.abs(v / to - 1) < 0.05;

for (const name of ['equirectangular', 'equal-earth']) {
    test(`${name}: point text and an icon on the ground at 60° N keep their shape and their size on the sphere (#2775)`, () => {
        const map = {'text-rotation-alignment': 'map', 'text-pitch-alignment': 'map'};
        for (const [center, at] of [[[0, 60], [0, 60]], [[0, 40], [30, 60]]] as [number, number][][]) {
            const text = place(name, {type: 'Point', coordinates: at}, center, {'text-field': 'TEST', ...map})[0];
            const icon = place(name, {type: 'Point', coordinates: at}, center, {'icon-image': 'i', 'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'map'})[0]?.icon;
            assert.ok(text?.frame && icon?.frame, `${name}: the text and the icon at ${at} have a frame on the ground`);
            for (const f of [text.frame, icon.frame]) {
                const s = shape(f), msg = `${name}, at ${at} seen from ${center}: frame ${f.slice(0, 4).map((v: number) => v.toFixed(3))}`;
                assert.ok(near(s.a, s.b) && Math.abs(s.cos) < 0.05, msg);
                // (At the center the symbol has its size on the sphere, which is that of Mercator there.)
                if (at === center) assert.ok(near(s.a, 1), msg);
            }
        }
    });

    test(`${name}: text along a line at 60° N keeps its shape (#2775)`, () => {
        for (const coordinates of [[[-30, 60], [30, 60]], Array.from({length: 31}, (_, i) => [0, 45 + i])]) {
            const label = place(name, {type: 'LineString', coordinates}, [0, 60], {'symbol-placement': 'line-center', 'text-field': 'AAAAAAAA'})[0];
            assert.ok(label?.ground, `${name}: the text along ${coordinates[0]} to ${coordinates.at(-1)} lies on the ground`);
            // `ground` has, for each glyph, the length on the screen of one pixel of text along the line, and the step across it.
            const g = label.ground, mid = (g.length / 3 >> 1) * 3, across = Math.hypot(g[mid + 1], g[mid + 2]);
            const angle = label.curve[mid / 3 * 3 + 2], cos = (Math.cos(angle) * g[mid + 1] + Math.sin(angle) * g[mid + 2]) / across;
            const msg = `${name}, along ${coordinates[0]} to ${coordinates.at(-1)}: ${g[mid].toFixed(3)} along and ${across.toFixed(3)} across`;
            assert.ok(near(g[mid], across) && Math.abs(cos) < 0.05 && near(g[mid], 1), msg);
        }
    });
}
