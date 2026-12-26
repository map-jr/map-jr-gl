// Unit tests for the DOM-free core. Run with: pnpm test:unit
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bezier, mercX, mercY} from '../../src/geo/geo.ts';
import {EngineTransform as Transform, tileProjector} from '../../src/geo/engine-transform.ts';
import {compileExpr, compileFilter, compileProp, parseColor, pickImage} from '../../src/style/expr.ts';
import {applySSROverrides, compileLayer} from '../../src/style/style.ts';
import {LINE_VERTEX, buildTile, tessellate, type Batch} from '../../src/tiles/tile.ts';
import {queryTile} from '../../src/tiles/query.ts';
import {sampleElevation} from '../../src/tiles/elevation.ts';
import {CollisionGrid, renderItems} from '../../src/labels/placement.ts';
import {escapeXML, fillTemplate, sizedSVG, svgSize, templateSlots, VARIANT} from '../../src/style/markers.ts';
import {renderToSVG} from '../../src/server.ts';
import {cleanCredits} from '../../src/server/svg.ts';
import {decodePNG, decodeWebPLossless} from '../../src/server/webp.ts';
import {deflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {fourNumbers, wallVertices} from './building-vertices.ts';

// A real OpenMapTiles tile of lower Manhattan (© OpenStreetMap contributors, via OpenFreeMap).
const TILE = {z: 14, x: 4823, y: 6160}, bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const close = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);
const camera = (pitch = 0, bearing = 0) => { const t = new Transform(); t.width = 800; t.height = 600; t.set([-74.006, 40.7128], 14.3, bearing, pitch); return t; };

test('transform: project and unproject are inverses, flat, rotated and tilted', () => {
    for (const [pitch, bearing] of [[0, 0], [0, 37], [45, 0], [60, -120]]) {
        const t = camera(pitch, bearing);
        for (const [x, y] of [[400, 300], [10, 590], [790, 20], [123, 456]]) {
            const [lng, lat] = t.unproject(x, y), [px, py] = t.project(lng, lat);
            close(px, x, 1e-5); close(py, y, 1e-5);
        }
        const [cx, cy] = t.project(-74.006, 40.7128);
        close(cx, 400, 1e-6); close(cy, 300, 1e-6);
    }
});

test('transform: the GPU matrix agrees with projectTile, including height', () => {
    const t = camera(50, 25), id = {z: 14, x: 4823, y: 6160, w: 0, key: '14/4823/6160'}, m = t.tileMatrix4(id);
    for (const [x, y, h] of [[0, 0, 0], [4096, 4096, 0], [2000, 1000, 120]]) {
        const w = m[3] * x + m[7] * y + m[11] * h + m[15];
        const sx = ((m[0] * x + m[4] * y + m[8] * h + m[12]) / w + 1) / 2 * t.width, sy = (1 - (m[1] * x + m[5] * y + m[9] * h + m[13]) / w) / 2 * t.height;
        const [px, py] = t.projectTile(id, x, y, h);
        close(sx, px, 1e-2); close(sy, py, 1e-2);
    }
});

test('transform: tileProjector gives the numbers of projectTile to the last bit on flat ground, with a roll and a raised center (#3348)', () => {
    const id = {z: 14, x: 4823, y: 6160, w: 1, key: '14/4823/6160'}, o: [number, number, number] = [0, 0, 0];
    for (const t of [camera(50, 25), Object.assign(camera(70, -120), {roll: 10, elevation: 300}), camera(0, 0)]) {
        const at = tileProjector(t, id);
        for (const [x, y] of [[0, 0], [4096, 4096], [2000.25, -1000.5], [8000, 3]]) assert.deepEqual(at(x, y, o), t.projectTile(id, x, y), `${x},${y}`);
    }
});

test('transform: zooming around a point keeps that point fixed', () => {
    const t = camera(40, 15), [lng, lat] = t.unproject(650, 120);
    t.set(undefined, 16.1);
    t.setLocationAt(lng, lat, 650, 120);
    const [x, y] = t.project(lng, lat);
    close(x, 650, 1e-5); close(y, 120, 1e-5);
});

test('transform: tile cover is uniform when flat and up to pitch 60, and coarser with distance above it, as in MapLibre GL JS (#1045)', () => {
    const flat = camera().tileCover(0, 14);
    assert.ok(flat.length >= 2 && flat.every(t => t.z === 14));
    assert.equal(flat[0].key, `14/${Math.floor(mercX(-74.006) * 2 ** 14)}/${Math.floor(mercY(40.7128) * 2 ** 14)}`); // the centre's tile comes first
    const at60 = camera(60).tileCover(0, 14);
    assert.ok(at60.length > flat.length && at60.every(t => t.z === 14), at60.map(t => t.key).join());
    const t75 = camera(); t75.maxPitch = 85; t75.set([-74.006, 40.7128], 14.3, 0, 75);
    const tilted = t75.tileCover(0, 14), zooms = new Set(tilted.map(t => t.z));
    assert.ok(zooms.has(14) && Math.min(...zooms) < 14, [...zooms].join());
    assert.ok(tilted.length < 60, `too many tiles: ${tilted.length}`);
    assert.equal(camera().tileCover(0, 22, 256)[0].z, 15); // 256px tiles load one level deeper
});

test('transform: the flat tile cover keeps a tile whose edge touches the edge of the view on every side, as MapLibre GL JS does (#3552)', () => {
    // At zoom 0 on a 514 px square view, the world is 514 px wide and fills the view: the copies west and east touch it.
    const t = new Transform(); t.width = 514; t.height = 514; t.set([0, 0], 0, 0, 0);
    assert.deepEqual(t.tileCover(0, 14).map(c => c.w).sort(), [-1, 0, 1]);
    // At zoom 2 on a 1024 px view centered on 0,0, the edges of the view lie on edges of tiles: the tiles above and to the left are kept too.
    const u = new Transform(); u.width = 1024; u.height = 1024; u.set([0, 0], 2, 0, 0);
    assert.deepEqual(u.tileCover(0, 2).map(c => `${c.x + c.w * 4}/${c.y}`).sort(), ['0/0', '0/1', '0/2', '0/3', '1/0', '1/1', '1/2', '1/3', '2/0', '2/1', '2/2', '2/3', '3/0', '3/1', '3/2', '3/3']);
});

test('transform: near the horizon the tile cover keeps the tiles behind the bottom edge whose buildings rise into view, as MapLibre GL JS does (#2719)', () => {
    // The lists are `map.coveringTiles({tileSize: 512, maxzoom: 14})` of MapLibre GL JS on a 1024x768 map (measured
    // 2026-12-02 in headless Chromium). At pitch 80 MapLibre GL JS culls the tiles against a box up to 500 m high, which
    // keeps the row 6162 under the camera; at pitch 50 the bottom edge is far from the horizon and the ground decides.
    const cover = (pitch: number) => { const t = new Transform(); t.width = 1024; t.height = 768; t.maxPitch = 85; t.set([-74.006, 40.7128], 14, 0, pitch); return t.tileCover(0, 14).map(t => t.key).sort().join(' '); };
    assert.equal(cover(80), '11/602/768 11/603/768 12/1204/1538 12/1205/1538 12/1205/1539 12/1206/1538 12/1206/1539 12/1207/1538 14/4822/6160 14/4823/6160 14/4823/6161 14/4823/6162 14/4824/6160 14/4824/6161 14/4824/6162');
    assert.equal(cover(50).split(' ').length, 11);
});

test('transform: with a center elevation above flat ground the pitched tile cover takes the height of the camera above the center, as MapLibre GL JS does (#1854)', () => {
    // The camera of the example page "set-center-point-above-ground". The list is `map.coveringTiles({tileSize: 512,
    // maxzoom: 14})` of MapLibre GL JS 6.21.0 on that 800x500 page (measured 2026-12-09 in headless Chromium). Far ground
    // takes the tiles of zoom 13, whose buildings have no height, so that MapLibre GL JS draws them flat.
    const t = new Transform(); t.width = 800; t.height = 500; t.maxPitch = 105;
    t.set([-74.01318, 40.713], 15.5, -17.6, 85); t.elevation = 541;
    assert.equal(t.tileCover(0, 14).map(c => c.key).sort().join(' '), '10/300/384 11/602/768 11/603/768 12/1204/1538 12/1204/1539 12/1205/1538 12/1206/1538 13/2410/3078 13/2410/3079 13/2411/3078 13/2411/3079 13/2412/3078 13/2412/3079 14/4823/6160 6/18/23');
});

test('transform: at a pitch of 90 the pitched tile cover takes the levels of MapLibre GL JS (#4147)', () => {
    // The camera of the render test high-pitch/terrain-pitch95 after the terrain raised it to pitch 90, on flat ground. The
    // list is `map.coveringTiles({tileSize: 256, maxzoom: 17, roundZoom: true})` of MapLibre GL JS 6.21.0 on that 512x512
    // map (measured 2026-12-11 in headless Chromium). The camera is almost at the height of the center, so the tile beside
    // the camera's own tiles keeps its level: 12/2178/1435 and not its child 13/4357/2870. (The culling differs: MapLibre GL
    // JS keeps two tiles under the camera that this cover leaves out, and this cover keeps two tiles below zoom 9 at the horizon.)
    const maplibre = '10/545/358 11/1088/716 11/1089/716 12/2178/1434 12/2178/1435 12/2179/1434 13/4358/2870 15/17432/11484 15/17432/11485 15/17433/11484 17/69732/45940 9/272/178'.split(' ');
    const t = new Transform(); t.width = 512; t.height = 512; t.maxPitch = 180;
    t.set([11.52517, 47.34487], 13.0055, 0, 90); t.elevation = 1500;
    const cover = t.tileCover(0, 17, 256, true).map(c => c.key);
    assert.ok(cover.includes('12/2178/1435') && cover.every(k => +k.split('/')[0] < 9 || maplibre.includes(k)), cover.join(' '));
});

test('easing: bezier hits its endpoints and is monotonic', () => {
    const ease = bezier(0.25, 0.1, 0.25, 1);
    assert.equal(ease(0), 0); assert.equal(ease(1), 1);
    for (let i = 1; i <= 20; i++) assert.ok(ease(i / 20) >= ease((i - 1) / 20));
});

test('colours: common CSS forms parse', () => {
    assert.deepEqual(parseColor('#f00'), [1, 0, 0, 1]);
    assert.deepEqual(parseColor('rgba(0, 0, 255, 0.5)'), [0, 0, 1, 0.5]);
    assert.deepEqual(parseColor('hsl(120, 100%, 50%)')!.map(v => +v.toFixed(3)), [0, 1, 0, 1]);
    assert.deepEqual(parseColor('transparent'), [0, 0, 0, 0]);
    assert.equal(parseColor('not-a-colour'), null);
});

test('colours: color(display-p3 ...) parses as in maplibre-style-spec (#2767)', () => {
    // The values come from Color.parse of maplibre-style-spec 26.11, which gives colors with alpha premultiplied.
    const cases: [string, number[]][] = [
        ['color(display-p3 1 0 0)', [1, 0, 0, 1]],
        ['color(display-p3 0 1 0)', [0, 1, 0, 1]],
        ['COLOR(display-p3 0.5 0.25 0.75 / 50%)', [0.26891591, 0.11606594, 0.38852845, 0.5]],
        ['color(display-p3 100% 50% none)', [1, 0.46253291, 0, 1]],
        ['color(display-p3 1 1 1 / none)', [0, 0, 0, 0]],
        ['color(display-p3 2 -1 0.3)', [1, 0, 0.27572835, 1]],
    ];
    for (const [input, want] of cases) {
        const got = parseColor(input);
        assert.ok(Array.isArray(got), input);
        const pre = [got![0] * got![3], got![1] * got![3], got![2] * got![3], got![3]];
        assert.ok(pre.every((v, i) => Math.abs(v - want[i]) < 1e-5), `${input}: got ${JSON.stringify(pre)}`);
    }
    for (const bad of ['color(display-p3 1 0)', 'color(srgb 1 0 0)', 'color(display-p3 1, 0, 0)', 'color(display-p3 1 0 0deg)']) assert.equal(parseColor(bad), null, bad);
});

test('colors: every format that the docs list parses, and a value that cannot be read is null (#2839)', () => {
    const same = (input: string, want: number[]) => {
        const got = parseColor(input);
        assert.ok(got && got.every((v, i) => Math.abs(v - want[i]) < 1e-6), `${input}: got ${JSON.stringify(got)}`);
    };
    same('transparent', [0, 0, 0, 0]);
    same('#f00', [1, 0, 0, 1]);
    same('#f008', [1, 0, 0, 0x88 / 255]);
    same('#ff0000', [1, 0, 0, 1]);
    same('#ff000080', [1, 0, 0, 0x80 / 255]);
    same('rgb(255, 0, 0)', [1, 0, 0, 1]);
    same('rgba(255, 0, 0, 0.5)', [1, 0, 0, 0.5]);
    same('rgb(255 0 0 / 50%)', [1, 0, 0, 0.5]);
    same('rgb(100% 0% 0%)', [1, 0, 0, 1]);
    same('hsl(120, 100%, 50%)', [0, 1, 0, 1]);
    same('hsla(240, 100%, 50%, 0.5)', [0, 0, 1, 0.5]);
    same('hsl(240deg 100% 50% / 25%)', [0, 0, 1, 0.25]);
    same('  #FF0000  ', [1, 0, 0, 1]);
    same('RGB(255, 0, 0)', [1, 0, 0, 1]);
    same('oklab(62.8% 0.225 0.126)', [1, 0, 0, 1]);
    same('oklch(62.8% 0.2577 29.23)', [1, 0, 0.00026076854947453264, 1]);
    same('color(display-p3 1 1 1)', [1, 1, 1, 1]);
    for (const bad of ['', 'nope', '#ff', '#fffff', '#ff0000f', '#ggg', 'rgb(1, 2)', 'lab(50% 40 59)', 'hwb(0 0 0)', 'color(srgb 1 0 0)', 'currentcolor']) assert.equal(parseColor(bad), null, bad);
});

test('colours: oklab() and oklch() parse, and interpolate-oklab and interpolate-oklch mix in OKLab, as in maplibre-style-spec (#2759)', () => {
    // The values are those of the expression fixtures of maplibre-style-spec (to-color/oklab, to-color/oklch,
    // interpolate-oklab/*, interpolate-oklch/*), which give colors with alpha premultiplied.
    const close = (got: any, want: number[], what: string) => {
        assert.ok(Array.isArray(got), `${what}: got ${JSON.stringify(got)}`);
        const pre = [got[0] * got[3], got[1] * got[3], got[2] * got[3], got[3]];
        assert.ok(pre.every((v, i) => Math.abs(v - want[i]) < 1e-5), `${what}: got ${JSON.stringify(pre)}, want ${JSON.stringify(want)}`);
    };
    close(parseColor('oklab(70% 0.086603 0.05)'), [0.836736, 0.526625, 0.475198, 1], 'oklab()');
    close(parseColor('oklab(62.8% 0.225 0.126)'), [1, 0, 0, 1], 'oklab() of red');
    close(parseColor('oklch(70% 0.1 30)'), [0.836736, 0.526626, 0.475198, 1], 'oklch()');
    close(parseColor('OKLCH(60% 0.1 90DEG)'), [0.593718, 0.490827, 0.190116, 1], 'oklch() with a unit');
    close(parseColor('oklch(0.6 0.1 0.25turn)'), [0.593718, 0.490827, 0.190116, 1], 'oklch() in turns');
    close(parseColor('oklch(0.6\t0.1\n90 /\t50%)'), [0.296859, 0.245413, 0.095058, 0.5], 'oklch() with alpha');
    close(parseColor('oklch(0.6 0.1 none)'), [0.692324, 0.39884, 0.492791, 1], 'oklch() with none');
    close(parseColor('oklch(0.6 1e110 90)'), [0, 1, 0, 1], 'oklch() with a huge chroma');
    for (const bad of ['oklch(0.6, 0.1, 90)', 'oklch(0.6 0.1)', 'oklch(0.6 0.1 90%)', 'oklch(0.6deg 0.1 90)', 'oklch(0.6 0.1 1e999)', 'oklab(0.5 0.1 0.1deg)']) assert.equal(parseColor(bad), null, bad);

    const mix = (op: string, from: string, to: string, t: number) => compileExpr([op, ['linear'], ['get', 't'], 0, from, 1, to], {dd: true, zoom: false})({zoom: 0, f: {type: 1, properties: {t}}});
    close(mix('interpolate-oklab', 'red', 'blue', 0.5), [0.550441, 0.32562, 0.6365, 1], 'interpolate-oklab');
    close(mix('interpolate-oklab', 'oklab(0.7 0.1 0.05 / 0.2)', 'oklab(0.55 -0.05 -0.1)', 0.5), [0.200665, 0.291582, 0.391546, 0.6], 'interpolate-oklab with premultiplied alpha');
    close(mix('interpolate-oklab', 'oklab(0.7 -0.3 0.3)', 'oklab(0.4 0.1 -0.3)', 0.45), [0, 0.54957, 0.395254, 1], 'interpolate-oklab outside sRGB');
    close(mix('interpolate-oklch', 'oklch(0.6 0.15 350)', 'oklch(0.7 0.12 20)', 0.5), [0.822271, 0.409867, 0.517731, 1], 'interpolate-oklch takes the shorter hue');
    close(mix('interpolate-oklch', '#808080', 'oklch(0.6 0.15 250)', 0.5), [0.365422, 0.516648, 0.673155, 1], 'interpolate-oklch from a gray');
    close(mix('interpolate-oklch', 'transparent', 'oklch(0.7 0.1 150)', 0.5), [0.218129, 0.345293, 0.245365, 0.5], 'interpolate-oklch from transparent');
    // A color outside sRGB interpolates with its channels before the clip, in each space (values of Color.interpolate
    // of maplibre-style-spec at 25d61cf).
    close(mix('interpolate', 'oklch(0.7 0.3 140)', '#0000ff', 0.5), [0, 0.385793, 0.347264, 1], 'interpolate from a color outside sRGB');
    close(mix('interpolate-lab', 'oklch(0.7 0.3 140)', '#0000ff', 0.5), [0.437113, 0.463563, 0.430876, 1], 'interpolate-lab from a color outside sRGB');
    close(mix('interpolate-oklab', 'oklch(0.7 0.3 140)', '#0000ff', 0.5), [0, 0.562386, 0.62869, 1], 'interpolate-oklab from a color outside sRGB');
    const legacy = compileProp({type: 'exponential', property: 'p', stops: [[0, 'black'], [1, 'white']], colorSpace: 'oklch'}, 'color', null);
    close(legacy.eval(0, {type: 1, properties: {p: 0.5}}), [0.388572, 0.388572, 0.388572, 1], 'colorSpace "oklch" of a legacy function');
});

test('expressions: data, zoom and legacy forms evaluate', () => {
    const f = {type: 2, properties: {class: 'primary', lanes: 3}};
    assert.equal(compileExpr(['match', ['get', 'class'], ['primary', 'trunk'], 'big', 'small'], {dd: false, zoom: false})({zoom: 0, f}), 'big');
    assert.equal(compileProp(['interpolate', ['linear'], ['zoom'], 10, 1, 20, 11], 'number', 0).eval(15), 6);
    assert.equal(compileProp({stops: [[10, 1], [20, 11]]}, 'number', 0).eval(15), 6);
    // A value that is not one of the values of an enum gives the default, as in MapLibre GL JS (#656).
    const anchor = compileProp({type: 'identity', property: 'p'}, 'string', 'center', ['center', 'top']);
    assert.equal(anchor.eval(0, {type: 1, properties: {p: 'top'}} as any), 'top');
    assert.equal(anchor.eval(0, {type: 1, properties: {p: 'middle'}} as any), 'center');
    assert.equal(compileProp(['get', 'p'], 'string', 'center', ['center', 'top']).eval(0, {type: 1, properties: {p: 'middle'}} as any), 'center');
    assert.equal(compileProp({property: 'lanes', type: 'identity'}, 'number', 0).eval(0, f), 3); // regression: identity functions
    assert.deepEqual(compileProp({stops: [[5, [1, 2]], [10, [3, 4]]]}, 'discrete', null).eval(7), [1, 2]); // dash arrays step, not blend
    assert.equal(compileFilter(['all', ['==', 'class', 'primary'], ['!in', 'class', 'path']])!({zoom: 0, f}), true);
    assert.equal(compileFilter(['==', ['geometry-type'], 'Polygon'])!({zoom: 0, f}), false);
    assert.equal(compileExpr(['number-format', 1234.5, {'max-fraction-digits': 0, locale: 'en-US'}], {dd: false, zoom: false})({zoom: 0, f: null}), '1,235');
});

test('legacy identity functions give their default for a value of the wrong type (#563)', () => {
    const at = (kind: 'number' | 'color' | 'string', def: unknown, value: unknown) =>
        compileProp({property: 'p', type: 'identity', default: def}, kind, null).eval(0, {type: 1, properties: value === undefined ? {} : {p: value}} as any);
    assert.equal(at('number', -1, 'wrong type'), -1);
    assert.equal(at('number', -1, 0), 0);
    assert.equal(at('number', -1, undefined), -1);
    assert.deepEqual(at('color', 'red', 0), [1, 0, 0, 1]);
    assert.deepEqual(at('color', 'red', 'blue'), [0, 0, 1, 1]);
    assert.equal(at('string', 'default', 0), 'default');
    assert.equal(at('string', 'default', '0'), '0');
    assert.equal(at('string', true, 'wrong type'), true);
    assert.equal(at('string', true, false), false);
    assert.deepEqual(at('string', [-1], 'wrong type'), [-1]);
    assert.deepEqual(at('string', [-1], [0]), [0]);
    // A composite function of a property that is not interpolated steps between its zoom levels.
    const composite = compileProp({type: 'interval', property: 'p', default: -1, stops: [[{zoom: 0, value: 0}, 0], [{zoom: 0, value: 1}, 1], [{zoom: 1, value: 0}, 2], [{zoom: 1, value: 1}, 3]]}, 'discrete', null);
    assert.equal(composite.eval(0.5, {type: 1, properties: {p: 0.5}} as any), 0);
    assert.equal(composite.eval(0.5, {type: 1, properties: {p: '0'}} as any), -1);
});

test('legacy functions: the base of a zoom-and-property function curves the zoom and not the property (#2739)', () => {
    const p = compileProp({base: 2, property: 'p', stops: [[{zoom: 0, value: 0}, 0], [{zoom: 0, value: 10}, 100], [{zoom: 10, value: 0}, 0], [{zoom: 10, value: 10}, 200]]}, 'number', 5);
    const at = (zoom: number, v: number) => p.eval(zoom, {type: 1, properties: {p: v}} as any);
    // The values of createFunction of @maplibre/maplibre-gl-style-spec 26.11.0.
    assert.ok(Math.abs(at(5, 10) - 103.0303) < 1e-3, `zoom 5, p 10: ${at(5, 10)}`);
    assert.equal(at(0, 5), 50);
    assert.ok(Math.abs(at(8, 3) - 37.4780) < 1e-3, `zoom 8, p 3: ${at(8, 3)}`);
});

test('expressions: conversions, type checks and options give the results of the style specification (#562)', () => {
    const run = (e: unknown, properties: Record<string, unknown> = {}, state?: Record<string, unknown>) => compileExpr(e, {dd: false, zoom: false})({zoom: 0, f: {type: 1, properties, state}});
    // An array that is not a colour already has its channels from 0 to 255.
    assert.deepEqual(run(['to-rgba', ['get', 'x']], {x: [0, 255, 0, 1]}), [0, 255, 0, 1]);
    assert.deepEqual(run(['to-rgba', ['get', 'x']], {x: [0, 0, 255]}), [0, 0, 255, 1]);
    assert.deepEqual(run(['to-rgba', ['get', 'x']], {x: 'red'}), [255, 0, 0, 1]);
    assert.equal(run(['to-string', ['format', 'a', {}, 'b', {'font-scale': 2}, ['image', 'pin'], 'c', {'text-font': ['literal', ['a', 'b']]}]]), 'abc');
    assert.equal(run(['typeof', ['get', 'x']], {x: [1, 2, 3]}), 'array<number, 3>');
    assert.equal(run(['typeof', ['get', 'x']], {x: ['a', 'b']}), 'array<string, 2>');
    assert.equal(run(['typeof', ['get', 'x']], {x: [1, false]}), 'array<value, 2>');
    assert.equal(run(['typeof', ['get', 'x']], {x: []}), 'array<value, 0>');
    assert.equal(run(['typeof', ['to-color', 'red']]), 'color');
    assert.equal(run(['typeof', ['get', 'x']], {x: {}}), 'object');
    // The type and the length of "array" are not values, and a value of another type of item is passed over.
    const fallback = ['array', 'number', null, ['get', 'x'], ['literal', [0]]];
    assert.deepEqual(run(fallback), [0]);
    assert.deepEqual(run(fallback, {x: []}), []);
    assert.deepEqual(run(fallback, {x: ['1']}), [0]);
    assert.deepEqual(run(['array', 'number', 2, ['get', 'x'], ['literal', [0, 0]]], {x: [1, 2, 3]}), [0, 0]);
    assert.deepEqual(run(['array', ['get', 'x']], {x: ['1', 2]}), ['1', 2]);
    assert.equal(run(['array', ['get', 'x']], {x: {}}), null);
    assert.equal(run(['number-format', 1234.567, {locale: 'en-US', unit: ['get', 'unit']}], {unit: 'meter'}), '1,234.567 m');
    assert.equal(run(['feature-state', ['at', 1, ['literal', ['e', 'x', 'e']]]], {}, {x: 1}), 1);
    assert.equal(run(['is-supported-script', ['get', 'x']], {x: 'שלום'}), true);
});

test('expressions: coalesce with images gives the first image that the map has, and a format section keeps its list of fonts (#584)', () => {
    const run = (e: unknown, properties = {}) => compileExpr(e, {dd: false, zoom: false})({zoom: 0, f: {type: 1, properties}});
    const names = run(['coalesce', ['image', 'foo'], ['image', 'bar'], ['image', 'monument-15']]);
    assert.equal(pickImage(names, n => n === 'monument-15'), 'monument-15');
    assert.equal(pickImage(names, n => n !== 'foo'), 'bar');
    // With none of them, the first name is the image that is missing.
    assert.equal(pickImage(names, () => false), 'foo');
    // An image with no name is passed over, and a value before the first image is the result as before.
    assert.equal(run(['coalesce', ['image', ['get', 'icon']], ['image', 'dot']]), 'dot');
    assert.equal(run(['coalesce', ['get', 'n'], ['image', 'dot']], {n: 3}), 3);
    assert.equal(run(['coalesce', ['get', 'a'], ['get', 'b']], {b: 'x'}), 'x');
    assert.equal(pickImage('plain', () => false), 'plain');
    // The tile builder keeps all the names for the engine.
    const layer = compileLayer({id: 'poi', type: 'symbol', source: 's', 'source-layer': 'poi', layout: {'icon-image': ['coalesce', ['image', 'foo'], ['image', '{class}'], ['image', 'pin']]}})!;
    const labels = buildTile(bytes, TILE.z, [layer], true, undefined, {pin: ['color']}).labels.poi;
    assert.ok(labels.length > 0 && labels.every(l => pickImage(l.icon!.name, n => n !== 'foo') === l.icon!.name.split('\uE004')[1]));
    // (The value is an expression, so the name `{class}` keeps its braces: see #593.)
    assert.ok(labels.every(l => l.icon!.name.split('\uE004')[1] === '{class}'));
    // (The last name is a template: it has the value of its slot.)
    assert.ok(labels.every(l => pickImage(l.icon!.name, n => n.startsWith('pin')).startsWith('pin' + VARIANT)));
    assert.equal(run(['format', 'c', {'text-font': ['literal', ['a', 'b']]}]), '\uE002|a,b|\uE003c\uE002\uE003');
});

test('expressions: number-format with an option that Intl.NumberFormat rejects gives the plain number and one warning (#583)', () => {
    const run = (e: unknown, properties: Record<string, unknown> = {}) => compileExpr(e, {dd: false, zoom: false})({zoom: 0, f: {type: 1, properties}});
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        assert.equal(run(['number-format', 1234.5, {currency: 'not a currency'}]), '1234.5');
        assert.equal(warnings.length, 1);
        assert.match(warnings[0], /^\[map-jr-gl\] E583 number-format: .*"not a currency"/);
        assert.equal(run(['number-format', 1234.5, {locale: 'en-US', unit: 'furlong'}]), '1234.5');
        assert.equal(run(['number-format', 1234.5, {locale: 'not_a_locale!'}]), '1234.5');
        assert.equal(run(['number-format', 1234.5, {'min-fraction-digits': 500}]), '1234.5');
        assert.equal(run(['number-format', 1234.5, {'min-fraction-digits': 4, 'max-fraction-digits': 1}]), '1234.5');
        // A locale that is not text is rejected too: Intl.NumberFormat would accept 7 in silence (#682).
        warnings.length = 0;
        assert.equal(run(['number-format', 1234.5, {locale: 7}]), '1234.5');
        assert.equal(warnings.length, 1);
        assert.match(warnings[0], /"locale":7/);
        // A long locale from the data does not reach the message whole (#4076).
        warnings.length = 0;
        assert.equal(run(['number-format', 1234.5, {locale: 'x'.repeat(100000)}]), '1234.5');
        assert.ok(warnings[0].length < 600, `${warnings[0].length} characters`);
        // One expression warns once, however many values of a property are wrong, and a good value still formats.
        warnings.length = 0;
        const f = compileExpr(['number-format', 2, {locale: 'en-US', currency: ['get', 'c']}], {dd: false, zoom: false});
        for (let i = 0; i < 500; i++) assert.equal(f({zoom: 0, f: {type: 1, properties: {c: 'bad' + i}}}), '2');
        assert.equal(warnings.length, 1);
        assert.equal(f({zoom: 0, f: {type: 1, properties: {c: 'USD'}}}), '$2.00');
    } finally { console.warn = warn; }
});

test('expressions: number-format keeps a bounded number of formats (#583)', () => {
    let made = 0;
    const Real = Intl.NumberFormat;
    (Intl as any).NumberFormat = function (...a: any[]) { made++; return new Real(...a); };
    try {
        const f = compileExpr(['number-format', 1.23456, {locale: 'en-US', 'max-fraction-digits': ['get', 'd']}], {dd: false, zoom: false});
        const at = (d: number) => f({zoom: 0, f: {type: 1, properties: {d}}});
        // The same options make one format.
        at(0); at(0); at(0);
        assert.equal(made, 1);
        // Many different options do not keep a format each: after them, the first one is made again.
        for (let d = 0; d < 100; d++) at(d);
        const before = made;
        assert.equal(at(0), '1');
        assert.equal(made, before + 1, 'the cache dropped the first format');
    } finally { (Intl as any).NumberFormat = Real; }
});

test('images: a template has its slots, and the image expression with params gives the name with the values', () => {
    assert.deepEqual(templateSlots('<svg><path fill="{{color}}" stroke="{{ stroke }}"/><text fill="{{color}}">{{label}}</text></svg>'), ['color', 'stroke', 'label']);
    assert.deepEqual(templateSlots('<svg viewBox="0 0 4 4"/>'), []);
    const f = {type: 1, properties: {class: 'primary', lanes: 3}}, flags = {dd: false, zoom: false};
    assert.equal(compileExpr(['image', 'pin'], flags)({zoom: 0, f}), 'pin');
    assert.equal(compileExpr(['image', 'pin', {params: {color: ['match', ['get', 'class'], 'primary', '#d00', '#00d'], label: ['+', ['get', 'lanes'], 1], tint: ['rgb', 255, 0, 0]}}], flags)({zoom: 0, f}),
        ['pin', 'color=#d00', 'label=4', 'tint=rgba(255,0,0,1)'].join(VARIANT));
    assert.equal(flags.dd, true);
});

test('images: a var in the params of an image is replaced by its let (#2826)', () => {
    const f = {type: 1, properties: {class: 'primary'}}, flags = {dd: false, zoom: false};
    assert.equal(compileExpr(['let', 'c', '#d00', ['image', 'pin', {params: {color: ['var', 'c']}}]], flags)({zoom: 0, f}), ['pin', 'color=#d00'].join(VARIANT));
    assert.equal(compileExpr(['let', 'c', ['get', 'class'], ['image', 'pin', {params: {color: ['concat', ['var', 'c'], '!']}}]], flags)({zoom: 0, f}), ['pin', 'color=primary!'].join(VARIANT));
    assert.equal(compileExpr(['let', 'n', 'x', ['literal', {k: ['var', 'n']}]], flags)({zoom: 0, f}).k[0], 'var', 'a literal keeps its text');
});

test('expressions: a let binds its value once, so a chain of vars does not grow the work exponentially (security audit 2026-12-10)', () => {
    // Each `let` doubles the value through two `var` references. Compiling by textual substitution duplicated the
    // bound subtree at every step, so a short style of this shape read its one `get` 2^depth times in one evaluation
    // and the compiler itself ran out of memory a few levels further on. Binding the value at evaluation reads it once.
    const flags = {dd: false, zoom: false}, depth = 16;
    let reads = 0;
    const f = {type: 1, properties: Object.defineProperties({}, {x: {get() { reads++; return 2; }, enumerable: true}})};
    let body: unknown = ['var', 'v' + depth];
    for (let i = depth; i >= 1; i--) body = ['let', 'v' + i, ['+', ['var', 'v' + (i - 1)], ['var', 'v' + (i - 1)]], body];
    body = ['let', 'v0', ['get', 'x'], body];
    const value = compileExpr(body, flags)({zoom: 0, f});
    assert.equal(value, 2 * 2 ** depth, 'the chain still computes x * 2^depth');
    assert.equal(reads, 1, 'the one `get` is read once, not 2^depth times');
});

test('expressions: a var with no enclosing let is a mistake with a message, not a silent null (security audit 2026-12-10)', (t) => {
    // Binding the value at evaluation lost the compile-time error that substitution gave for an unbound var. The
    // library must not ignore a mistake in silence (the var case now warns, and the message names the variable).
    const flags = {dd: false, zoom: false};
    const warnings: string[] = [];
    t.mock.method(console, 'warn', (m: string) => { warnings.push(m); });
    assert.equal(compileExpr(['var', 'nowhere_bound'], flags)({zoom: 0, f: null}), null, 'it still gives null so the map does not crash');
    assert.ok(warnings.some(w => /E2148/.test(w) && /\bvar\b/.test(w)), `an unbound var warns (${warnings.join(' | ')})`);
    const before = warnings.length;
    assert.equal(compileExpr(['let', 'x', 5, ['+', ['var', 'x'], ['var', 'x']]], flags)({zoom: 0, f: null}), 10, 'a bound var still works');
    assert.equal(warnings.length, before, 'a bound var does not warn');
});

test('tiles: an icon name from data that is the name of a member of every object is no template', () => {
    const layer = (icon: unknown) => [compileLayer({id: 'poi', type: 'symbol', source: 's', 'source-layer': 'poi', layout: {'icon-image': icon}})!];
    for (const name of ['toString', 'constructor', '__proto__', 'valueOf']) {
        const labels = buildTile(bytes, TILE.z, layer(name), true, undefined, {pin: ['color']}).labels.poi;
        assert.ok(labels.length > 0 && labels.every(l => l.icon!.name === name), name);
    }
});

test('tiles: a {token} stands for a property only in a constant and in a zoom function of text-field and icon-image (#593)', async () => {
    const {prepareGeoJSON, sliceGeoJSON} = await import('../../src/tiles/geojson.ts');
    const n = 2 ** TILE.z, lng = (TILE.x + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (TILE.y + 0.5) / n))) * 180 / Math.PI;
    const data: any = {type: 'Feature', properties: {name: '{A}', kind: 'x', A: 'wrong'}, geometry: {type: 'Point', coordinates: [lng, lat]}};
    const label = (layout: object) => {
        const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout})!;
        return buildTile(sliceGeoJSON(prepareGeoJSON(data), TILE.z, TILE.x, TILE.y), TILE.z, [layer], false).labels.p[0];
    };
    for (const [value, want] of [
        ['{kind}', 'x'],
        [{stops: [[0, '{kind}'], [20, 'b-{kind}']]}, 'x'],
        [['get', 'name'], '{A}'],
        [['literal', '{kind}'], '{kind}'],
        [['step', ['zoom'], '{kind}', 22, 'b'], '{kind}'],
        [{property: 'name', type: 'identity'}, '{A}'],
        [{property: 'kind', type: 'categorical', stops: [['x', '{A}']]}, '{A}'],
    ] as [unknown, string][]) {
        assert.equal(label({'text-field': value}).text, want, 'text-field ' + JSON.stringify(value));
        assert.equal(label({'icon-image': value}).icon!.name, want, 'icon-image ' + JSON.stringify(value));
    }
});

test('renderer: each WebGL extension that the code asks for is a name of an extension', () => {
    // (A replacement of text in src/engine/gl.ts once changed a name to one that no browser has, and the heatmap lost its fallback.
    // The heatmap is drawn by src/engine/layers-more.ts.)
    const asked = ['engine/gl.ts', 'engine/layers-more.ts'].flatMap(f => [...readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').matchAll(/getExtension\('([^']+)'\)/g)].map(m => m[1]));
    const known = ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear', 'EXT_texture_filter_anisotropic', 'WEBGL_lose_context', 'EXT_float_blend', 'OES_texture_half_float_linear', 'KHR_parallel_shader_compile'];
    assert.ok(asked.includes('EXT_color_buffer_half_float'));
    assert.deepEqual(asked.filter(name => !known.includes(name)), []);
});

test('tessellation: triangles cover exactly the polygon area, holes excluded', () => {
    // 100x100 square with a 20x20 hole (opposite winding).
    const batch: Batch = {type: 'fill', geom: {coords: Int16Array.from([0, 0, 100, 0, 100, 100, 0, 100, 40, 40, 40, 60, 60, 60, 60, 40]), ringEnds: Uint32Array.from([4, 8]), featEnds: Uint32Array.from([2])}};
    const gl = tessellate(batch) as any, c = batch.geom.coords;
    let area = 0;
    for (let i = 0; i < gl.idx.length; i += 3) {
        const [a, b, d] = [gl.idx[i], gl.idx[i + 1], gl.idx[i + 2]];
        area += Math.abs((c[b * 2] - c[a * 2]) * (c[d * 2 + 1] - c[a * 2 + 1]) - (c[d * 2] - c[a * 2]) * (c[b * 2 + 1] - c[a * 2 + 1])) / 2;
    }
    assert.equal(area, 100 * 100 - 20 * 20);
});

test('tessellation: lines and buildings produce well-formed meshes', () => {
    const geom = {coords: Int16Array.from([0, 0, 100, 0, 100, 100]), ringEnds: Uint32Array.from([3]), featEnds: Uint32Array.from([1])};
    for (const [cap, join] of [['butt', 'miter'], ['round', 'round'], ['square', 'bevel']]) {
        const line = tessellate({type: 'line', geom, cap, join}) as any;
        // Vertices are packed, LINE_VERTEX bytes each: position, sideways direction, side, distance along the line.
        assert.equal(line.v.length % LINE_VERTEX, 0);
        assert.ok(line.idx.length % 3 === 0 && Math.max(...line.idx) < line.v.length / LINE_VERTEX, `${cap}/${join}`);
        const view = new DataView(line.v.buffer, line.v.byteOffset), last = line.v.length - LINE_VERTEX;
        assert.deepEqual([view.getInt16(0, true), view.getInt16(2, true)], [0, 0], 'first vertex is at the line start');
        assert.ok(Math.abs(view.getFloat32(last + 12, true) - 200) < 1e-3, 'the last vertex is 200 units along the line');
    }
    const box = {coords: Int16Array.from([0, 0, 10, 0, 10, 10, 0, 10]), ringEnds: Uint32Array.from([4]), featEnds: Uint32Array.from([1])};
    const building = fourNumbers(tessellate(wallVertices({b: {type: 'fill', geom: box, height: Float32Array.from([30]), base: Float32Array.from([0])} as const}).b));
    assert.equal(building.type, 'extrusion');
    assert.equal(building.idx.length, (2 + 4 * 2) * 3); // two roof triangles and two per wall
    assert.equal(Math.max(...Array.from(building.v as Float32Array).filter((_, i) => i % 4 === 2)), 30);
});

test('tiles: a real tile builds layers and labels from a style', () => {
    const layers = [
        {id: 'water', type: 'fill', source: 's', 'source-layer': 'water', paint: {'fill-color': '#00f'}},
        {id: 'roads', type: 'line', source: 's', 'source-layer': 'transportation', filter: ['==', 'class', 'primary'], paint: {'line-width': ['get', 'lanes']}},
        {id: 'names', type: 'symbol', source: 's', 'source-layer': 'transportation_name', layout: {'text-field': '{name}', 'symbol-placement': 'line', 'text-font': ['Open Sans Semibold Italic']}},
        {id: 'buildings', type: 'fill-extrusion', source: 's', 'source-layer': 'building', paint: {'fill-extrusion-height': ['get', 'render_height']}},
    ].map(l => compileLayer(l)!);
    const ir = buildTile(bytes, TILE.z, layers, false);
    assert.deepEqual(Object.keys(ir.layers).sort(), ['buildings', 'roads', 'water']);
    assert.ok(ir.layers.roads.width, 'data-driven width is carried per feature');
    assert.ok(ir.layers.buildings.height!.some(h => h > 50), 'building heights come from the data');
    const label = ir.labels.names[0];
    assert.ok(label.text.length > 0 && label.angle !== null);
    assert.equal(label.font, 'italic 600|Open Sans|Open Sans Semibold Italic');
});

test('tiles: icons that need no place among the labels are a batch of the tile, and an icon of a template has the name of its variant', () => {
    const poi = (layout: object) => [compileLayer({id: 'poi', type: 'symbol', source: 's', 'source-layer': 'poi', layout})!];
    const free = {'icon-image': ['get', 'class'], 'icon-allow-overlap': true, 'icon-ignore-placement': true};
    const build = (layout: object, direct: boolean, templates?: Record<string, string[]>) => buildTile(bytes, TILE.z, poi(layout), true, undefined, templates, direct);
    // The map draws such icons from a buffer. A renderer that does not ask for that (the server) gets them as labels.
    const batch = build(free, true).icons!.poi, labels = build(free, false).labels.poi;
    assert.ok(batch.name.length > 10 && batch.pos.length === batch.name.length * 2 && batch.names.every(name => typeof name === 'string'));
    assert.equal(build(free, true).labels.poi, undefined);
    assert.equal(build(free, false).icons, undefined);
    assert.equal(labels.length, batch.name.length);
    assert.deepEqual([...batch.pos.subarray(0, 2)], [labels[0].x, labels[0].y]);
    assert.equal(batch.names[batch.name[0]], labels[0].icon!.name);
    // An icon that labels avoid is in the batch too, and the batch says so.
    const avoided = build({...free, 'icon-ignore-placement': false}, true);
    assert.ok(avoided.icons!.poi.avoid === true && !batch.avoid && avoided.icons!.poi.name.length === batch.name.length && !avoided.labels.poi);
    // An icon with text and an icon that can be hidden are placed with the labels.
    for (const layout of [{...free, 'text-field': '{name}'}, {...free, 'icon-allow-overlap': false}, {...free, 'symbol-sort-key': ['get', 'rank']}]) {
        const ir = build(layout, true);
        assert.ok(ir.labels.poi.length > 0);
        assert.ok(!ir.icons?.poi || ir.icons.poi.name.length < batch.name.length, JSON.stringify(layout)); // (a feature with no name has no text)
    }
    // A value for each feature goes with its icon.
    const sized = build({...free, 'icon-size': ['case', ['==', ['get', 'class'], 'park'], 2, 1], 'icon-rotate': ['get', 'rank']}, true).icons!.poi;
    assert.ok(sized.size!.length === sized.name.length * 2 && sized.rotate!.length === sized.name.length && !sized.alpha);
    // A template: the name of the variant has the value of each slot, from the property of the feature or from `params`.
    const names = (icon: unknown) => build({...free, 'icon-image': icon}, true, {pin: ['class', 'tone']}).icons!.poi.names;
    assert.ok(names('pin').every(name => /^pin\u001f[a-z_]+\u001f$/.test(name)), names('pin')[0]);
    assert.ok(names(['image', 'pin', {params: {tone: ['concat', '#', 'd00']}}]).every(name => /^pin\u001f[a-z_]+\u001f#d00$/.test(name)));
    // A template inside `format` text gets the name of its variant in the same way.
    const text = build({'text-field': ['format', ['image', 'pin', {params: {tone: '#d00'}}], {}, ['get', 'name'], {}]}, true, {pin: ['class', 'tone']}).labels.poi.map(l => l.text);
    assert.ok(text.length > 0 && text.every(t => /^pin\u001f[a-z_]+\u001f#d00/.test(t)), JSON.stringify(text[0]));
});

test('images: a template in a pattern property names its variant, with the values of `params` in the order of the slots', async () => {
    const {variantName} = await import('../../src/style/markers.ts');
    const name = compileProp(['image', 'hatch', {params: {width: 2, color: 'red'}}], 'string', '').eval(0);
    assert.equal(variantName(name, {hatch: ['color', 'width', 'gap']}), ['hatch', 'red', '2', ''].join(VARIANT));
    assert.equal(variantName(name, {}), 'hatch', 'a name that is no template loses its params');
});

test('queries: features are found from raw tile data, with filters and geometry', () => {
    const q = {source: 's', ...TILE, px: 2048, py: 2048, radius: 400};
    const all = queryTile(bytes, q);
    assert.ok(all.length > 0);
    const buildings = queryTile(bytes, {...q, sourceLayers: ['building'], geometry: true});
    assert.ok(buildings.length > 0 && buildings.every(f => f.sourceLayer === 'building' && f.type === 'Polygon'));
    const [lng, lat] = (buildings[0].geometry!.coordinates as number[][][])[0][0];
    assert.ok(lng > -74.03 && lng < -73.99 && lat > 40.69 && lat < 40.72, `${lng}, ${lat}`);
    assert.equal(queryTile(bytes, {...q, filter: ['==', ['get', 'class'], 'no-such-class']}).length, 0);
});

test('queries: a feature without an id in the buffer of a tile is left out, so that the tile that holds it gives it one time (#615)', () => {
    const point = (x: number, y: number) => ({type: 1, id: undefined, properties: {x}, geometry: (_e: number, c: number[], ends: number[]) => { c.push(x, y); ends.push(1); }});
    const line = {type: 2, id: undefined, properties: {x: 'line'}, geometry: (_e: number, c: number[], ends: number[]) => { c.push(-100, 10, 100, 10); ends.push(2); }};
    const layers = {l: {features: [point(-50, 10), point(50, 10), line, {...point(-60, 10), id: 7}]}} as never;
    const found = queryTile(layers, {source: 's', z: 0, x: 0, y: 0, px: 0, py: 0, radius: 0, box: [-200, -200, 200, 200]});
    assert.deepEqual(found.map(f => f.id ?? f.properties.x), [50, 'line', 7]);
});

test('queries: a symbol layer gives each feature its tile and place, and gives a listed feature whose line is far from the box (#2460)', () => {
    const line = (y: number) => ({type: 2, id: undefined, properties: {y}, geometry: (_e: number, c: number[], ends: number[]) => { c.push(0, y, 100, y); ends.push(2); }});
    const layers = {l: {features: [line(10), line(3000), line(4000)]}} as never;
    const q = {source: 's', z: 3, x: 5, y: 6, px: 0, py: 0, radius: 0, box: [0, 0, 100, 100] as [number, number, number, number]};
    const sets = (at?: number[]) => [{layer: 'a', sourceLayer: 'l', radius: 0, at}];
    assert.deepEqual(queryTile(layers, {...q, sets: sets()}).map(f => [f.properties.y, f.at]), [[10, undefined]]);
    assert.deepEqual(queryTile(layers, {...q, sets: sets([])}).map(f => [f.properties.y, f.at]), [[10, '3/5/6/0']]);
    assert.deepEqual(queryTile(layers, {...q, sets: sets([2])}).map(f => [f.properties.y, f.at]), [[10, '3/5/6/0'], [4000, '3/5/6/2']]);
});

test('elevation: Terrarium and Mapbox encodings decode, with interpolation between pixels', () => {
    // 2x1 image: 100 m and 200 m, Terrarium encoded (R * 256 + G + B / 256 - 32768).
    const px = (m: number) => { const v = m + 32768; return [Math.floor(v / 256), Math.floor(v % 256), 0, 255]; };
    const data = [...px(100), ...px(200)];
    close(sampleElevation(data, 2, 1, 0.25, 0.5, 'terrarium'), 100);
    close(sampleElevation(data, 2, 1, 0.5, 0.5, 'terrarium'), 150);
    close(sampleElevation([1, 134, 160, 255], 1, 1, 0.5, 0.5, 'mapbox'), 0, 1e-9); // -10000 + 100000 * 0.1
});

test('placement: collision grid and tile fallback', () => {
    const grid = new CollisionGrid();
    grid.insert(10, 10, 60, 30);
    assert.equal(grid.hits(50, 20, 90, 40), true);
    assert.equal(grid.hits(61, 10, 90, 30), false);
    // Boxes that touch collide, as in MapLibre GL JS (#2624): icons 20 pixels apart with no padding place 357 of 1,681.
    assert.equal(grid.hits(60, 10, 90, 30), true);
    assert.equal(grid.hits(10, 30, 60, 50), true);
    assert.equal(grid.hits(60.001, 10, 90, 30), false);
    const t = camera(), ideal = t.tileCover(0, 14), loaded = new Map([['13/2412/3079', 'parent']]);
    const items = renderItems(t, ideal, k => loaded.get(k));
    const fromParent = items.filter(i => i.id.z === 13);
    assert.ok(fromParent.length > 0 && fromParent.every(i => i.clip[2] - i.clip[0] === 2048), 'a parent stands in, clipped to the missing child');
});

test('style: server overrides hide layers, add filters and adjust detail', () => {
    const out = applySSROverrides([
        {id: 'a', type: 'line', metadata: {'map-jr:first-view': {hidden: true}}},
        {id: 'b', type: 'line', filter: ['==', 'class', 'x'], paint: {'line-width': 1}, metadata: {'map-jr:first-view': {filter: ['>', ['get', 'rank'], 2], paint: {'line-width': 3}, minSize: 5}}},
        {id: 'c', type: 'fill'},
    ]);
    assert.deepEqual(out.map(l => l.id), ['b', 'c']);
    const b = compileLayer({...out[0], source: 's'})!;
    assert.equal(b.p.width.eval(0), 3);
    assert.equal(b.ssr!.minSize, 5);
    assert.equal(b.filter!({zoom: 0, f: {type: 2, properties: {class: 'x', rank: 3}}}), true);
    assert.equal(b.filter!({zoom: 0, f: {type: 2, properties: {class: 'x', rank: 1}}}), false);
});

test('style: a server filter can read ["zoom"], the zoom of the tile, or the over-zoomed zoom, as in MapLibre (#984, #991)', () => {
    const roads = (filter: unknown, overscaled: number | false = false) => {
        const [l] = applySSROverrides([{id: 'r', type: 'line', source: 's', 'source-layer': 'transportation', metadata: {'map-jr:first-view': {filter}}}]);
        return buildTile(bytes, TILE.z, [compileLayer(l)!], overscaled).layers.r;
    };
    assert.ok(roads(undefined), 'the tile has roads');
    // The tile is of zoom 14, so a render at zoom 14.5 still reads 14 here.
    assert.ok(roads(['step', ['zoom'], false, 14, true]));
    assert.equal(roads(['>=', ['zoom'], 14.5]), undefined);
    // A tile over-zoomed to 16 reads 16, as in MapLibre GL JS (#991).
    assert.ok(roads(['>=', ['zoom'], 16], 16));
    assert.equal(roads(['>=', ['zoom'], 17], 16), undefined);
});

test('markers: templates escape values and get explicit sizes', () => {
    assert.equal(fillTemplate('<text>{{label}}</text>', {label: '<b>&'}), '<text>&#60;b&#62;&#38;</text>');
    // (#175) Without a viewBox: the width and height attributes in CSS pixels, each 24 when missing or in another unit.
    assert.deepEqual(svgSize('<svg width="9" height="9"><rect/></svg>'), [9, 9]);
    assert.deepEqual(svgSize("<svg height='12px' width=40><rect/></svg>"), [40, 12]);
    assert.deepEqual(svgSize('<svg width="50%" height="2em"><rect/></svg>'), [24, 24]);
    assert.deepEqual(svgSize('<svg width="9"><rect/></svg>'), [9, 24]);
    assert.deepEqual(svgSize('<svg width="9" height="9" viewBox="0 0 10 20"><rect/></svg>'), [10, 20]);
    assert.deepEqual(svgSize('<svg><svg viewBox="0 0 5 5"/></svg>'), [24, 24]);
    assert.match(sizedSVG('<svg width="9" height="9"><rect/></svg>', 18, 18), /width="18" height="18" viewBox="0 0 9 9">/);
    assert.match(sizedSVG('<svg viewBox="0 0 10 20"><rect/></svg>', 30, 60), /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"[^>]* width="30" height="60" viewBox="0 0 10 20"><rect\/><\/svg>$/);
});

test('server: renders a tile to SVG offline, with generated icons and overrides', async () => {
    const style = {
        version: 8, sources: {s: {type: 'vector', tiles: ['https://tiles.test/{z}/{x}/{y}.pbf'], maxzoom: 14}},
        layers: [
            {id: 'bg', type: 'background', paint: {'background-color': '#eee'}},
            {id: 'water', type: 'fill', source: 's', 'source-layer': 'water', paint: {'fill-color': '#0af'}},
            {id: 'roads', type: 'line', source: 's', 'source-layer': 'transportation', paint: {'line-color': '#fff', 'line-width': 2, 'line-dasharray': [2, 1]}},
            {id: 'hidden', type: 'fill', source: 's', 'source-layer': 'building', paint: {'fill-color': '#123456'}, metadata: {'map-jr:first-view': {hidden: true}}},
            {id: 'shields', type: 'symbol', source: 's', 'source-layer': 'transportation_name', filter: ['has', 'ref'], layout: {'icon-image': ['concat', 'ref-', ['get', 'ref']], 'symbol-placement': 'line'}},
            {id: 'names', type: 'symbol', source: 's', 'source-layer': 'transportation_name', layout: {'text-field': '{name}', 'symbol-placement': 'line'}, paint: {'text-halo-color': '#fff', 'text-halo-width': 1}},
        ],
    };
    const requested: string[] = [];
    const fetch = async (url: any) => { requested.push(String(url)); return String(url).includes('/14/4823/6160.pbf') ? new Response(bytes) : new Response(null, {status: 404}); };
    const n = 2 ** 14, center: [number, number] = [(TILE.x + 0.5) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (TILE.y + 0.5) / n))) * 180 / Math.PI];
    close(mercX(center[0]) * n, TILE.x + 0.5, 1e-6); close(mercY(center[1]) * n, TILE.y + 0.5, 1e-6);
    const plain = {style, center, zoom: 14.5, width: 400, height: 300, fetch: fetch as any, resolveImage: (name: string) => ({svg: `<svg viewBox="0 0 20 12"><rect width="20" height="12" class="${name}"/></svg>`, width: 20, height: 12})};
    // (`firstView: true` applies `map-jr:first-view` of the style, as `renderFirstView` does (#4577).)
    const opts = {...plain, firstView: true};
    const {svg, tiles} = await renderToSVG(opts);
    assert.ok(tiles.includes('https://tiles.test/14/4823/6160.pbf'));
    assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="400" height="300"/);
    // The SVG is an image with a name for assistive technology. The option `label` gives the name; its text is escaped.
    assert.match(svg, /^<svg [^>]* role="img" aria-label="Map"/);
    assert.match((await renderToSVG({...opts, label: 'Hotels & "bars" <b>'})).svg, /^<svg [^>]* role="img" aria-label="Hotels &#38; &#34;bars&#34; &#60;b&#62;"/);
    assert.match(svg, /fill="#00aaff"/); assert.match(svg, /stroke-dasharray="4 2"/); assert.match(svg, /<text /);
    assert.match(svg, /<symbol id="i0"[^>]*><rect width="20" height="12" class="ref-/, 'generated icons are embedded as vector symbols');
    assert.ok(!svg.includes('#123456'), 'a layer hidden for server output is left out');
    // Changes for the server can also be given for a style that is not your own, by the id of a layer; and the result has the credits.
    const credited = {...style, sources: {s: {...style.sources.s, attribution: '<a href="https://example.com">Example</a>'}}};
    const changed = await renderToSVG({...opts, style: credited, overrides: {water: {hidden: true}, roads: {paint: {'line-color': '#abcdef'}}}});
    assert.ok(!changed.svg.includes('#00aaff') && changed.svg.includes('#abcdef'), 'overrides by layer id are used');
    assert.deepEqual(changed.attribution, ['<a href="https://example.com">Example</a>']);
    // `overrides: false` renders the style with no override (#699): the hidden layer is drawn.
    const full = await renderToSVG({...opts, overrides: false});
    assert.ok(full.svg.includes('#123456') && full.svg.length > svg.length);
    // It also ignores `simplify` and `minSize` of `map-jr:first-view` (#723): the geometry is that of the style without the metadata.
    const coarse = {...style, layers: style.layers.map(l => l.id === 'roads' || l.id === 'water' ? {...l, metadata: {'map-jr:first-view': {simplify: 40, minSize: 40}}} : l)};
    const simplified = await renderToSVG({...opts, style: coarse});
    assert.ok(simplified.svg.length < svg.length, '`simplify` and `minSize` of the style apply without the option');
    assert.equal((await renderToSVG({...opts, style: coarse, overrides: false})).svg, full.svg);

    // Without `firstView`, `renderToSVG` draws the style as the map does (#4577): the layer that the style hides for the first view
    // is drawn, and `simplify` and `minSize` of the style have no effect.
    const asMap = await renderToSVG(plain);
    assert.ok(asMap.svg.includes('#123456'), 'the layer hidden for the first view is drawn without firstView');
    assert.equal((await renderToSVG({...plain, firstView: false})).svg, asMap.svg);
    assert.equal((await renderToSVG({...plain, style: coarse})).svg, asMap.svg, 'simplify and minSize of the style apply only with firstView');
    assert.ok(asMap.svg.length > svg.length, 'the render with firstView is lighter');
    // `overrides` keeps its meaning without `firstView`.
    assert.ok(!(await renderToSVG({...plain, overrides: {water: {hidden: true}}})).svg.includes('#00aaff'));
    // An object applies the key too, and its values come before those of the root of the style.
    const fine = await renderToSVG({...plain, firstView: {simplify: 0.6, minSize: 0.8}});
    assert.ok(!fine.svg.includes('#123456'), 'an object of firstView applies the key');
    const rooted = {...style, metadata: {'map-jr:first-view': {simplify: 40, minSize: 40}}};
    assert.ok((await renderToSVG({...plain, style: rooted, firstView: true})).svg.length < fine.svg.length, 'the root of the style applies with firstView');
    assert.equal((await renderToSVG({...plain, style: rooted, firstView: {simplify: 0.6, minSize: 0.8}})).svg, fine.svg, 'the object comes before the root of the style');
    // A value that is neither a boolean nor an object warns, and the render draws the style as the map does.
    const warned: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warned.push(String(m)); };
    try { assert.equal((await renderToSVG({...plain, firstView: 'yes' as any})).svg, asMap.svg); } finally { console.warn = warn; }
    assert.ok(warned.some(m => m.includes("E33711") && m.includes("the option \"firstView\"")), warned.join('\n'));
});

test('style: an empty sprite is no sprite (#760)', async () => {
    const {resolveStyle} = await import('../../src/style/style.ts');
    const style = await resolveStyle({version: 8, sources: {}, layers: [], sprite: ''}, undefined, 'https://example.test/maputnik/?layer=1');
    assert.equal(style.sprite, undefined);
    const named = await resolveStyle({version: 8, sources: {}, layers: [], sprite: 'sprites/a'}, undefined, 'https://example.test/styles/style.json');
    assert.equal(named.sprite, 'https://example.test/styles/sprites/a');
});

test('style: font-faces become web fonts keyed by family, weight and style', async () => {
    const {resolveStyle, parseFontName} = await import('../../src/style/style.ts');
    assert.deepEqual(parseFontName('Open Sans Semibold Italic'), {family: 'Open Sans', weight: 600, style: 'italic'});
    assert.deepEqual(parseFontName('Noto Sans Regular'), {family: 'Noto Sans', weight: 400, style: 'normal'});
    const style = await resolveStyle({version: 8, sources: {}, layers: [], 'font-faces': {
        'Open Sans Bold': 'fonts/open-sans-bold.woff2',
        'Noto Sans Regular': [{url: 'https://fonts.test/khmer.ttf', 'unicode-range': ['U+1780-17FF', 'U+19E0-19FF']}],
    }}, undefined, 'https://example.test/styles/style.json');
    assert.deepEqual(style.fonts, [
        {family: 'Open Sans', weight: 700, style: 'normal', name: 'Open Sans Bold', src: 'https://example.test/styles/fonts/open-sans-bold.woff2', unicodeRange: undefined},
        {family: 'Noto Sans', weight: 400, style: 'normal', name: 'Noto Sans Regular', src: 'https://fonts.test/khmer.ttf', unicodeRange: 'U+1780-17FF, U+19E0-19FF'},
    ]);
});

test('fetchTile: the ETag is kept up to 256 characters, and a longer one counts as none (#2136)', async () => {
    const {fetchTile} = await import('../../src/tiles/tile-fetch.ts');
    const get = async (etag: string) => { const st: {etag?: string} = {}; await fetchTile('https://tiles.test/0/0/0.pbf', (async () => new Response(new Uint8Array([1]), {headers: {etag}})) as any, undefined, st); return st.etag; };
    assert.equal(await get('"a"'), '"a"');
    assert.equal((await get('"' + 'a'.repeat(254) + '"'))?.length, 256);
    assert.equal(await get('"' + 'a'.repeat(255) + '"'), undefined);
});

test('pmtiles: tiles are read from an archive by range request, through directories', async () => {
    const {PMTiles, tileId} = await import('../../src/tiles/pmtiles.ts'), {fetchTile} = await import('../../src/tiles/tile-fetch.ts');
    assert.deepEqual([tileId(0, 0, 0), tileId(1, 0, 0), tileId(1, 0, 1), tileId(1, 1, 1), tileId(1, 1, 0), tileId(2, 0, 0)], [0, 1, 2, 3, 4, 5]);
    // Build a minimal archive: header, an uncompressed root directory with two tiles, then the tile data.
    const varint = (n: number) => { const o = []; do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 0x80; o.push(b); } while (n); return o; };
    const tiles = [{id: tileId(14, 4823, 6160), data: bytes.subarray(0, 5000)}, {id: tileId(14, 4824, 6160), data: bytes.subarray(5000, 5300)}].sort((a, b) => a.id - b.id);
    const dir = [...varint(2), ...varint(tiles[0].id), ...varint(tiles[1].id - tiles[0].id), ...varint(1), ...varint(1),
        ...varint(tiles[0].data.length), ...varint(tiles[1].data.length), ...varint(1), ...varint(0)];
    const file = new Uint8Array(127 + dir.length + tiles[0].data.length + tiles[1].data.length), v = new DataView(file.buffer);
    file.set(new TextEncoder().encode('PMTiles')); file[7] = 3;
    const u64 = (o: number, n: number) => v.setUint32(o, n, true);
    u64(8, 127); u64(16, dir.length); u64(56, 127 + dir.length);
    file[97] = 1; file[98] = 1; file[99] = 1; file[100] = 14; file[101] = 14;
    file.set(dir, 127); file.set(tiles[0].data, 127 + dir.length); file.set(tiles[1].data, 127 + dir.length + tiles[0].data.length);
    const ranges: string[] = [];
    const fetch = (async (_url: any, init: any) => {
        const [, a, b] = /bytes=(\d+)-(\d+)/.exec(init.headers.Range)!;
        ranges.push(init.headers.Range);
        return new Response(file.subarray(+a, Math.min(file.length, +b + 1)), {status: 206});
    }) as any;
    const pm = new PMTiles('https://tiles.test/a.pmtiles', fetch);
    assert.deepEqual(await pm.info().then(i => [i.type, i.minzoom, i.maxzoom, i.bounds]), ['mvt', 14, 14, undefined], 'bounds of zero are none');
    const want = (id: number) => tiles.find(t => t.id === id)!.data;
    assert.deepEqual(await pm.tile(14, 4823, 6160), want(tileId(14, 4823, 6160)));
    assert.deepEqual(await pm.tile(14, 4824, 6160), want(tileId(14, 4824, 6160)));
    assert.equal(await pm.tile(14, 1, 1), null);
    assert.equal(ranges.filter(r => r === 'bytes=0-16383').length, 1, 'the header and root directory are fetched once');
    assert.equal(await fetchTile('pmtiles://https://tiles.test/a.pmtiles/3/1/1', fetch), null);
    // The bounds of the header (#1745): int32 degrees × 10^7 at bytes 102-117.
    [-12.5, -45.25, 30, 60.1234567].forEach((d, i) => v.setInt32(102 + 4 * i, Math.round(d * 1e7), true));
    assert.deepEqual((await new PMTiles('https://tiles.test/b.pmtiles', fetch).info()).bounds, [-12.5, -45.25, 30, 60.1234567]);
    const {resolveStyle} = await import('../../src/style/resolve.ts');
    const style = (src: object) => resolveStyle({version: 8, sources: {s: {type: 'vector', url: 'pmtiles://https://tiles.test/c.pmtiles', ...src}}, layers: []}, fetch);
    assert.deepEqual((await style({})).sources.s.bounds, [-12.5, -45.25, 30, 60.1234567], 'the header bounds reach the source');
    assert.deepEqual((await style({bounds: [0, 0, 10, 10]})).sources.s.bounds, [0, 0, 10, 10], 'bounds in the style win');
});

test('pmtiles: a server that ignores Range is read once, and a file above 64 MB fails with a message', async () => {
    const {PMTiles} = await import('../../src/tiles/pmtiles.ts');
    const file = new Uint8Array(134 + 20000), v = new DataView(file.buffer);
    file.set(new TextEncoder().encode('PMTiles')); file[7] = 3;
    // Root directory at 127 with one entry (tile 0, run 1, length 20000, offset 0); the tile data lies beyond the first 16 KB.
    v.setUint32(8, 127, true); v.setUint32(16, 7, true); v.setUint32(56, 134, true); v.setUint32(64, 20000, true);
    file[97] = 1; file[98] = 1; file[99] = 1; file[100] = 0; file[101] = 0;
    file.set([1, 0, 1, 0xa0, 0x9c, 0x01, 1], 127);
    for (let i = 134; i < file.length; i++) file[i] = i & 255;
    let calls = 0;
    const fetch = (async () => { calls++; return new Response(file, {status: 200}); }) as any;
    const pm = new PMTiles('https://tiles.test/full.pmtiles', fetch);
    assert.deepEqual(await pm.tile(0, 0, 0), file.subarray(134, 134 + 20000));
    await pm.tile(0, 0, 0);
    assert.equal(calls, 1, 'the whole file is downloaded once');
    let read = false;
    const big = (async () => new Response(new ReadableStream({pull(c) { read = true; c.close(); }}, {highWaterMark: 0}), {status: 200, headers: {'content-length': String(100 << 20)}})) as any;
    await assert.rejects(new PMTiles('https://tiles.test/big.pmtiles', big).info(), /^Error: \[map-jr-gl\] E277 PMTiles https:\/\/tiles.test\/big.pmtiles: the server ignores Range requests, .*\(100 MB\)/);
    assert.equal(read, false, 'the body of a file above the limit is not read');
    // Without Content-Length, the stream is read only until it passes the limit. One 1 MB chunk is sent repeatedly.
    const chunk = new Uint8Array(1 << 20);
    let pulls = 0, cancelled = false;
    const chunked = (async () => new Response(new ReadableStream({pull(c) { pulls++; c.enqueue(chunk); }, cancel() { cancelled = true; }}, {highWaterMark: 0}), {status: 200})) as any;
    await assert.rejects(new PMTiles('https://tiles.test/chunked.pmtiles', chunked).info(), /the server ignores Range requests/);
    assert.ok(pulls <= 66 && cancelled, `the stream is cancelled after the limit (${pulls} chunks read)`);
});

test('pmtiles: a directory whose entry count is larger than its bytes fails at once (security audit 2026-12-10)', async () => {
    const {PMTiles} = await import('../../src/tiles/pmtiles.ts');
    // A root directory of five bytes claims two billion entries. Without a bound the parser read a varint per claimed
    // entry past the end of the buffer, so a handful of bytes drove a loop of two billion iterations.
    const varint = (n: number) => { const o: number[] = []; do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 0x80; o.push(b); } while (n); return o; };
    const dir = varint(2000000000);
    const file = new Uint8Array(127 + dir.length), v = new DataView(file.buffer);
    file.set(new TextEncoder().encode('PMTiles')); file[7] = 3;
    v.setUint32(8, 127, true); v.setUint32(16, dir.length, true); v.setUint32(56, 127 + dir.length, true);
    file[97] = 1; file[98] = 1; file[99] = 1; file[100] = 0; file[101] = 14;
    file.set(dir, 127);
    const fetch = (async (_url: any, init: any) => {
        const [, a, b] = /bytes=(\d+)-(\d+)/.exec(init.headers.Range)!;
        return new Response(file.subarray(+a, Math.min(file.length, +b + 1)), {status: 206});
    }) as any;
    await assert.rejects(new PMTiles('https://tiles.test/bomb.pmtiles', fetch).info(), /directory claims 2000000000 entries in \d+ bytes/);
});

test('geojson: sources are cut into tiles, clipped, and render and query like vector tiles', async () => {
    const {prepareGeoJSON, sliceGeoJSON} = await import('../../src/tiles/geojson.ts');
    const n = 2 ** 14, lng = (x: number) => x / n * 360 - 180, lat = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
    // A square covering the middle half of tile 14/4823/6160, a line crossing the whole tile and beyond, and a point.
    const square = [[TILE.x + 0.25, TILE.y + 0.25], [TILE.x + 0.75, TILE.y + 0.25], [TILE.x + 0.75, TILE.y + 0.75], [TILE.x + 0.25, TILE.y + 0.75], [TILE.x + 0.25, TILE.y + 0.25]].map(([x, y]) => [lng(x), lat(y)]);
    const data = {type: 'FeatureCollection', features: [
        {type: 'Feature', id: 7, properties: {kind: 'area'}, geometry: {type: 'Polygon', coordinates: [square]}},
        {type: 'Feature', properties: {kind: 'route'}, geometry: {type: 'LineString', coordinates: [[lng(TILE.x - 2), lat(TILE.y + 0.5)], [lng(TILE.x + 3), lat(TILE.y + 0.5)]]}},
        {type: 'Feature', properties: {kind: 'stop', name: 'Here'}, geometry: {type: 'Point', coordinates: [lng(TILE.x + 0.5), lat(TILE.y + 0.5)]}},
    ]};
    const prepared = prepareGeoJSON(data), tile = sliceGeoJSON(prepared, TILE.z, TILE.x, TILE.y)._geojson.features;
    assert.equal(tile.length, 3);
    const geom = (f: any) => { const c: number[] = [], e: number[] = []; f.geometry(4096, c, e); return c; };
    assert.deepEqual(geom(tile[0]), [1024, 1024, 3072, 1024, 3072, 3072, 1024, 3072]);
    assert.deepEqual(geom(tile[1]), [-128, 2048, 4224, 2048], 'lines are clipped to the tile plus its buffer');
    assert.deepEqual(geom(tile[2]), [2048, 2048]);
    assert.equal(sliceGeoJSON(prepared, TILE.z, TILE.x + 1, TILE.y)._geojson.features.length, 1, 'the neighbouring tile only gets the line');
    assert.deepEqual(sliceGeoJSON(prepared, TILE.z, TILE.x + 9, TILE.y), {});

    const hits = queryTile(sliceGeoJSON(prepared, TILE.z, TILE.x, TILE.y), {source: 'g', ...TILE, px: 1500, py: 1500, radius: 10});
    assert.deepEqual(hits.map(h => [h.properties.kind, h.id]), [['area', 7]]);

    const style = {version: 8, sources: {g: {type: 'geojson', data}}, layers: [
        {id: 'fill', type: 'fill', source: 'g', filter: ['==', ['get', 'kind'], 'area'], paint: {'fill-color': '#ff0000'}},
        {id: 'line', type: 'line', source: 'g', filter: ['==', ['get', 'kind'], 'route'], paint: {'line-color': '#00ff00', 'line-width': 4}},
        {id: 'label', type: 'symbol', source: 'g', filter: ['has', 'name'], layout: {'text-field': ['get', 'name']}},
    ]};
    const {svg, tiles} = await renderToSVG({style, center: [lng(TILE.x + 0.5), lat(TILE.y + 0.5)], zoom: 14, width: 300, height: 300, fetch: (async () => { throw new Error('no network expected'); }) as any});
    assert.match(svg, /fill="#ff0000"/); assert.match(svg, /stroke="#00ff00" stroke-width="4"/); assert.match(svg, />Here<\/text>/);
    assert.deepEqual(tiles, []);
    // A key of `data` with no source of that id makes a GeoJSON source; a key of a source of another type is an error (#487).
    const view = {center: [lng(TILE.x + 0.5), lat(TILE.y + 0.5)] as [number, number], zoom: 14, width: 300, height: 300, fetch: (async () => { throw new Error('no network expected'); }) as any};
    const made = await renderToSVG({...view, style: {version: 8, sources: {}, layers: [style.layers[0]]}, data: {g: data}});
    assert.match(made.svg, /fill="#ff0000"/);
    await assert.rejects(renderToSVG({...view, style: {version: 8, sources: {g: {type: 'vector', tiles: []}}, layers: []}, data: {g: data}}), /\[map-jr-gl\] E487 data: the source "g" has the type "vector"/);
    // A pair {light, dark} in `style`: 'dark' uses dark, 'light' and no value use light (#491).
    const pair = {light: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}]}, dark: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000000'}}]}};
    for (const [scheme, colour] of [['dark', '#000000'], ['light', '#ffffff'], [undefined, '#ffffff']] as const) {
        const r = await renderToSVG({...view, style: pair, colorScheme: scheme});
        assert.ok(r.svg.includes(colour) && !r.svg.includes(colour === '#000000' ? '#ffffff' : '#000000'), `colorScheme ${scheme}: ${r.svg.slice(0, 300)}`);
    }
});

test('contours: isolines join into rings and open lines, with levels and seamless tile edges', async () => {
    const {isolines, contourTile, thresholdsAt} = await import('../../src/tiles/contour.ts');
    // A cone: height falls off with distance from the centre, so each level is one closed ring.
    const n = 41, cone = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) cone[y * n + x] = 100 - Math.hypot(x - 20, y - 20) * 5;
    const rings = isolines(cone, n, 25);
    assert.ok([25, 50, 75].every(l => rings.has(l)));
    for (const level of [25, 50, 75]) {
        const lines = rings.get(level)!;
        assert.equal(lines.length, 1, `level ${level} is a single line`);
        const l = lines[0];
        close(l[0], l[l.length - 2], 1e-9); close(l[1], l[l.length - 1], 1e-9); // closed
        for (let i = 0; i < l.length; i += 2) close(Math.hypot(l[i] - 20, l[i + 1] - 20), (100 - level) / 5, 0.25); // on the right circle
    }
    // A plain slope gives straight open lines from edge to edge.
    const slope = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) slope[y * n + x] = x * 10;
    const open = isolines(slope, n, 100).get(200)!;
    assert.equal(open.length, 1);
    assert.deepEqual([open[0][0], open[0][open[0].length - 2]].sort(), [20, 20]);
    assert.deepEqual([open[0][1], open[0][open[0].length - 1]].sort((a, b) => a - b), [0, 40]);

    assert.deepEqual(thresholdsAt({9: [500, 1000], 12: [100, 500]}, 11), [500, 1000]);
    assert.equal(thresholdsAt({9: [500, 1000]}, 8), null);

    // Elevation as a smooth function of global position, served as 64px tiles at any zoom.
    const P = 64, height = (gx: number, gy: number) => 1000 + 400 * Math.sin(gx * 7) + 300 * Math.cos(gy * 9);
    const loadDEM = async (url: string) => {
        const [z, x, y] = url.split('/').map(Number), data = new Float32Array(P * P), s = 2 ** z;
        for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) data[j * P + i] = height((x + (i + 0.5) / P) / s, (y + (j + 0.5) / P) / s);
        return {width: P, height: P, data};
    };
    const cfg = {tiles: ['{z}/{x}/{y}'], encoding: 'terrarium', demMaxzoom: 12, demMinzoom: 0, thresholds: {0: [100, 500]}, multiplier: 1, overzoom: 0, contourLayer: 'contours', elevationKey: 'ele', levelKey: 'level'};
    const tile = async (x: number, y: number) => (await contourTile(cfg, 3, x, y, loadDEM)).contours.features.map(f => { const c: number[] = [], e: number[] = []; f.geometry(4096, c, e); return {ele: f.properties.ele, level: f.properties.level, c}; });
    const a = await tile(2, 3), b = await tile(3, 3);
    assert.ok(a.length > 3 && b.length > 3);
    assert.ok(a.every(f => f.ele % 100 === 0 && f.level === (f.ele % 500 === 0 ? 1 : 0)));
    // Every line leaving the left tile through its right edge arrives in the right tile at the same height.
    const ends = (fs: typeof a, edgeX: number) => fs.flatMap(f => [[f.c[0], f.c[1]], [f.c[f.c.length - 2], f.c[f.c.length - 1]]].filter(p => p[0] === edgeX).map(p => `${f.ele}@${p[1]}`)).sort();
    const leaving = ends(a, 4096), arriving = ends(b, 0);
    assert.ok(leaving.length > 0, 'some contours cross the shared edge');
    assert.deepEqual(leaving, arriving);
});

/** A minimal RGB PNG (filter 0 or `filter` on every row; checksums are not verified by the decoder). */
function makePNG(width: number, height: number, rgb: (x: number, y: number) => number[], filter = 0): Uint8Array {
    const stride = width * 3, raw = new Uint8Array(height * (stride + 1));
    for (let y = 0; y < height; y++) {
        raw[y * (stride + 1)] = filter;
        for (let x = 0; x < width; x++) {
            const c = rgb(x, y), left = x && filter === 1 ? rgb(x - 1, y) : [0, 0, 0];
            for (let k = 0; k < 3; k++) raw[y * (stride + 1) + 1 + x * 3 + k] = c[k] - left[k];
        }
    }
    const chunk = (type: string, data: Uint8Array) => {
        const out = new Uint8Array(data.length + 12);
        new DataView(out.buffer).setUint32(0, data.length);
        out.set([...type].map(c => c.charCodeAt(0)), 4); out.set(data, 8);
        return out;
    };
    const head = new Uint8Array(13);
    new DataView(head.buffer).setUint32(0, width); new DataView(head.buffer).setUint32(4, height);
    head[8] = 8; head[9] = 2;
    return Buffer.concat([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', new Uint8Array())]);
}

test('server: PNG elevation tiles are decoded without a browser and contours are drawn', async () => {
    const colour = (x: number, y: number) => [x * 7 % 256, y * 3 % 256, (x + y) % 256];
    for (const filter of [0, 1]) {
        const px = await decodePNG(makePNG(5, 4, colour, filter));
        assert.deepEqual([px.width, px.height], [5, 4]);
        assert.deepEqual([...px.data.subarray((2 * 5 + 3) * 4, (2 * 5 + 3) * 4 + 4)], [...colour(3, 2), 255]);
    }
    // A cone 0-1000 m high in terrarium encoding, the same for every tile.
    const dem = makePNG(64, 64, (x, y) => { const e = Math.max(0, 1000 - Math.hypot(x - 32, y - 32) * 40) + 32768; return [Math.floor(e / 256), Math.floor(e) % 256, 0]; });
    const style = {version: 8, sources: {
        dem: {type: 'raster-dem', tiles: ['https://example.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 512, maxzoom: 12},
        contours: {type: 'contour', source: 'dem', overzoom: 0, thresholds: {0: [100, 500]}}},
        layers: [{id: 'c', type: 'line', source: 'contours', 'source-layer': 'contours', paint: {'line-color': '#963'}}]};
    const {svg} = await renderToSVG({style, width: 256, height: 256, center: [0, 0], zoom: 3, fetch: (async () => new Response(dem as BodyInit)) as typeof fetch});
    assert.match(svg, /<(path|use)[^>]*stroke="#996633"/);
});

test('server: lossless WebP elevation tiles decode to the same pixels as a reference decoder', () => {
    // A Mapterhorn elevation tile (https://mapterhorn.com/attribution); the checksum is of the pixels libwebp produces.
    const px = decodeWebPLossless(readFileSync(new URL('../fixtures/dem-12-1205-1539.webp', import.meta.url)));
    assert.deepEqual([px.width, px.height], [512, 512]);
    assert.equal(createHash('sha256').update(px.data).digest('hex'), '99c838ff762322359f7cd2e06a8eb4bec1bd0b6ef02ede07ae09facfe22e956f');
});

test('server: a lossless WebP that is truncated, repeats a transform, or oversizes its color cache fails at once (security audit 2026-12-10)', () => {
    // Write a VP8L bitstream, LSB first within each byte, matching the decoder's bit reader. Each case is a 1 x 1 image
    // header (width and height each read as 0 then +1, then four bits of alpha hint and version) followed by the bytes
    // that reach the guarded code.
    const vp8l = (writes: [number, number][]) => {
        const bits: number[] = [];
        for (const [val, n] of writes) for (let i = 0; i < n; i++) bits.push((val >> i) & 1);
        const payload = new Uint8Array(Math.ceil(bits.length / 8) || 1);
        for (let i = 0; i < bits.length; i++) if (bits[i]) payload[i >> 3] |= 1 << (i & 7);
        const file = new Uint8Array(21 + payload.length);
        file.set(new TextEncoder().encode('RIFF')); file.set(new TextEncoder().encode('WEBP'), 8); file.set(new TextEncoder().encode('VP8L'), 12);
        new DataView(file.buffer).setUint32(16, 1 + payload.length, true); file[20] = 0x2f; file.set(payload, 21);
        return file;
    };
    const header: [number, number][] = [[0, 14], [0, 14], [0, 4]];
    // The bits run out while the transform loop asks for its first bit: a steady read of zero bits would otherwise
    // drive the prefix-code reader for seconds on a few bytes.
    assert.throws(() => decodeWebPLossless(vp8l(header)), /Truncated WebP data/);
    // Two color transforms (type 2) in a row. The format allows each transform at most once; without the bound each
    // kept an image, so a few bytes exhausted the memory.
    assert.throws(() => decodeWebPLossless(vp8l([...header, [1, 1], [2, 2], [1, 1], [2, 2]])), /WebP repeats a transform/);
    // No transforms, then a color cache of 12 bits. The format allows at most 11; a larger value builds a code over
    // tens of thousands of symbols per group.
    assert.throws(() => decodeWebPLossless(vp8l([...header, [0, 1], [1, 1], [12, 4]])), /color cache is larger than the format allows/);
    // No transforms, then a main image with a one-block group map whose single block names group 65535, so the count
    // of prefix-code groups is 65536. Each group would build five prefix codes from data that need not exist.
    const single = (symbol: number, bits: number): [number, number][] => [[1, 1], [0, 1], bits === 8 ? [1, 1] : [0, 1], [symbol, bits]];
    const groupBomb: [number, number][] = [...header,
        [0, 1],          // no transform
        [0, 1],          // main image: no color cache
        [1, 1], [0, 3],  // a group map, group size 2^2
        [0, 1],          // the group map (1 x 1) has no color cache of its own
        ...single(255, 8), ...single(255, 8), ...single(0, 1), ...single(0, 1), ...single(0, 1)]; // green=255, red=255 → index 0xffff
    assert.throws(() => decodeWebPLossless(vp8l(groupBomb)), /more prefix-code groups than its group map has blocks/);
});

test('tiles: nothing is requested below a source\'s minimum zoom', () => {
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([7.66, 45.98], 8.9, 0);
    assert.equal(tr.tileCover(9, 15).length, 0);
    tr.set([7.66, 45.98], 9.1, 0);
    assert.ok(tr.tileCover(9, 15).every(t => t.z === 9) && tr.tileCover(9, 15).length > 0);
    tr.set([7.66, 45.98], 3, 0);
    assert.equal(tr.tileCover(9, 15).length, 0);
});

test('terrain: projections follow the ground height, and tile selection reaches low ground', () => {
    const t = new Transform();
    t.width = 800; t.height = 600;
    t.set([7.66, 45.98], 13, 30, 55);
    const flat = t.tileCover(0, 22).length;
    // The map centre sits on a 3,000 m summit; a point on the ground at that height projects where it did before.
    const before = t.projectTile({z: 13, x: 4270, y: 2915, w: 0, key: ''}, 2048, 2048);
    t.elevation = 3000;
    t.heightAt = () => 3000;
    const same = t.projectTile({z: 13, x: 4270, y: 2915, w: 0, key: ''}, 2048, 2048);
    assert.ok(Math.hypot(same[0] - before[0], same[1] - before[1]) < 1e-6);
    // Sea level is now far below the centre: it appears lower on screen, and the view reaches more tiles down there.
    const low = t.projectTile({z: 13, x: 4270, y: 2915, w: 0, key: ''}, 2048, 2048, 0);
    assert.ok(low[1] > same[1] + 20);
    // (With terrain, far tiles have less detail, by the rule of MapLibre: fewer tiles for the same area.)
    const level = t.tileCover(0, 22).length;
    assert.ok(level <= flat, `${level} tiles with terrain, ${flat} without`);
    t.groundRange = [0, 3000];
    assert.ok(t.tileCover(0, 22).length > level);
    // Unprojecting onto a lower plane and projecting a point at that height are inverses.
    const ppm = t.pixelsPerMetre, [mx, my] = t.screenToMerc(650, 200, -3000 * ppm), n = 2 ** 13;
    const back = t.projectTile({z: 13, x: Math.floor(mx * n), y: Math.floor(my * n), w: 0, key: ''}, (mx * n % 1) * 4096, (my * n % 1) * 4096, 0);
    assert.ok(Math.hypot(back[0] - 650, back[1] - 200) < 1e-3, String(back));
    // A ridge between the camera and a point hides it.
    const v = new Transform();
    v.width = 800; v.height = 600;
    v.set([7.66, 45.98], 13, 0, 55);
    const cy = mercY(v.lat), target: [number, number] = [mercX(v.lng), cy - 0.0005];
    v.heightAt = () => 0;
    assert.equal(v.occluded(...target), false);
    v.heightAt = (_x, y) => Math.abs(y - (cy - 0.00025)) < 0.00008 ? 9000 : 0;
    assert.equal(v.occluded(...target), true);
});

test('state: feature-state and global-state are read when tiles are built, for each map apart', async () => {
    const {prepareGeoJSON, sliceGeoJSON} = await import('../../src/tiles/geojson.ts');
    const {compileFor} = await import('../../src/style/expr.ts');
    const n = 2 ** 14, lng = (x: number) => x / n * 360 - 180, lat = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
    const box = (x: number) => [[x, 0.2], [x + 0.2, 0.2], [x + 0.2, 0.4], [x, 0.4], [x, 0.2]].map(([dx, dy]) => [lng(TILE.x + dx), lat(TILE.y + dy)]);
    const data = {type: 'FeatureCollection', features: [1, 2].map(id => ({type: 'Feature', id, properties: {}, geometry: {type: 'Polygon', coordinates: [box(id * 0.3)]}}))};
    // Two maps with the same style and the same source name. Each has its own states.
    const map = () => {
        const states = {g: {} as Record<string, unknown>, f: {} as Record<string, Record<string, Record<string, unknown>>>};
        compileFor(states);
        const layer = compileLayer({id: 'fill', type: 'fill', source: 'g', paint: {
            'fill-color': ['case', ['boolean', ['feature-state', 'hover'], false], '#ff0000', ['coalesce', ['global-state', 'base'], '#0000ff']]}})!;
        // The colours baked into the tile for each of the two squares, as [r, g, b] bytes.
        const colours = () => {
            const tile = buildTile(sliceGeoJSON(prepareGeoJSON(data), TILE.z, TILE.x, TILE.y), TILE.z, [layer], false, states.f);
            const c = tile.layers.fill.color!;
            return [[c[0], c[1], c[2]], [c[4], c[5], c[6]]];
        };
        return {states, colours};
    };
    const a = map(), b = map();
    assert.deepEqual(a.colours(), [[0, 0, 255], [0, 0, 255]]);
    a.states.f.g = {'|2': {hover: true}};
    assert.deepEqual(a.colours(), [[0, 0, 255], [255, 0, 0]]);
    a.states.g = {base: '#00ff00'};
    assert.deepEqual(a.colours(), [[0, 255, 0], [255, 0, 0]]);
    // The other map was compiled later and has no state: it does not see the state of the first.
    assert.deepEqual(b.colours(), [[0, 0, 255], [0, 0, 255]]);
});

test('padding: the centre moves to the middle of the unpadded area, consistently for the CPU and the GPU', () => {
    const t = new Transform();
    t.width = 800; t.height = 600;
    t.set([-74, 40.7], 12, 30, 50);
    t.padding = [40, 0, 0, 300]; // a header and a left-hand panel
    const [cx, cy] = t.project(-74, 40.7);
    assert.ok(Math.abs(cx - 550) < 1e-6 && Math.abs(cy - 320) < 1e-6, `${cx},${cy}`);
    const [lng, lat] = t.unproject(123, 456), [bx, by] = t.project(lng, lat);
    assert.ok(Math.hypot(bx - 123, by - 456) < 1e-6);
    // The matrix sent to the GPU puts a tile point where the CPU projection does.
    const id = {z: 12, x: 1206, y: 1540, w: 0, key: ''}, m = t.tileMatrix4(id), [sx, sy] = t.projectTile(id, 1000, 3000);
    const clip = [0, 1, 3].map(r => m[r] * 1000 + m[4 + r] * 3000 + m[12 + r]);
    assert.ok(Math.abs((clip[0] / clip[2] + 1) / 2 * 800 - sx) < 1e-3 && Math.abs((1 - clip[1] / clip[2]) / 2 * 600 - sy) < 1e-3, `${clip} vs ${sx},${sy}`);
});

test('text: images in a format expression travel through the text and are measured as single units', async () => {
    const {IMAGE_OPEN, IMAGE_CLOSE} = await import('../../src/style/expr.ts');
    const {EstimateShaper, EM} = await import('../../src/labels/text.ts');
    const field = compileProp(['format', ['image', ['get', 'a']], {}, 'AB', {}, ['image', ['coalesce', ['get', 'missing'], '']], {}], 'string', '');
    const text = field.eval(10, {type: 1, properties: {a: 'shield one'}});
    assert.equal(text, `${IMAGE_OPEN}shield one${IMAGE_CLOSE}AB`, 'an image with no name leaves nothing behind');
    // A shaper that knows the image is 40 pixels wide at 2x: at 16-pixel text that is 20 pixels, or 30 text units.
    const shaper = new EstimateShaper();
    shaper.images = name => name === 'shield one' ? {width: 40, height: 40, pixelRatio: 2} : undefined;
    const plain = shaper.shape('AB', 'x', 100, 0, 1.2, 16).width;
    assert.ok(Math.abs(shaper.shape(text, 'x', 100, 0, 1.2, 16).width - plain - 40 / 2 * EM / 16) < 1e-6);
    // Without anyone to supply images (the server renderer), the image is simply left out.
    assert.equal(new EstimateShaper().shape(text, 'x', 100, 0, 1.2, 16).width, plain);
});

test('GeoJSON lines for a gradient know which part of the whole line each piece is', async () => {
    const {prepareGeoJSON, sliceGeoJSON} = await import('../../src/tiles/geojson.ts');
    // A line from the middle of tile 2/1/1 to the middle of tile 2/2/1.
    const prepared = prepareGeoJSON({type: 'LineString', coordinates: [[-45, 10], [45, 10]]});
    const west = sliceGeoJSON(prepared, 2, 1, 1, true)._geojson.features, east = sliceGeoJSON(prepared, 2, 2, 1, true)._geojson.features;
    assert.equal(west.length, 1);
    assert.equal(west[0].properties.mapbox_clip_start, 0);
    // The two pieces overlap by the tile buffer, and together cover the line.
    assert.ok(west[0].properties.mapbox_clip_end > 0.5 && west[0].properties.mapbox_clip_end < 0.55);
    assert.ok(east[0].properties.mapbox_clip_start < 0.5 && east[0].properties.mapbox_clip_start > 0.45);
    assert.equal(east[0].properties.mapbox_clip_end, 1);
    // Without a gradient layer the features keep their own properties.
    assert.equal(sliceGeoJSON(prepared, 2, 1, 1)._geojson.features[0].properties.mapbox_clip_start, undefined);
});

test('a GeoJSON feature keeps an id that is a string, and a string of digits becomes the number (#528)', async () => {
    const {prepareGeoJSON, sliceGeoJSON} = await import('../../src/tiles/geojson.ts');
    const point = (id: unknown) => ({type: 'Feature', id, properties: {key: 'k'}, geometry: {type: 'Point', coordinates: [10, 10]}});
    const prepared = prepareGeoJSON({type: 'FeatureCollection', features: [point('louvre'), point(7), point('12'), point({a: 1}), point(true)]});
    assert.deepEqual(prepared.map(f => f.id), ['louvre', 7, 12, undefined, undefined]);
    assert.deepEqual(sliceGeoJSON(prepared, 0, 0, 0)._geojson.features.map((f: {id?: unknown}) => f.id), ['louvre', 7, 12, undefined, undefined]);
    // MapLibre GL JS 6.17.0 gives 12 for '012'. It gives other numbers for the strings that are not digits, or that are
    // larger than a safe integer, and those stay strings here.
    const texts = ['012', '-3', '1.5', ' 7', '9007199254740993', ''];
    assert.deepEqual(prepareGeoJSON({type: 'FeatureCollection', features: texts.map(point)}).map(f => f.id), [12, '-3', '1.5', ' 7', '9007199254740993', '']);
    // A string from `promoteId` stays the string.
    assert.equal(prepareGeoJSON({...point(1), properties: {key: '12'}}, 'key')[0].id, '12');
    // `generateId` and `promoteId` still replace the id of the feature.
    assert.equal(prepareGeoJSON(point('louvre'), undefined, true)[0].id, 0);
    assert.equal(prepareGeoJSON(point('louvre'), 'key')[0].id, 'k');
});

test('GeoJSON clusters: points join at low zoom and divide at the expansion zoom', async () => {
    const {prepareSource, sliceGeoJSON} = await import('../../src/tiles/geojson.ts');
    const point = (lng: number, lat: number, n: number) => ({type: 'Feature', properties: {n}, geometry: {type: 'Point', coordinates: [lng, lat]}});
    // Two points that are near to each other, and one that is far away.
    const data = {type: 'FeatureCollection', features: [point(10, 10, 1), point(10.01, 10, 2), point(-120, 40, 4)]};
    const src = prepareSource(data, {cluster: true, clusterProperties: {sum: ['+', ['get', 'n']]}}, 14);
    const world = sliceGeoJSON(src, 0, 0, 0)._geojson.features;
    assert.equal(world.length, 2, 'one cluster and one single point');
    const cluster = world.find(f => f.properties.cluster)!;
    assert.equal(cluster.properties.point_count, 2);
    assert.equal(cluster.properties.sum, 3);
    const zoom = src.clusters!.expansionZoom(cluster.properties.cluster_id);
    assert.ok(zoom > 5 && zoom <= 13, `the cluster divides at zoom ${zoom}`);
    assert.equal(src.clusters!.at(zoom)!.filter(f => f.properties.cluster).length, 0);
    assert.equal(src.clusters!.at(zoom - 1)!.filter(f => f.properties.cluster).length, 1);
    assert.deepEqual(src.clusters!.leaves(cluster.properties.cluster_id).map(f => f.properties.n).sort(), [1, 2]);
    assert.equal(src.clusters!.children(cluster.properties.cluster_id).length, 2);
    // promoteId: a property becomes the id of the feature.
    assert.equal(prepareSource(data, {promoteId: 'n'}).features[2].id, 4);
    // The object form names the one layer of a GeoJSON source, as in MapLibre GL JS (#294).
    assert.equal(prepareSource(data, {promoteId: {_geojsonTileLayer: 'n'}}).features[2].id, 4);
});

test('promoteId on a vector source reaches the resolved style and writes no warning (#1437)', async () => {
    const {resolveStyle} = await import('../../src/style/style.ts');
    const warn = console.warn, seen: string[] = [];
    console.warn = (m: string) => { seen.push(m); };
    let resolved;
    try {
        resolved = await resolveStyle({version: 8, sources: {areas: {type: 'vector', tiles: ['https://example.com/{z}/{x}/{y}.pbf'], promoteId: {parcels: 'ref'}}}, layers: []});
    } finally { console.warn = warn; }
    assert.deepEqual(seen, []);
    assert.deepEqual(resolved.sources.areas.promoteId, {parcels: 'ref'});
});

test('rich text: a section of format with a font scale is wider or narrower, and makes its line taller', async () => {
    const {EstimateShaper, EM} = await import('../../src/labels/text.ts');
    const text = (scale: number) => compileExpr(['format', 'AB', {'font-scale': scale}, '\n', {}, 'AB', {}], {dd: false, zoom: false})({zoom: 0, f: null}) as string;
    const shaper = new EstimateShaper(), plain = shaper.shape('AB\nAB', 'x', 100, 0, 1.2, 16), big = shaper.shape(text(2), 'x', 100, 0, 1.2, 16);
    assert.ok(Math.abs(big.lines[0].width - 2 * plain.lines[0].width) < 1e-6);
    assert.ok(Math.abs(big.lines[1].width - plain.lines[1].width) < 1e-6);
    assert.ok(Math.abs(big.height - (2 + 1) * 1.2 * EM) < 1e-6, 'the first line is two times as tall');
    assert.deepEqual(big.lines[0].chars, ['A', 'B'], 'the style characters are not part of the text');
});

test('style: each layer type that the page accepts has its properties in the compiler', async () => {
    const {LAYER_TYPES} = await import('../../src/style/resolve.ts');
    for (const type of LAYER_TYPES) assert.ok(compileLayer({id: 'x', type} as any), type);
    assert.equal(compileLayer({id: 'x', type: 'no-such-type'} as any), null);
});

test('terrain: the height lookup uses a deeper grid after it is told that the grids changed', async () => {
    const {groundHeight, heightsChanged} = await import('../../src/geo/geo.ts'), {packHeights} = await import('../../src/tiles/tiles.ts');
    const flat = (h: number) => packHeights(new Float32Array(256 * 256).fill(h), h, h), grids = new Map([['0/0/0', flat(100)]]);
    assert.equal(groundHeight(grids, 0.3, 0.3, 4), 100);
    assert.equal(groundHeight(grids, 0.3, 0.3, 4), 100, 'the second lookup takes the remembered grid');
    grids.set('1/0/0', flat(250));
    heightsChanged(grids);
    assert.equal(groundHeight(grids, 0.3, 0.3, 4), 250);
    assert.equal(groundHeight(grids, 0.8, 0.8, 4), 100, 'a place outside the deeper tile keeps the first grid');
    grids.clear(); heightsChanged(grids);
    assert.equal(groundHeight(grids, 0.3, 0.3, 4, 0, -1), -1, 'no data: the value for unknown');
});

test('transform: the view stays inside the world from top to bottom', () => {
    const t = new Transform();
    t.width = 800; t.height = 500;
    // At zoom 0 the world is 512 pixels high: with a view of 500 pixels the centre can move only a little from the equator.
    t.set([-117, 32], 0);
    assert.ok(Math.abs(t.lat) < 5, String(t.lat));
    assert.ok(t.unproject(400, 0)[1] <= 85.06 && t.unproject(400, 500)[1] >= -85.06);
    // At a high zoom the limit has no effect.
    t.set([-117, 40.7085], 10);
    assert.equal(t.lat, 40.7085); // exactly as given
});

test('terrain: tiles get less detail with distance, by the rule of MapLibre, and more near the camera', () => {
    const t = new Transform();
    t.width = 1000; t.height = 700;
    t.set([7.70, 45.99], 12, 20, 60);
    t.elevation = 3000; t.heightAt = () => 3000; t.groundRange = [3000, 3000];
    const levels = t.tileCover(0, 22).map(id => id.z);
    // The ground at the centre is one level coarser than the zoom at this tilt, far ground is coarser again, and
    // ground that is nearer to the camera than the centre is finer.
    assert.ok(Math.min(...levels) <= 10 && Math.max(...levels) >= 12, levels.join());
    assert.ok(levels.length < 24, `too many tiles: ${levels.length}`);
    // Image tiles (the last argument) change level at the middle of a level, so they are finer than the others.
    const images = t.tileCover(0, 22, 512, true).map(id => id.z);
    assert.ok(images.reduce((a, b) => a + b) / images.length > levels.reduce((a, b) => a + b) / levels.length);
});

test('sources: a tile URL for a WMS server gets the edges of the tile in Web Mercator metres', async () => {
    const {tileURL} = await import('../../src/style/resolve.ts');
    const src = {type: 'raster', tiles: ['https://example.org/wms?bbox={bbox-epsg-3857}&z={z}'], minzoom: 0, maxzoom: 22, tileSize: 256} as any;
    assert.equal(tileURL(src, 0, 0, 0), 'https://example.org/wms?bbox=-20037508.342789244,-20037508.342789244,20037508.342789244,20037508.342789244&z=0');
    const [west, south, east, north] = /bbox=([^&]*)/.exec(tileURL(src, 1, 1, 0))![1].split(',').map(Number);
    close(west, 0, 1e-6); close(south, 0, 1e-6); close(east, 20037508.342789244, 1e-6); close(north, 20037508.342789244, 1e-6);
    // The scheme `tms` counts rows from the south; `{quadkey}` is the tile as digits in base 4.
    assert.equal(tileURL({...src, tiles: ['t/{z}/{x}/{y}'], tms: true}, 3, 2, 1), 't/3/2/6');
    assert.equal(tileURL({...src, tiles: ['q/{quadkey}']}, 3, 3, 5), 'q/213');
});

test('sources: a tile URL replaces {prefix} and {ratio} as MapLibre GL JS does', async () => {
    const {tileURL} = await import('../../src/style/resolve.ts');
    const src = {type: 'vector', tiles: ['https://{prefix}.example.org/{z}/{x}/{y}{ratio}.pbf?p={prefix}'], minzoom: 0, maxzoom: 22, tileSize: 512} as any;
    assert.equal(tileURL(src, 5, 27, 10), 'https://ba.example.org/5/27/10.pbf?p=ba');
    assert.equal(tileURL(src, 5, 27, 10, 2), 'https://ba.example.org/5/27/10@2x.pbf?p=ba');
    assert.equal(tileURL(src, 5, 27, 10, 1), 'https://ba.example.org/5/27/10.pbf?p=ba');
});

test('vector tiles: zeros after the end of the tile are not read', async () => {
    const {decodeVectorTile} = await import('../../src/tiles/mvt.ts');
    // (A protocol can give a tile in a larger buffer.)
    const padded = new Uint8Array(bytes.length + 4096);
    padded.set(bytes);
    assert.deepEqual(Object.keys(decodeVectorTile(padded)), Object.keys(decodeVectorTile(bytes)));
});

test('server: the credits of the first view keep text and http(s) links only', () => {
    assert.equal(cleanCredits('© <a href="https://osm.org/copyright" onclick="x()" target="_blank">OpenStreetMap</a> contributors'), '© <a href="https://osm.org/copyright">OpenStreetMap</a> contributors');
    assert.equal(cleanCredits('&copy; Tiles & data'), '&copy; Tiles &amp; data');
    // Hostile values: nothing but text and the links that the function writes can come out.
    for (const bad of [
        '© Tiles <img src=x onerror=window.xss=1 ',
        '<img src=x onerror="window.xss=1">',
        '<a href="javascript:alert(1)">x</a>',
        '<a href="https://ok.example/" onmouseover="alert(1)">x</a><script>alert(1)</script>',
        '<a href="https://ok.example/"><img src=x onerror=alert(1)></a',
        '<svg/onload=alert(1)>', '"><script>alert(1)</script>', '<a href=\'https://ok.example/"onclick="x\'>y</a>',
    ]) {
        const out = cleanCredits(bad), tags = out.match(/<[^>]*>?/g) ?? [];
        assert.ok(tags.every(t => t === '</a>' || /^<a href="https?:\/\/[^"<>]*">$/.test(t)), `${bad} -> ${out}`);
        assert.ok(!out.includes('javascript:'), `${bad} -> ${out}`);
    }
});

test('geojson: a line that crosses 180° of longitude is sliced into the tiles on both sides', async () => {
    const {prepareGeoJSON, sliceGeoJSON} = await import('../../src/tiles/geojson.ts');
    const src = prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[121, 31], [200, 40], [241, 34]]}});
    // At zoom 1, tile (0, 0) covers -180..0 and holds the part of the line from 180 to 241, shifted by one world.
    assert.ok(Object.values(sliceGeoJSON(src, 1, 0, 0))[0]?.features.length, 'the part past 180° is in the western tile');
    assert.ok(Object.values(sliceGeoJSON(src, 1, 1, 0))[0]?.features.length);
    // A line west of -180° is in the eastern tiles.
    const neg = prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-200, 10], [-190, 20]]}});
    assert.ok(Object.values(sliceGeoJSON(neg, 1, 1, 0))[0]?.features.length, 'the part west of -180° is in the eastern tile');
});

test('text-font defaults to the style specification default (#256)', () => {
    const l: any = compileLayer({id: 't', type: 'symbol', source: 's', 'source-layer': 'poi', layout: {'text-field': 'x'}})!;
    assert.deepEqual(l.p.font.eval(10, {properties: {}}), ['Open Sans Regular', 'Arial Unicode MS Regular']);
});

test('labels: text along a line that is too short for it is rejected before the points of the line are projected (#49)', async () => {
    const {placeLabels} = await import('../../src/labels/placement.ts');
    const {EstimateShaper} = await import('../../src/labels/text.ts');
    const layer = compileLayer({id: 'names', type: 'symbol', source: 's', 'source-layer': 'transportation_name', layout: {'text-field': '{name}', 'symbol-placement': 'line'}})!;
    const real = buildTile(bytes, TILE.z, [layer], false).labels.names.find(l => l.line && l.text.length > 8)!;
    const id = {...TILE, w: 0, key: `${TILE.z}/${TILE.x}/${TILE.y}`}, n = 2 ** TILE.z;
    for (const pitch of [0, 50]) {
        const tr = camera(pitch, 20);
        // A straight line of 41 points through the centre of the view, `step` tile units apart.
        const x = (mercX(-74.006) * n - TILE.x) * 4096, y = (mercY(40.7128) * n - TILE.y) * 4096;
        // (A label has most of its fields, the text among them, on its prototype, so it is changed in place rather than copied.)
        const line = (step: number) => Object.assign(real, {x, y, angle: 0, line: undefined, path: Array.from({length: 82}, (_, i) => i % 2 ? y : x + (i / 2 - 20) * step), pathIndex: 20});
        let calls = 0;
        const project = tr.projectTile.bind(tr);
        tr.projectTile = (...a: Parameters<typeof project>) => { calls++; return project(...a); };
        const projectPoints = tr.projectPoints.bind(tr);
        tr.projectPoints = (...a: Parameters<typeof projectPoints>) => { calls += a[2]; projectPoints(...a); };
        const place = (l: typeof real) => { calls = 0; return placeLabels(tr, renderItems(tr, [id], () => ({labels: {names: [l]}})), [layer], new EstimateShaper(), new CollisionGrid()); };
        assert.equal(place(line(1)).length, 0);
        assert.equal(calls, 2, `pitch ${pitch}: only the anchor and the direction of the line are projected`);
        assert.equal(place(line(40)).length, 1, `pitch ${pitch}: text that fits its line is placed`);
        assert.ok(calls > 41);
    }
});

test('labels: the test for the same text nearby reads only nearby labels when one text repeats thousands of times (#332)', async () => {
    const {placeLabels} = await import('../../src/labels/placement.ts');
    const {EstimateShaper} = await import('../../src/labels/text.ts');
    const {prepareGeoJSON, sliceGeoJSON} = await import('../../src/tiles/geojson.ts');
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': 'Parking', 'text-allow-overlap': true}})!;
    const n = 2 ** TILE.z, lng = (TILE.x + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (TILE.y + 0.5) / n))) * 180 / Math.PI;
    const point = {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lng, lat]}};
    const base = buildTile(sliceGeoJSON(prepareGeoJSON(point), TILE.z, TILE.x, TILE.y), TILE.z, [layer], false).labels.p[0];
    // Two tiles side by side, each with 3000 labels "Parking" at random places away from the edges. 40 labels of the left tile lie at its
    // right edge, less than a pixel from 40 labels of the right tile, which are duplicates of them.
    let seed = 7;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const at = (x: number, y: number) => Object.assign(Object.create(base), {x, y});
    const inside = () => at(64 + rnd() * 3968, rnd() * 4096);
    const left = Array.from({length: 3000}, (_, i) => i < 40 ? at(4095.9, i * 100 + 50) : inside());
    const right = Array.from({length: 3000}, (_, i) => i < 40 ? at(0.2, i * 100 + 50) : inside());
    const ids = [0, 1].map(dx => ({z: TILE.z, x: TILE.x + dx, y: TILE.y, w: 0, key: `${TILE.z}/${TILE.x + dx}/${TILE.y}`}));
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([(TILE.x + 1) / n * 360 - 180, lat], 13, 0, 0);
    const hypot = Math.hypot;
    let calls = 0;
    Math.hypot = (...a: number[]) => { calls++; return hypot(...a); };
    let out;
    try {
        out = placeLabels(tr, renderItems(tr, ids, key => ({labels: {p: key === ids[0].key ? left : right}})), [layer], new EstimateShaper(), new CollisionGrid());
    } finally { Math.hypot = hypot; }
    // The old test of every pair placed the same labels: all but the 40 duplicates.
    assert.equal(out.length, 6000 - 40);
    assert.ok(out.every(p => p.src.x !== 0.2), 'the labels at the edge of the right tile are the duplicates');
    // The test of every pair took about 9 million distances here.
    assert.ok(calls < 60000, `${calls} distances for 6000 labels`);
});

test('sizes: a size of zoom and feature is found at the zoom that an overzoomed tile is built for (#249)', async () => {
    const {prepareGeoJSON, sliceGeoJSON} = await import('../../src/tiles/geojson.ts');
    const n = 2 ** 14, lng = (TILE.x + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (TILE.y + 0.5) / n))) * 180 / Math.PI;
    const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {k: 2}, geometry: {type: 'Point', coordinates: [lng, lat]}}]};
    const stops = (low: number) => ['interpolate', ['linear'], ['zoom'], 14, ['*', low, ['get', 'k']], 20, ['*', 20, ['get', 'k']]];
    const symbol = compileLayer({id: 's', type: 'symbol', source: 'g', layout: {'icon-image': 'pin', 'text-field': 'A', 'icon-size': stops(2), 'text-size': stops(8)}})!;
    const circle = compileLayer({id: 'c', type: 'circle', source: 'g', paint: {'circle-radius': stops(2)}})!;
    // A tile of zoom 14, the deepest level of its source, built for the map at zoom 17. Each size is 2 * (low + (20 - low) * (zoom - 14) / 6).
    const tile = buildTile(sliceGeoJSON(prepareGeoJSON(data), TILE.z, TILE.x, TILE.y), TILE.z, [symbol, circle], 17);
    const l = tile.labels.s[0];
    assert.equal(tile.z, 17);
    assert.deepEqual([l.icon!.size, l.icon!.size1], [22, 28]);
    assert.deepEqual([l.size0, l.size1], [28, 32]);
    assert.equal(tile.layers.c.radius![0], 22);
});

test('style: an over-zoomed tile evaluates layout properties at the over-zoomed zoom, as in MapLibre, and checks maxzoom at its own zoom (#994)', async () => {
    const {prepareGeoJSON, sliceGeoJSON} = await import('../../src/tiles/geojson.ts');
    const n = 2 ** 14, lng = (TILE.x + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (TILE.y + 0.5) / n))) * 180 / Math.PI;
    const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lng, lat]}}]};
    const symbol = compileLayer({id: 's', type: 'symbol', source: 'g', layout: {'text-field': 'A', 'text-transform': ['step', ['zoom'], 'none', 15, 'lowercase']}})!;
    const circle = compileLayer({id: 'c', type: 'circle', source: 'g', maxzoom: 15})!;
    const build = (overscaled: number | false) => buildTile(sliceGeoJSON(prepareGeoJSON(data), TILE.z, TILE.x, TILE.y), TILE.z, [symbol, circle], overscaled);
    // A tile of zoom 14 at its own zoom: "A", and the circle layer is drawn.
    assert.equal(build(false).labels.s[0].text, 'A');
    assert.ok(build(false).layers.c);
    // The same tile over-zoomed to 16: the step at 15 applies. The layer with maxzoom 15 stays in the tile: the map hides
    // it by its own zoom, and shows it at once when the map zooms out below 15 before the tile is built again.
    assert.equal(build(16).labels.s[0].text, 'a');
    assert.ok(build(16).layers.c);
});

test('sizes: the GPU buffers of a circle keep the radius at the next zoom, which the map mixes in between levels (#1815)', () => {
    const geom = {coords: Int16Array.from([10, 20]), ringEnds: Uint32Array.from([1]), featEnds: Uint32Array.from([1])};
    const gl = tessellate({type: 'circle', geom, radius: Float32Array.from([0]), radius1: Float32Array.from([10])}) as any;
    assert.deepEqual([...gl.radius], [0, 0, 0, 0]);
    assert.deepEqual([...(gl.radius1 ?? [])], [10, 10, 10, 10]);
});

test('geojson: generateId gives each feature its index in the data as its id, replacing any id', async () => {
    const {prepareSource} = await import('../../src/tiles/geojson.ts');
    const data = {type: 'FeatureCollection', features: [
        {type: 'Feature', id: 7, properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}},
        {type: 'Feature', properties: {}, geometry: null},
        {type: 'Feature', properties: {}, geometry: {type: 'MultiPoint', coordinates: [[1, 1], [2, 2]]}},
    ]};
    assert.deepEqual(prepareSource(data).features.map(f => f.id), [7, undefined]);
    assert.deepEqual(prepareSource(data, {generateId: true}).features.map(f => f.id), [0, 2], 'a feature without geometry still counts');
});

test('a URL of a custom protocol that has another URL inside stays as it is written (#571)', async () => {
    const {resolveStyle} = await import('../../src/style/style.ts');
    const inner = 'cog://https://example.com/a.tif', asked: string[] = [];
    const fetchFn = (async (url: string) => {
        asked.push(String(url));
        return new Response(JSON.stringify(String(url).endsWith('.geojson') ? {type: 'FeatureCollection', features: []} : {tiles: [inner + '/{z}/{x}/{y}']}));
    }) as typeof fetch;
    const style = {version: 8, sprite: 'made://https://example.com/sprite', sources: {
        a: {type: 'raster', url: inner},
        b: {type: 'raster', tiles: ['made://https://example.com/{z}/{x}/{y}.png']},
        c: {type: 'geojson', data: 'made://https://example.com/c.geojson'},
        d: {type: 'raster', tiles: ['tiles/{z}/{x}/{y}.png']},
    }, layers: []};
    const resolved = await resolveStyle(style, fetchFn, 'https://example.org/styles/style.json');
    assert.deepEqual(asked.sort(), [inner, 'made://https://example.com/c.geojson']);
    assert.deepEqual(resolved.sources.a.tiles, [inner + '/{z}/{x}/{y}']);
    assert.deepEqual(resolved.sources.b.tiles, ['made://https://example.com/{z}/{x}/{y}.png']);
    assert.equal(resolved.sprite, 'made://https://example.com/sprite');
    // (A relative URL is still joined to the URL of the style.)
    assert.deepEqual(resolved.sources.d.tiles, ['https://example.org/styles/tiles/{z}/{x}/{y}.png']);
});

test('transform: at pitch 85 the ground reaches above the horizon to the far plane of MapLibre GL JS (#1817)', () => {
    // The camera of the render test sky/sky-color/default. MapLibre GL JS works out its far plane for a plane 100 m below
    // the camera (34 m up here), and its background ends 15.95 px above the centre, at row 48 of 128.
    const t = new Transform(); t.width = 256; t.height = 128; t.maxPitch = 85; t.set([35.38, 31.55], 15, 0, 85);
    close(t.groundTop(), 15.95, 0.02);
    assert.ok(t.cy - t.groundTop() < 48.5, 'row 48 is ground');
});

test('transform: at a high zoom the tile cover reaches the row where the ground ends, above the horizon (#5475)', () => {
    // A camera lower than 100 m draws the ground above the horizon, up to the far plane. (From zoom 19 on, that ground is
    // more than 50 times the distance to the center away.)
    for (const zoom of [16, 17, 18, 19, 20, 22]) for (const [bearing, roll] of [[0, 0], [20, 0], [-100, 0], [20, 30]]) for (const pitch of [75, 80, 85]) {
        const t = new Transform(); t.width = 360; t.height = 400; t.maxPitch = 85; t.set([8.5417, 47.3769], zoom, bearing, pitch, roll);
        const tiles = t.tileCover(0, 14, 512), top = t.groundTop(), r = roll * Math.PI / 180;
        for (const up of [top - 0.1, (top + t.horizon()) / 2, t.horizon()]) for (let u = -260; u <= 260; u += 20) {
            const x = t.cx + Math.cos(r) * u - Math.sin(r) * up, y = t.cy - Math.sin(r) * u - Math.cos(r) * up;
            if (x < 0 || x > 360 || y < 0 || y > 400) continue;
            const [mx, my] = t.screenToMerc(x, y, 0, true);
            assert.ok(tiles.some(q => { const n = 2 ** q.z; return Math.floor(mx * n) === q.x + q.w * n && Math.floor(my * n) === q.y; }),
                `zoom ${zoom}, pitch ${pitch}, bearing ${bearing}, roll ${roll}: no tile ${up.toFixed(1)} px above the center, at ${x.toFixed(0)},${y.toFixed(0)}`);
        }
        assert.ok(tiles.length <= 12, `zoom ${zoom}, pitch ${pitch}: ${tiles.length} tiles`);
    }
});

test('transform: a pitch up to 180, with a tile cover and a far plane that stop at the horizon (#886, #897)', () => {
    const t = new Transform(); t.width = 1024; t.height = 768; t.maxPitch = 180; t.set([-74.006, 40.7128], 14, 0, 85);
    assert.equal(t.pitch, 85, 'a pitch above 60 is kept');
    t.set(undefined, undefined, undefined, 200); assert.equal(t.pitch, 180, 'the pitch stops at 180');
    t.set(undefined, undefined, undefined, 85);
    // The horizon of MapLibre GL JS: d · min(0.85 · tan(5°), tan(4.25°)) above the centre.
    const d = t.cameraDistance, h = t.horizon();
    close(h, d * Math.min(0.85 * Math.tan(5 * Math.PI / 180), Math.tan(4.25 * Math.PI / 180)), 1e-6);
    // A point above the horizon is taken on the horizon.
    assert.deepEqual(t.screenToMerc(512, 0), t.screenToMerc(512, t.cy - h));
    const tiles = t.tileCover(0, 14);
    assert.ok(tiles.length <= 40, `${tiles.length} tiles at pitch 85 (55 before the horizon)`);
    // The far plane reaches the ground at the horizon: a point there is inside the depth range, one 1.5 times as far is not.
    // (In a tile of zoom 10, so that 32-bit floats keep the depth exact.)
    const [cx, cy] = [mercX(-74.006), mercY(40.7128)], [hx, hy] = t.screenToMerc(512, t.cy - h + 0.5), n = 1024, tx = Math.floor(cx * n), ty = Math.floor(cy * n);
    const m = t.tileMatrix4({z: 10, x: tx, y: ty, w: 0, key: ''});
    const clipZ = (mx: number, my: number) => { const x = (mx * n - tx) * 4096, y = (my * n - ty) * 4096; return (m[2] * x + m[6] * y + m[14]) / (m[3] * x + m[7] * y + m[15]); };
    assert.ok(clipZ(hx, hy) < 1, 'the horizon is in front of the far plane');
    assert.ok(clipZ(cx + (hx - cx) * 1.5, cy + (hy - cy) * 1.5) > 1, 'ground beyond the horizon is behind it');
    console.log(`pitch 85: ${tiles.length} tiles on zooms ${Math.min(...tiles.map(x => x.z))} to ${Math.max(...tiles.map(x => x.z))}`);
});

test('transform: unproject gives the point of MapLibre GL JS above, at and below the horizon (#899)', () => {
    const t = new Transform(); t.width = 1024; t.height = 768; t.maxPitch = 180;
    // Values of MapLibre GL JS 6.17 (MercatorTransform.screenPointToLocation) for x = 300, center -74.006, 40.7085, zoom 14.
    const cases: [number, number, number, number][] = [
        [60, 460, -74.0142, 40.7041], [60, 0, -74.0275, 40.7676],
        [70, 0, -74.1141, 41.1410], [70, 26, -74.0682, 40.9410], [70, 29, -74.0653, 40.9283],
        [85, 0, -74.0028, 40.6575], [85, 278, -73.8301, 39.9392], [85, 297, -74.0725, 40.9455], [85, 318, -74.0324, 40.7798],
        [100, 0, -74.0091, 40.6836], [100, 583, -74.4536, 42.5174], [100, 767, -73.9957, 40.6274],
    ];
    for (const [pitch, y, lng, lat] of cases) {
        t.set([-74.006, 40.7085], 14, 0, pitch);
        const [a, b] = t.unproject(300, y, true);
        close(a, lng, 6e-5); close(b, lat, 6e-5);
    }
    // Up to a pitch of 60, a point below the horizon is where it was before, with and without `exact`.
    for (const pitch of [0, 30, 60]) {
        t.set([-74.006, 40.7085], 14, 20, pitch);
        for (let y = Math.ceil(t.cy - t.horizon()); y <= 768; y += 37) for (const x of [0, 300, 1024]) {
            const before = t.screenToMerc(x, y), after = t.screenToMerc(x, y, t.flatZ, true);
            close(after[0], before[0], 1e-12); close(after[1], before[1], 1e-12);
        }
    }
});

test('transform: unproject gives the point of MapLibre GL JS near a pitch of 90 (#1907)', () => {
    const t = new Transform(); t.width = 1024; t.height = 768; t.maxPitch = 180;
    // Values of MapLibre GL JS 6.17 (MercatorTransform.screenPointToLocation) for x = 300, center -74.006, 40.7085, zoom 14.
    // At a pitch of 90 the camera is on the ground, and every ray meets the ground at the camera.
    const cases: [number, number, number, number][] = [
        [89.5, 0, -74.005755, 40.670004], [89.5, 200, -74.005474, 40.668845], [89.5, 384, -74.015098, 40.7085],
        [89.5, 450, -74.007203, 40.675969], [89.5, 600, -74.006405, 40.672679], [89.5, 767, -74.006233, 40.671971],
        [89.9, 0, -74.005952, 40.670816], [89.9, 200, -74.005899, 40.670599], [89.9, 384, -74.015098, 40.7085],
        [89.9, 450, -74.006269, 40.672122], [89.9, 600, -74.006084, 40.671359], [89.9, 767, -74.006048, 40.671209],
        [90, 0, -74.006, 40.671013], [90, 200, -74.006, 40.671013], [90, 384, -74.006, 40.671013],
        [90, 450, -74.006, 40.671013], [90, 600, -74.006, 40.671013], [90, 767, -74.006, 40.671013],
        [90.1, 0, -74.006047, 40.671208], [90.1, 200, -74.006098, 40.671418], [90.1, 384, -74.015098, 40.7085],
        [90.1, 450, -74.005714, 40.669835], [90.1, 600, -74.005915, 40.670661], [90.1, 767, -74.005952, 40.670815],
    ];
    for (const [pitch, y, lng, lat] of cases) {
        t.set([-74.006, 40.7085], 14, 0, pitch);
        const [a, b] = t.unproject(300, y, true);
        close(a, lng, 1e-5); close(b, lat, 1e-5);
    }
    // A ray along the plane with the camera above it (pitch 45, field of view 90, top row) is far away, as in MapLibre GL JS (lat 90).
    const f = new Transform(); f.width = 400; f.height = 300; f.set([0, 0], 10, 0, 45); f.fov = Math.PI / 2;
    assert.ok(f.unproject(200, 0, true)[1] > 85, String(f.unproject(200, 0, true)));
});

test('transform: above a pitch of 90 the camera looks up, and screen positions invert on both sides of the ground (#897)', () => {
    const t = new Transform(); t.width = 512; t.height = 512; t.maxPitch = 180;
    // Through the tile matrix (what the GPU draws) and back with screenToMerc: the point must come back.
    const roundTrip = (mx: number, my: number, z = 0) => {
        const n = 1024, tx = Math.floor(mx * n), ty = Math.floor(my * n), m = t.tileMatrix4({z: 10, x: tx, y: ty, w: 0, key: ''});
        const x = (mx * n - tx) * 4096, y = (my * n - ty) * 4096, h = t.elevation + z / t.pixelsPerMetre, w = m[3] * x + m[7] * y + m[11] * h + m[15];
        assert.ok(w > 0, 'the point is in front of the camera');
        const sx = ((m[0] * x + m[4] * y + m[8] * h + m[12]) / w + 1) / 2 * t.width, sy = (1 - (m[1] * x + m[5] * y + m[9] * h + m[13]) / w) / 2 * t.height;
        const back = t.screenToMerc(sx, sy, z);
        close(back[0], mx, 1e-7); close(back[1], my, 1e-7);
        return [sx, sy];
    };
    t.set([35.38, 31.55], 10, 0, 95);
    assert.equal(t.pitch, 95);
    const [cx, cy] = [mercX(35.38), mercY(31.55)], step = 1 / 1024 / 8;
    // The map center 10 km above the ground (MapLibre's test high-pitch/pitch95): the camera is above the ground and
    // sees it below the horizon, which MapLibre GL JS puts below the middle of the screen.
    t.elevation = 10000;
    const sea = -t.elevation * t.pixelsPerMetre;
    assert.ok(t.horizon() < 0, 'the horizon is below the center');
    const [, groundY] = roundTrip(cx + step, cy - 4 * step, sea);
    assert.ok(groundY > t.cy - t.horizon(), 'the ground is below the horizon');
    const [hx, hy] = t.cameraPosition(); assert.ok(Math.hypot(hx - cx, hy - cy) > 0, 'the camera sits back from the center');
    // The center on the ground: the camera is below the ground plane and sees it from below. Ground between the camera
    // and the center is above the middle of the screen, and ground beyond the center is below it (toward the horizon).
    t.elevation = 0;
    assert.ok(roundTrip(cx, cy + step)[1] < t.cy, 'the ground nearer than the center is above the middle of the screen');
    assert.ok(roundTrip(cx, cy - step)[1] > t.cy, 'the ground beyond the center is below the middle of the screen');
    roundTrip(cx, cy);
    // A point below the line where the view rays turn upward is taken on that line, and every corner gives a position.
    for (const [x, y] of [[0, 0], [512, 0], [512, 512], [0, 512]]) assert.ok(t.screenToMerc(x, y).every(Number.isFinite), `corner ${x},${y}`);
    assert.deepEqual(t.screenToMerc(256, 512), t.screenToMerc(256, 400));
    const tiles = t.tileCover(0, 14);
    assert.ok(tiles.length > 0 && tiles.length < 200, `${tiles.length} tiles at pitch 95`);
    // With 3D terrain the camera below the ground takes about as many tiles as the camera above it at the mirrored pitch
    // (1931 tiles of zoom 15 at pitch 95 without the absolute height of the camera, and the map never became idle).
    const terrainTiles = (pitch: number) => { t.set(undefined, undefined, undefined, pitch); t.heightAt = () => 0; t.groundRange = [-100, 100]; const n = t.tileCover(0, 15, 256).length; t.heightAt = undefined; t.groundRange = undefined; return n; };
    const [under, over] = [terrainTiles(95), terrainTiles(85)];
    assert.ok(under <= 2 * over, `${under} tiles at pitch 95, ${over} at pitch 85`);
    // Looking straight up.
    t.set(undefined, undefined, undefined, 180); t.elevation = 10000;
    roundTrip(cx, cy, 0);
});

test('transform: a drag through a pitch of 90 has no frame in which the ground is one point (#897)', () => {
    const t = new Transform(); t.width = 512; t.height = 512; t.maxPitch = 180; t.set([35.38, 31.55], 10, 0, 89);
    // At exactly 90 the camera on the ground is in the plane of the ground. Every pixel mapped to one point, and the tile
    // cover went 8 -> 2 -> 28 between 89, 90 and 91.
    const spread = () => { const pts = [[0, 300], [512, 300], [0, 512], [512, 512]].map(([x, y]) => t.screenToMerc(x, y)); return Math.max(...pts.map(p => Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]))); };
    const counts: number[] = [];
    for (const pitch of [89, 89.9, 90, 90.1, 91]) {
        t.set(undefined, undefined, undefined, pitch);
        assert.ok(spread() > 1e-5, `pitch ${pitch}: the corners of the screen are apart on the ground`);
        counts.push(t.tileCover(0, 14).length);
    }
    assert.ok(Math.min(...counts) > 0 && Math.max(...counts) <= 3 * Math.min(...counts), `tiles at 89, 89.9, 90, 90.1, 91: ${counts}`);
    // The same with the center 10 km above the ground (setCenterElevation): the camera is in the plane of the center.
    t.elevation = 10000; t.set(undefined, undefined, undefined, 90);
    assert.ok(spread() > 1e-5, 'pitch 90 with a center above the ground');
});

test('sizedSVG accepts a comment, an XML declaration and a DOCTYPE before the svg element (#3234)', () => {
    for (const head of ['<!-- a -->', '<?xml version="1.0"?>\n<!-- a -->\n', '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">', '<!-- <svg width="1"> -->']) {
        assert.match(sizedSVG(head + '<svg width="9" height="9"><rect/></svg>', 18, 18), /width="18" height="18" viewBox="0 0 9 9"><rect\/><\/svg>$/);
    }
});

test('sizedSVG accepts an svg element that closes itself', () => {
    assert.match(sizedSVG('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>', 18, 18), /width="18" height="18" viewBox="0 0 9 9"><\/svg>$/);
    assert.match(sizedSVG('<!-- a --><svg viewBox="0 0 4 5" />\n', 8, 10), /viewBox="0 0 4 5"><\/svg>$/);
    for (const open of ['<svg width="9" height="9">', '<svg width="9"/><rect/>']) assert.throws(() => sizedSVG(open, 1, 1), /single <svg> element/);
});

test('parseSVG skips a long prolog in linear time (#3234, #4953)', () => {
    // (The least of five runs, so that a pause of a loaded machine in one run does not count. Sixteen times the length takes about sixteen times as long, and a quadratic cost takes 256 times as long. The limit of 100 leaves room for the memory and the load of a busy machine.)
    const best = (run: () => void) => { let least = Infinity; for (let i = 0; i < 5; i++) { const t0 = performance.now(); run(); least = Math.min(least, performance.now() - t0); } return least; };
    const closed = (n: number) => { const s = '<!--a-->'.repeat(n) + 'x'; return best(() => assert.throws(() => sizedSVG(s, 1, 1))); };
    closed(500);
    const small = Math.max(closed(2000), 2), big = closed(32000);
    assert.ok(big < small * 100, `32000 comments took ${big} ms, 2000 took ${small} ms`);
    const opened = (n: number) => { const s = '<!--'.repeat(n); return best(() => { svgSize(s); }); };
    opened(500);
    const so = Math.max(opened(2000), 2), bo = opened(32000);
    assert.ok(bo < so * 100, `32000 unclosed comments took ${bo} ms, 2000 took ${so} ms`);
    assert.match(sizedSVG('<!--a-->'.repeat(5000) + '<svg width="9" height="9"></svg>', 2, 2), /width="2"/);
});

test('escapeXML drops the characters that XML 1.0 does not allow and keeps tab, LF and CR (#4267)', () => {
    assert.equal(escapeXML('a\u000bb\u000cc￾d￿e\u0000f\u001fg\t\n\r<'), 'abcdefg\t\n\r&#60;');
});
