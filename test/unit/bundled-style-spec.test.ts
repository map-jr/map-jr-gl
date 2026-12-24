// The development build checks styles against the style specification that the `overrides` of package.json pin
// (`@maplibre/maplibre-gl-style-spec`), because scripts/style-spec-values.mjs and test/conformance/spec.mjs read it. The pin is
// 27.7.0, ahead of the 27.6.0 that MapLibre GL JS 6.23 bundles, for the option `heightMode` of a GeoJSON source, which this
// library draws (#4694). This test fails when the two differ in anything else: after an update of `maplibre-gl`, set the
// override to the version that its `dist/maplibre-gl-dev.mjs` bundles when that is newer, and change what is left out below.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';

const require = createRequire(createRequire(import.meta.url).resolve('maplibre-gl/package.json'));
const strip = (o: unknown): unknown => Array.isArray(o) ? o.map(strip) : o && typeof o === 'object'
    ? Object.fromEntries(Object.entries(o).filter(([k]) => !['doc', 'sdk-support', 'example', 'syntax'].includes(k)).map(([k, v]) => [k, strip(v)])) : o;

test('the style specification package that the repository reads is the one that maplibre-gl bundles, with the option heightMode of 27.7.0 that it does not have', () => {
    const bundle = readFileSync(require.resolve('maplibre-gl/package.json').replace(/package\.json$/, 'dist/maplibre-gl-dev.mjs'), 'utf8');
    const start = bundle.indexOf('var v8_default = ') + 'var v8_default = '.length;
    const end = bundle.indexOf('\n};\n// node_modules/@maplibre/maplibre-gl-style-spec/dist/reference/latest.mjs', start);
    assert.ok(start > 20 && end > start, 'the bundle of maplibre-gl no longer has the reference of the style specification in this form');
    const bundled = new Function('return ' + bundle.slice(start, end + 2))();
    const dir = require.resolve('@maplibre/maplibre-gl-style-spec/package.json').replace(/package\.json$/, '');
    const pkg = JSON.parse(readFileSync(dir + 'src/reference/v8.json', 'utf8'));
    delete pkg.expression_name; // (The bundle leaves out the list of the expression operators.)
    assert.deepEqual(Object.keys(pkg.source_geojson.heightMode.values), ['none', 'ground', 'absolute'], 'the values that src/style/resolve.ts reads');
    delete pkg.source_geojson.heightMode;
    const version = JSON.parse(readFileSync(dir + 'package.json', 'utf8')).version;
    assert.deepEqual(strip(pkg), strip(bundled), `@maplibre/maplibre-gl-style-spec ${version} differs from the specification bundled in maplibre-gl: set "pnpm.overrides" of package.json to the bundled version`);
});
