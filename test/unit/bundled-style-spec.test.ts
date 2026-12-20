// The development build checks styles against the style specification that the `overrides` of package.json pin
// (`@maplibre/maplibre-gl-style-spec`), because scripts/style-spec-values.mjs and test/conformance/spec.mjs read it. The pin is
// 27.3.0, ahead of the 27.0.0 that MapLibre GL JS 6.21 bundles, for the `fill-extrusion-roof-*` properties (#3814, #3815)
// and the `fill-extrusion-ambient-occlusion-*` properties (#4501). This test fails when the two differ in anything else: after an update of `maplibre-gl`, set the override
// to the version that its `dist/maplibre-gl-dev.mjs` bundles when that is newer, and shorten AHEAD.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';

const require = createRequire(createRequire(import.meta.url).resolve('maplibre-gl/package.json'));
/** The properties that the pinned specification has and the bundled one does not, by layer type and group. */
const AHEAD: Record<string, string[]> = {
    'layout_fill-extrusion': ['fill-extrusion-roof-shape', 'fill-extrusion-roof-direction'],
    'paint_fill-extrusion': ['fill-extrusion-roof-color', 'fill-extrusion-roof-height', 'fill-extrusion-ambient-occlusion-wall-intensity', 'fill-extrusion-ambient-occlusion-wall-radius',
        'fill-extrusion-ambient-occlusion-ground-intensity', 'fill-extrusion-ambient-occlusion-ground-radius'],
};
const strip = (o: unknown): unknown => Array.isArray(o) ? o.map(strip) : o && typeof o === 'object'
    ? Object.fromEntries(Object.entries(o).filter(([k]) => !['doc', 'sdk-support', 'example', 'syntax'].includes(k)).map(([k, v]) => [k, strip(v)])) : o;

test('the style specification package that the repository reads is the one that maplibre-gl bundles, with the properties of 27.3.0 that it does not have', () => {
    const bundle = readFileSync(require.resolve('maplibre-gl/package.json').replace(/package\.json$/, 'dist/maplibre-gl-dev.mjs'), 'utf8');
    const start = bundle.indexOf('var v8_default = ') + 'var v8_default = '.length;
    const end = bundle.indexOf('\n};\n// node_modules/@maplibre/maplibre-gl-style-spec/dist/reference/latest.mjs', start);
    assert.ok(start > 20 && end > start, 'the bundle of maplibre-gl no longer has the reference of the style specification in this form');
    const bundled = new Function('return ' + bundle.slice(start, end + 2))();
    const dir = require.resolve('@maplibre/maplibre-gl-style-spec/package.json').replace(/package\.json$/, '');
    const pkg = JSON.parse(readFileSync(dir + 'src/reference/v8.json', 'utf8'));
    delete pkg.expression_name; // (The bundle leaves out the list of the expression operators.)
    for (const [group, names] of Object.entries(AHEAD)) for (const n of names) {
        assert.ok(n in pkg[group], `${n} is missing in ${group}`);
        delete pkg[group][n];
    }
    // (27.3.0 also has the filter parameter "distance-from-camera" and the light property "shadow-intensity".)
    assert.equal(pkg.filter.expression.parameters.pop(), 'distance-from-camera');
    assert.ok('shadow-intensity' in pkg.light);
    delete pkg.light['shadow-intensity'];
    // (27.1.0 also raises the maximum of hillshade-illumination-direction from 359 to 360.)
    assert.equal(pkg.paint_hillshade['hillshade-illumination-direction'].maximum, 360);
    pkg.paint_hillshade['hillshade-illumination-direction'].maximum = 359;
    const version = JSON.parse(readFileSync(dir + 'package.json', 'utf8')).version;
    assert.deepEqual(strip(pkg), strip(bundled), `@maplibre/maplibre-gl-style-spec ${version} differs from the specification bundled in maplibre-gl: set "pnpm.overrides" of package.json to the bundled version`);
});
