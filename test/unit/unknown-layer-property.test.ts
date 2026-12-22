// The development build names a paint or layout property that the style specification does not have for the type of
// the layer, once for each layer and property, with the nearest property of that type (#1139).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {check, layerProperties, zoomCurveErrors, type Checked} from '../../src/page/mistakes.ts';

// (The style specification that MapLibre GL JS of the devDependencies uses.)
const require = createRequire(createRequire(import.meta.url).resolve('maplibre-gl/package.json'));
const spec = JSON.parse(readFileSync(require.resolve('@maplibre/maplibre-gl-style-spec/package.json').replace(/package\.json$/, 'dist/latest.json'), 'utf8'));

// (The properties that this library adds to a layer type, which the specification does not have: #4106.)
const added: Record<string, string[]> = {raster: ['raster-color', 'raster-color-mix', 'raster-color-range']};

test('the known properties of each layer type are those of the style specification and those that this library adds', () => {
    for (const type of Object.keys(spec.layer.type.values)) {
        // (line-dash-offset is a property of this library, in both entries, #4362.)
        const want = [...Object.keys(spec['paint_' + type] ?? {}), ...Object.keys(spec['layout_' + type] ?? {}), ...added[type] ?? [], ...type === 'line' ? ['line-dash-offset'] : []].sort();
        assert.deepEqual([...new Set(layerProperties(type))].sort(), want, type);
    }
    assert.equal(layerProperties('custom'), undefined);
});

const style = {layers: [
    {id: 'c', type: 'circle', source: 's', paint: {'circle-colour': 'red', 'circle-radius': 4, 'circle-radius-transition': {duration: 0}, 'zzz-unknown': 1}, layout: {visibility: 'visible'}},
    {id: 'l', type: 'line', source: 's', paint: {'line-gradient': ['get', 'a']}, layout: {lineCap: 'round'}},
    {id: 'x', type: 'custom'},
]};

test('the main API warns once for each layer and unknown property, with the nearest name', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        check(c, 4, style);
        check(c, 4, style, {layers: [style.layers[0]]});
        assert.deepEqual(warnings.filter(w => w.includes(' property "')), [
            '[map-jr-gl] E1139 the circle layer "c", paint property "circle-colour": a layer of this type has no such property in the style specification, so the map ignores it. Write "circle-color".',
            '[map-jr-gl] E1139 the circle layer "c", paint property "zzz-unknown": a layer of this type has no such property in the style specification, so the map ignores it. Check the name in the style specification, or remove it.',
            '[map-jr-gl] E1139 the line layer "l", layout property "lineCap": a layer of this type has no such property in the style specification, so the map ignores it. Write "line-cap".',
        ]);
    } finally { console.warn = warn; }
});

test('the compat entry reports the error text of MapLibre GL JS once for each layer and property', () => {
    const errors: string[] = [], reported = new Set<string>();
    zoomCurveErrors(style, reported, e => errors.push(e.message));
    zoomCurveErrors(style, reported, e => errors.push(e.message));
    // (The first is the type check of expressions of #1748: "line-gradient" takes no data expression in MapLibre GL JS.)
    assert.equal(errors.length, 4, JSON.stringify(errors));
    assert.ok(errors[0].startsWith('[map-jr-gl] E1748 layers[1].paint.line-gradient: data expressions not supported.'), errors[0]);
    errors.shift();
    assert.equal(errors[0], '[map-jr-gl] E11139 layers.c.paint.circle-colour: unknown property "circle-colour". The map draws the layer without it, but MapLibre GL JS rejects the style. Write "circle-color".');
    assert.ok(errors[2].startsWith('[map-jr-gl] E11139 layers.l.layout.lineCap: unknown property "lineCap".'), errors[2]);
});

// A property in the wrong group: the map reads `paint ?? layout`, and MapLibre GL JS rejects the style (#1683).
const wrong = {layers: [
    {id: 'f', type: 'fill', source: 's', paint: {'fill-color': 'red', visibility: 'none'}},
    {id: 't', type: 'symbol', source: 's', paint: {'text-field': 'a'}, layout: {'text-color': 'red', 'text-size': 12}},
    {id: 'n', type: 'line', source: 's', paint: {'line-color': 'red'}, layout: {'line-color': 'red', 'line-cap': 'round'}},
]};
const moveTo = (g: string) => `this is a ${g} property. The map reads it here all the same, but MapLibre GL JS rejects the style. Move it to "${g}".`;

test('the main API warns for a property in the wrong group, once each', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        check(c, 4, wrong);
        assert.deepEqual(warnings.filter(w => w.includes(' property "')), [
            `[map-jr-gl] E1683 the fill layer "f", paint property "visibility": ${moveTo('layout')}`,
            `[map-jr-gl] E1683 the symbol layer "t", paint property "text-field": ${moveTo('layout')}`,
            `[map-jr-gl] E1683 the symbol layer "t", layout property "text-color": ${moveTo('paint')}`,
            `[map-jr-gl] E1683 the line layer "n", layout property "line-color": ${moveTo('paint')}`,
        ]);
    } finally { console.warn = warn; }
});

test('the compat entry reports a property in the wrong group with the error text of MapLibre GL JS', () => {
    const errors: string[] = [];
    zoomCurveErrors(wrong, new Set(), e => errors.push(e.message));
    const mine = errors.filter(e => e.includes('E11683'));
    assert.equal(mine.length, 4, JSON.stringify(errors));
    assert.ok(mine[0].startsWith('[map-jr-gl] E11683 layers.f.paint.visibility: unknown property "visibility". '), mine[0]);
    assert.ok(mine[3].startsWith('[map-jr-gl] E11683 layers.n.layout.line-color: unknown property "line-color". '), mine[3]);
});

// line-dash-offset is a paint property of this library (#4362): the main API and the compat entry both know it and check its value.
test('line-dash-offset is known in the main API and in the compat entry, with a check of its value (#4362)', () => {
    const own = {layers: [
        {id: 'd', type: 'line', source: 's', paint: {'line-dash-offset': 2, 'line-dash-offset-transition': {duration: 0}}},
        {id: 'g', type: 'line', source: 's', paint: {'line-dash-offset': ['get', 'n']}},
        {id: 'b', type: 'line', source: 's', paint: {'line-dash-offset': 'far'}},
    ]};
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        check(c, 4, own);
        const mine = warnings.filter(w => w.includes('line-dash-offset'));
        assert.equal(mine.length, 2, JSON.stringify(mine));
        assert.ok(mine.every(w => w.includes('E3830')) && mine[0].includes('the layer "g"') && mine[1].includes('the layer "b"'), JSON.stringify(mine));
    } finally { console.warn = warn; }
    const errors: string[] = [];
    zoomCurveErrors({layers: [own.layers[0]]}, new Set(), e => errors.push(e.message));
    assert.deepEqual(errors, []);
    zoomCurveErrors({layers: [own.layers[2]]}, new Set(), e => errors.push(e.message));
    assert.equal(errors.filter(e => e.includes('E11139')).length, 0, JSON.stringify(errors));
    assert.ok(errors.some(e => e.includes('E1748') && e.includes('line-dash-offset')), JSON.stringify(errors));
});
