// The flat projections of addFlatProjection (#2825): the check of the input, the registry that `flatName` reads, and
// the inverse that reproject.ts finds by Newton's method. The camera and the tiles of such a projection are tested
// with those of the built-in ones in reproject.test.ts.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {flatName, flats, globeStops} from '../../src/geo.ts';
import {inverse} from '../../src/reproject.ts';
import {addFlatProjection, projectionWait} from '../../src/projection-stubs.ts';
import {sync} from '../../src/flat-projections.ts';
import {MOLLWEIDE} from '../fixtures/mollweide.mjs';

/** The errors that `fn` writes. */
function errors(fn: () => void) {
    const out: string[] = [], was = console.error;
    console.error = (m: string) => out.push(m);
    try { fn(); } finally { console.error = was; }
    return out;
}

const SINUSOIDAL = {name: 'sinusoidal', project: (l: number, p: number) => [l * Math.cos(p), p], glsl: 'return vec2(lambda * cos(phi), phi);'};

test('addFlatProjection: a projection waits for its check, and then a style names it alone or in an interpolate on zoom', async () => {
    addFlatProjection(SINUSOIDAL);
    const wait = projectionWait('sinusoidal');
    assert.ok(wait instanceof Promise, 'a map does not wait for the check');
    assert.ok(projectionWait(['interpolate', ['linear'], ['zoom'], 4, 'sinusoidal', 8, 'mercator']) instanceof Promise);
    assert.equal(projectionWait('equal-earth'), undefined);
    await wait;
    assert.equal(projectionWait('sinusoidal'), undefined);
    assert.equal(flatName('sinusoidal'), 'sinusoidal');
    assert.deepEqual(globeStops('sinusoidal'), [4, 1, 8, 0]);
    const zoomed = ['interpolate', ['linear'], ['zoom'], 2, 'sinusoidal', 5, 'mercator'];
    assert.equal(flatName(zoomed), 'sinusoidal');
    assert.deepEqual(globeStops(zoomed), [2, 1, 5, 0]);
    // The GLSL reads `lambda` and `phi`: the map puts it in a function of `l` and `p`.
    assert.match(flats.get('sinusoidal')!.glsl, /^float lambda = l, phi = p;\n/);
    assert.deepEqual(flats.get('sinusoidal')!.f(1, 0.5), [Math.cos(0.5), 0.5]);
});

test('addFlatProjection: each mistake writes an error with its code, and the projection is not registered', () => {
    // (The first test loaded the check, so each call is checked at once.)
    const nan = {name: 'bad-values', project: (_: number, p: number) => [1, p > 1.5 ? NaN : p], glsl: 'return vec2(0.0);'};
    const cases: [object, RegExp][] = [
        [{...SINUSOIDAL, name: 'EPSG:54009'}, /E2825 addFlatProjection\(\): the name "EPSG:54009" .*addProjection\(\)/],
        [{...SINUSOIDAL, name: 'equal-earth'}, /E2825 .*"equal-earth"/],
        [{...SINUSOIDAL, name: 'globe'}, /E2825 .*"globe"/],
        [{...SINUSOIDAL, name: ''}, /E2825/],
        [SINUSOIDAL, /E12825 addFlatProjection\(\): a flat projection named "sinusoidal" is registered already/],
        [{name: 'no-glsl', project: SINUSOIDAL.project}, /E22825 .*"no-glsl" needs a function "project"/],
        [nan, /E32825 .*"bad-values" does not give two finite numbers at the longitude -180 and the latitude 90/],
        [{name: 'throws', project: () => { throw new Error('no'); }, glsl: ''}, /E52825 .*"throws" threw "Error: no"/],
    ];
    for (const [input, expected] of cases) {
        const said = errors(() => addFlatProjection(input as typeof SINUSOIDAL));
        assert.equal(said.length, 1, `${JSON.stringify(input)}: ${said}`);
        assert.match(said[0], expected);
        assert.match(said[0], /^\[map-jr-gl\] /);
    }
    for (const name of ['EPSG:54009', 'no-glsl', 'bad-values', 'throws']) assert.equal(flats.has(name), false, name);
    assert.equal(flatName('equal-earth'), 'equal-earth');
});

test('addFlatProjection: GLSL that does not compile writes the log of the compiler', () => {
    // (A WebGL2 context of a page, which compiles any text without "bad" in it.)
    const shaders: string[] = [];
    const gl = {VERTEX_SHADER: 1, COMPILE_STATUS: 2, createShader: () => ({}), shaderSource: (_: unknown, t: string) => shaders.push(t), compileShader() {}, deleteShader() {},
        getShaderParameter: () => !shaders.at(-1)!.includes('bad'), getShaderInfoLog: () => "ERROR: 0:4: 'bad' : undeclared identifier\n", getExtension: () => null};
    const g = globalThis as {document?: unknown};
    g.document = {createElement: () => ({getContext: (k: string) => k === 'webgl2' ? gl : null})};
    try {
        let said = errors(() => { addFlatProjection({name: 'broken', project: SINUSOIDAL.project, glsl: 'return vec2(bad);'}); sync(); });
        assert.equal(said.length, 1);
        assert.match(said[0], /^\[map-jr-gl\] E42825 addFlatProjection\(\): the GLSL of the projection "broken" does not compile: ERROR: 0:4: 'bad' : undeclared identifier Write/);
        assert.equal(flats.has('broken'), false);
        said = errors(() => { addFlatProjection({name: 'compiles', project: SINUSOIDAL.project, glsl: 'return vec2(lambda, phi);'}); sync(); });
        assert.deepEqual(said, []);
        assert.ok(flats.has('compiles'));
        // The text that is compiled is the body in the function of the map, with a main that calls it.
        assert.match(shaders.at(-1)!, /^#version 300 es\n[\s\S]*vec2 flatOf\(float l, float p\) \{ float lambda = l, phi = p;\nreturn vec2\(lambda, phi\);\n\}[\s\S]*void main\(\)/);
    } finally { delete g.document; }
});

test('reproject: the inverse of a registered projection by Newton\'s method gives back each place, and a point outside the world a place of its edge', () => {
    const P = {f: MOLLWEIDE.project, glsl: ''};
    let worst = 0;
    for (let lng = -179; lng <= 179; lng += 7) for (let lat = -89; lat <= 89; lat += 4) {
        const l = lng * Math.PI / 180, p = lat * Math.PI / 180, [x, y] = P.f(l, p), [l2, p2] = inverse(P, x, y);
        worst = Math.max(worst, Math.abs(l2 - l), Math.abs(p2 - p));
    }
    assert.ok(worst < 1e-8, `a place comes back ${worst} radians away`);
    // (The outline of Mollweide is the ellipse x² / 8 + y² / 2 = 1.) A point outside it gives a place on the outline,
    // and one of its edge on the side of the point.
    for (const [x, y] of [[3.5, 0], [-3, 0.5], [0.5, 1.6]]) {
        const [l, p] = inverse(P, x, y), [ex, ey] = P.f(l, p);
        assert.ok(Math.abs(ex * ex / 8 + ey * ey / 2 - 1) < 1e-3 && Math.sign(ex) === Math.sign(x), `${x}, ${y} gives ${l}, ${p} at ${ex}, ${ey}`);
    }
});
