// Projections of `addProjection` without a tile grid (#2825): the map draws Mercator tiles in them, as in `equal-earth`.
// These tests cover the check of the input, the registry that `flatName` reads, the inverse of the page with its edge,
// the check of the GLSL, and the projection that an engine worker makes from the `definition`. The camera and the
// tiles of such a projection are tested with those of the built-in ones in reproject.test.ts.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {flatName, flats, globeStops, projections, type FlatProjection} from '../../src/geo/geo.ts';
import {flatIn, flatOf, glslError, inverse} from '../../src/geo/reproject.ts';
import {addProjection, crsLoaded, projectionWait, removeProjection} from '../../src/page/projection-stubs.ts';
import {MOLLWEIDE} from '../fixtures/mollweide.mjs';

/** The errors and the warnings that `fn` writes. */
function said(fn: () => void) {
    const out: string[] = [], error = console.error, warn = console.warn;
    console.error = console.warn = (m: string) => out.push(m);
    try { fn(); } finally { console.error = error; console.warn = warn; }
    return out;
}

const R = 6371008.8, rad = Math.PI / 180;
/** The sinusoidal projection on the radius of the map: x = λ cos φ, y = φ, in meters. */
const SINUSOIDAL: FlatProjection = {
    name: 'test:sinusoidal',
    projection: {forward: ([lng, lat]) => [R * lng * rad * Math.cos(lat * rad), R * lat * rad], inverse: ([x, y]) => [x / R / Math.cos(y / R) / rad, y / R / rad]},
    glsl: 'return 6371008.8 * vec2(radians(lng) * cos(radians(lat)), radians(lat));',
};

/** Albers equal-area conic on a sphere (Snyder p. 100), with the standard parallels 29.5° and 45.5°: a conic projection. */
const ALBERS = (() => {
    const p1 = 29.5 * rad, p2 = 45.5 * rad, n = (Math.sin(p1) + Math.sin(p2)) / 2, C = Math.cos(p1) ** 2 + 2 * n * Math.sin(p1), r0 = Math.sqrt(C - 2 * n * Math.sin(23 * rad)) / n;
    return {
        forward: ([lng, lat]: number[]) => { const r = Math.sqrt(C - 2 * n * Math.sin(lat * rad)) / n, t = n * lng * rad; return [R * r * Math.sin(t), R * (r0 - r * Math.cos(t))]; },
        inverse: ([x, y]: number[]) => {
            const X = x / R, Y = r0 - y / R, r = Math.hypot(X, Y), t = Math.atan2(X, Y), s = (C - r * r * n * n) / (2 * n);
            return Math.abs(s) > 1 || Math.abs(t / n) > Math.PI ? null : [t / n / rad, Math.asin(s) / rad];
        },
    };
})();
/** Werner's cordiform projection on a sphere (Snyder p. 138): a cusp at the north pole, where `forward` is NaN (0 / 0). */
const WERNER = {
    forward: ([lng, lat]: number[]) => { const r = Math.PI / 2 - lat * rad, e = lng * rad * Math.cos(lat * rad) / r; return [R * r * Math.sin(e), -R * r * Math.cos(e)]; },
    inverse: ([x, y]: number[]) => {
        const r = Math.hypot(x, y) / R, p = Math.PI / 2 - r, l = Math.atan2(x, -y) * r / Math.cos(p);
        return r > Math.PI || Math.abs(l) > Math.PI ? null : [l / rad, p / rad];
    },
};

test('addProjection without a tile grid: a style names the projection alone or in an interpolate on zoom, after the code has loaded', async () => {
    addProjection(SINUSOIDAL);
    const wait = projectionWait(SINUSOIDAL.name);
    assert.ok(wait instanceof Promise, 'a map does not wait for the projection');
    assert.ok(projectionWait(['interpolate', ['linear'], ['zoom'], 4, SINUSOIDAL.name, 8, 'mercator']) instanceof Promise);
    assert.equal(projectionWait('equal-earth'), undefined);
    await wait;
    assert.equal(projectionWait(SINUSOIDAL.name), undefined);
    assert.equal(flatName(SINUSOIDAL.name), SINUSOIDAL.name);
    assert.equal(projections.has(SINUSOIDAL.name), false, 'the tiles are Mercator tiles, so the projection of the tiles stays Mercator');
    assert.deepEqual(globeStops(SINUSOIDAL.name), [4, 1, 8, 0]);
    const zoomed = ['interpolate', ['linear'], ['zoom'], 2, SINUSOIDAL.name, 5, 'mercator'];
    assert.equal(flatName(zoomed), SINUSOIDAL.name);
    assert.deepEqual(globeStops(zoomed), [2, 1, 5, 0]);
    // The meters of forward() are read on the radius of the map: the plane is in radii there.
    const P = flats.get(SINUSOIDAL.name)!;
    P.f(1, 0.5).forEach((v, i) => assert.ok(Math.abs(v - [Math.cos(0.5), 0.5][i]) < 1e-12));
    // The GLSL of the page is a function of lng and lat in degrees, which the function of the map calls.
    assert.equal(P.pre, `vec2 mjProject(float lng, float lat) {\n${SINUSOIDAL.glsl}\n}\n`);
    assert.equal(P.glsl, 'return mjProject(degrees(l), degrees(p)) / 6371008.8;');
    removeProjection(SINUSOIDAL.name);
    assert.equal(flatName(SINUSOIDAL.name), undefined);
});

test('addProjection without a tile grid: each mistake writes one message with its code, and a projection that fails is not registered', async () => {
    await crsLoaded();
    addProjection(SINUSOIDAL);
    const nan = {...SINUSOIDAL, name: 'test:nan', projection: {...SINUSOIDAL.projection, forward: ([lng, lat]: number[]) => lat > 60 ? [NaN, 0] : SINUSOIDAL.projection.forward([lng, lat])}};
    const cases: [object, RegExp][] = [
        [{...SINUSOIDAL, name: 'sinusoidal'}, /E1729 addProjection\(\): the name "sinusoidal" has no colon. Name the projection like "EPSG:3413" or "custom:mollweide"/],
        [SINUSOIDAL, /E11729 addProjection\(\): a projection named "test:sinusoidal" is registered already/],
        [{name: 'test:nothing', projection: SINUSOIDAL.projection}, /E21729 .*either a "tileMatrixSet" .* or a string "glsl"/],
        [{name: 'test:half', projection: {forward: SINUSOIDAL.projection.forward}, glsl: ''}, /E21729/],
        [nan, /E32825 addProjection\(\): forward\(\) of the projection "test:nan" does not give two finite numbers at the longitude -180 and the latitude 75\./],
        [{...SINUSOIDAL, name: 'test:throws', projection: {forward: () => { throw new Error('no'); }, inverse: () => null}}, /E52825 .*"test:throws" threw "Error: no"/],
    ];
    for (const [input, expected] of cases) {
        const out = said(() => addProjection(input as FlatProjection));
        assert.equal(out.length, 1, `${JSON.stringify(input)}: ${out}`);
        assert.match(out[0], expected);
        assert.match(out[0], /^\[map-jr-gl\] /);
    }
    for (const name of ['sinusoidal', 'test:nothing', 'test:half', 'test:nan', 'test:throws']) assert.equal(flats.has(name) || projections.has(name), false, name);
    // A projection that is NaN only at the pole itself is registered (Werner's projection has a cusp there).
    assert.deepEqual(said(() => addProjection({name: 'test:werner', projection: WERNER, glsl: ''})), []);
    assert.ok(Number.isNaN(WERNER.forward([30, 90])[0]) && flats.has('test:werner'));
    assert.ok(flats.get('test:werner')!.f(0.5, Math.PI / 2).every(Number.isFinite), 'the map asks forward() just before the pole');
    // With a tile grid, the GLSL has no effect: a warning says so, and the projection is a CRS.
    const out = said(() => addProjection({...SINUSOIDAL, name: 'test:grid', tileMatrixSet: {origin: [0, 0], extentAtZoom0: 1}} as FlatProjection));
    assert.equal(out.length, 1);
    assert.match(out[0], /^\[map-jr-gl\] E22825 addProjection\(\): the projection "test:grid" has a "tileMatrixSet", so its tiles come in this projection and "glsl" has no effect/);
    assert.ok(projections.has('test:grid') && !flats.has('test:grid'));
});

test('addProjection without a tile grid: the inverse of the page takes back each place of conic and cusp projections, where Newton\'s method fails', () => {
    for (const [name, projection] of [['Mollweide', MOLLWEIDE.projection], ['Albers', ALBERS], ['Werner', WERNER]] as const) {
        const P = flatOf({name, projection, glsl: ''}), newton = {f: P.f, glsl: ''};
        let worst = 0, wrong = 0, count = 0;
        for (let lng = -177; lng <= 177; lng += 6) for (let lat = -87; lat <= 87; lat += 3) {
            const l = lng * rad, p = lat * rad, [x, y] = P.f(l, p), [l2, p2] = inverse(P, x, y), [l3, p3] = inverse(newton, x, y);
            worst = Math.max(worst, Math.abs(l2 - l), Math.abs(p2 - p));
            if (Math.hypot(l3 - l, p3 - p) > 1e-6) wrong++;
            count++;
        }
        assert.ok(worst < 1e-8, `${name}: a place comes back ${worst} radians away`);
        if (name !== 'Mollweide') assert.ok(wrong > count / 10, `${name}: Newton's method fails at ${wrong} of ${count} places, which this test expects to be many`);
    }
    // (The outline of Mollweide is the ellipse x² / 8 + y² / 2 = 1 in radii of the sphere of proj4, 6,378,137 m.) A point
    // outside it gives a place of the outline, on the line to the image of 0, 0.
    const P = flatOf(MOLLWEIDE), k = 6378137 / R;
    for (const [x, y] of [[3.5, 0], [-3, 0.5], [0.5, 1.6]]) {
        const [l, p] = inverse(P, x, y), [ex, ey] = P.f(l, p);
        assert.ok(Math.abs(ex * ex / 8 + ey * ey / 2 - k * k) < 1e-3 && Math.abs(ex * y - ey * x) < 1e-3, `${x}, ${y} gives ${l}, ${p} at ${ex}, ${ey}`);
    }
});

test('addProjection without a tile grid: GLSL that does not compile in the context of the map gives E42825 with the log of the compiler', () => {
    // (A WebGL2 context that compiles any text without "nope" in it.)
    const shaders: string[] = [];
    const gl = {VERTEX_SHADER: 1, COMPILE_STATUS: 2, createShader: () => ({}), shaderSource: (_: unknown, t: string) => shaders.push(t), compileShader() {}, deleteShader() {}, isContextLost: () => false,
        getShaderParameter: () => !shaders.at(-1)!.includes('nope'), getShaderInfoLog: () => "ERROR: 0:4: 'nope' : undeclared identifier"} as unknown as WebGL2RenderingContext;
    const broken = flatOf({...SINUSOIDAL, glsl: 'return vec2(nope);'}), events: unknown[] = [];
    assert.equal(glslError(gl, broken, 'test:broken', e => events.push(e)), true);
    assert.deepEqual(events, [{type: 'error', flat: 'test:broken', message: `[map-jr-gl] E42825 The GLSL of the projection "test:broken" of addProjection() does not compile, so the map draws "mercator": ERROR: 0:4: 'nope' : undeclared identifier Write the body of a function that reads the floats lng and lat (degrees) and returns a vec2 with the x and y of forward().`}]);
    assert.equal(glslError(gl, flatOf(SINUSOIDAL), SINUSOIDAL.name, e => events.push(e)), false);
    assert.equal(events.length, 1);
    assert.match(shaders.at(-1)!, /^#version 300 es\n[\s\S]*vec2 mjProject\(float lng, float lat\) \{\nreturn 6371008\.8[\s\S]*vec2 flatOf\(float l, float p\) \{ return mjProject\(degrees\(l\), degrees\(p\)\) \/ 6371008\.8; \}[\s\S]*void main\(\)/);
});

test('addProjection without a tile grid: an engine worker makes the projection from its definition with the projection handler, or says why it cannot', () => {
    const spec = {name: 'test:worker', pre: 'vec2 mjProject(float lng, float lat) {}', glsl: 'return vec2(0.0);', d: '+proj=moll'};
    assert.throws(() => flatIn(spec, null), /the projection "test:worker" has a "definition", but the workers have no projection handler. Call importScriptInWorkers\(\)/);
    assert.throws(() => flatIn(spec, () => { throw new Error('unknown'); }), /the projection handler of the workers failed for the projection "test:worker" \(unknown\)/);
    flatIn(spec, d => { assert.equal(d, '+proj=moll'); return MOLLWEIDE.projection; });
    const P = flats.get('test:worker')!, page = flatOf(MOLLWEIDE);
    assert.equal(P.pre, spec.pre);
    assert.equal(P.glsl, spec.glsl);
    assert.deepEqual(P.f(1, 0.5), page.f(1, 0.5));
    assert.deepEqual(P.i!(1, 0.5), page.i!(1, 0.5));
});

test('addProjection without a tile grid: a converter of the workers that gives NaN is an error, and the worker does not take the projection (#5114)', () => {
    const spec = {name: 'test:workernan', pre: '', glsl: '', d: '+proj=moll'}, said: string[] = [], error = console.error;
    console.error = (m: string) => said.push(m);
    try {
        assert.throws(() => flatIn(spec, () => ({forward: () => [NaN, NaN], inverse: MOLLWEIDE.projection.inverse})), /gives no finite numbers for the projection "test:workernan"/);
    } finally { console.error = error; }
    assert.match(said[0], /E5114 addProjection\(\): forward\(\) of the converter that the projection handler of the workers made for the projection "test:workernan" does not give two finite numbers at the longitude -180 and the latitude -89.9/);
    assert.equal(flats.has('test:workernan'), false);
});
