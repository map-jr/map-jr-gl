// The programs that a part adds on demand start to link before their first draw, and the engine can ask whether one
// has linked without waiting for it (#3861): in Safari the query of LINK_STATUS waited 130 to 200 ms for the program
// `terrain`, and the frames of a flight stopped for that time. The first frame starts the programs of the layers before
// the others (#3880): in Safari with a cold shader cache the 14 built-in programs took 550 ms to link together. A switch
// to the globe waits until the globe variants of the programs have linked (#3861): on an iPhone 12 mini the first frame
// of the globe waited about 300 ms for them.
import {test} from 'node:test';
import assert from 'node:assert/strict';

const LINK_STATUS = 0x8B82, COMPLETION_STATUS = 0x91B1;

/** A renderer on a WebGL context that records the links and the queries. `done` is the set of programs whose link has ended. */
async function renderer(parallel = true) {
    const {GLRenderer, SHADERS} = await import('../../src/engine/gl.ts');
    const linked: {source: string}[] = [], asked: [object, number][] = [], done = new Set<object>();
    const gl = {
        VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, LINK_STATUS, ACTIVE_UNIFORMS: 0x8B86,
        getExtension: (name: string) => name === 'KHR_parallel_shader_compile' && parallel ? {} : null,
        createProgram: () => ({source: ''}),
        createShader: () => ({}),
        shaderSource: (s: {source?: string}, source: string) => { s.source = source; },
        compileShader() {},
        attachShader: (p: {source: string}, s: {source: string}) => { p.source += s.source; },
        linkProgram: (p: {source: string}) => { linked.push(p); },
        getProgramParameter: (p: object, name: number) => { asked.push([p, name]); return name === COMPLETION_STATUS ? done.has(p) : name === LINK_STATUS ? true : 0; },
        isContextLost: () => false,
    };
    const r = Object.assign(Object.create(GLRenderer.prototype), {gl, programs: {}, globePrograms: {}, parallel, linkedAll: false}) as any;
    /** The start of a frame with layers of these types (see `linkNew`). */
    const frame = (...types: string[]) => r.linkNew({layers: frameLayers(types), tr: {zoom: 10}, buildingsCode: SHADERS.extrusion && {}});
    return {r, SHADERS, linked, asked, done, frame};
}
const NO_PATTERN = {dd: false, eval: () => undefined};
let lastTypes = '', lastLayers: object[] = [];
/** Layers of these types, the same array for the same types, as the engine gives the same `layers` to each frame. */
function frameLayers(types: string[]) {
    if (types.join() !== lastTypes) { lastTypes = types.join(); lastLayers = types.map(type => ({type, p: {pattern: NO_PATTERN}})); }
    return lastLayers;
}

test('a program that a part adds after the first frame starts to link at once, and linked() does not wait for it', async () => {
    const {r, SHADERS, linked, asked, done, frame} = await renderer();
    assert.equal(r.linked('terrain'), true, 'before the first frame the engine does not wait');
    assert.equal(linked.length, 0);
    frame('fill');
    r.linkedAll = true;
    frame('fill');
    const first = linked.length;
    (await import('../../src/engine/terrain.ts')).registerShaders();
    assert.equal(r.linked('terrain'), false);
    const terrain = linked.slice(first);
    assert.equal(terrain.length, 1, 'only the new program links');
    assert.ok(terrain[0].source.includes(SHADERS.terrain![0]));
    // (Only COMPLETION_STATUS_KHR was asked, which does not wait for the compile.)
    assert.deepEqual(asked.filter(([p]) => p === terrain[0]).map(([, name]) => name), [COMPLETION_STATUS]);
    done.add(terrain[0]);
    assert.equal(r.linked('terrain'), true);
    assert.equal(linked.length, first + 1, 'no program links twice');
});

test('without KHR_parallel_shader_compile, linked() says true, because the browser cannot say without a wait', async () => {
    const {r, frame} = await renderer(false);
    frame('fill');
    (await import('../../src/engine/terrain.ts')).registerShaders();
    assert.equal(r.linked('terrain'), true);
});

test('a program that a part adds starts in the next frame, before the programs of the layers have linked (#4175)', async () => {
    const {SHADERS, linked, frame} = await renderer();
    const names = () => linked.map(p => Object.keys(SHADERS).find(n => p.source.endsWith(SHADERS[n as keyof typeof SHADERS]![1])));
    frame('fill');
    (await import('../../src/engine/terrain.ts')).registerShaders();
    frame('fill');
    assert.deepEqual(names(), ['fill', 'edge', 'terrain']);
});

test('the first frame starts the programs of the layers, and the others start once those have linked', async () => {
    const {r, SHADERS, linked, done, frame} = await renderer();
    const names = () => linked.map(p => Object.keys(SHADERS).find(n => p.source.endsWith(SHADERS[n as keyof typeof SHADERS]![1])));
    (await import('../../src/engine/terrain.ts')).registerShaders();
    frame('background', 'fill', 'line');
    assert.deepEqual(names(), ['fill', 'edge', 'line', 'terrain'], 'only the programs of the layers, in the order of the layers, and of a part that has loaded');
    frame('background', 'fill', 'line');
    assert.equal(linked.length, 4, 'nothing else starts while those link');
    for (const p of linked) done.add(p);
    frame('background', 'fill', 'line');
    assert.ok(names().includes('circle') && names().includes('raster'), 'the others start once the first have linked');
    assert.equal(new Set(names()).size, linked.length, 'no program links twice');
});

test('without KHR_parallel_shader_compile, only the programs of the layers link before their first use (#4065)', async () => {
    // (In Firefox the first query of LINK_STATUS waits for every link that has started: on the macOS runner a frame of
    // the worker waited 3.6 s for 15 programs, of which the layers of the map needed 9.)
    const {r, SHADERS, linked, frame} = await renderer(false);
    const names = () => linked.map(p => Object.keys(SHADERS).find(n => p.source.endsWith(SHADERS[n as keyof typeof SHADERS]![1])));
    frame('background', 'fill', 'line');
    frame('background', 'fill', 'line');
    r.ready('fill');
    frame('background', 'fill', 'line');
    assert.deepEqual(names(), ['fill', 'edge', 'line'], 'the other built-in programs do not start');
    r.ready('circle');
    assert.deepEqual(names(), ['fill', 'edge', 'line', 'circle'], 'a program links at its first use');
});

test('the programs of the buildings start with the layers once the part buildings has loaded, and only in a map that has buildings (#2861)', async () => {
    for (const parallel of [true, false]) {
        const {r, SHADERS, linked, frame} = await renderer(parallel);
        const names = () => linked.map(p => Object.keys(SHADERS).find(n => p.source.includes(SHADERS[n as keyof typeof SHADERS]![0]) && p.source.endsWith(SHADERS[n as keyof typeof SHADERS]![1])));
        delete SHADERS.extrusion; delete SHADERS.extrusionWalls; delete SHADERS.extrusionPattern;
        frame('background', 'fill-extrusion');
        assert.deepEqual(names().filter(n => n?.startsWith('extrusion')), [], 'the part has not loaded');
        (await import('../../src/engine/buildings.ts')).registerShaders();
        const flat = await renderer(parallel);
        flat.frame('background');
        assert.ok(!flat.linked.some(p => p.source.includes(SHADERS.extrusion![0])), 'a map without buildings does not link them before its first programs');
        r.linkedFor = []; // (as the engine does when the part arrives)
        frame('background', 'fill-extrusion');
        assert.equal(linked.filter(p => p.source.includes(SHADERS.extrusion![0])).length, 2, 'extrusion and extrusionWalls, once each');
    }
});

test('a switch to the globe starts the globe variants of the programs and waits until they have linked', async () => {
    const {r, linked, asked, done, frame} = await renderer();
    const {holdGlobe} = await import('../../src/geo/globe.ts');
    frame('fill');
    r.ready('fill');
    const before = linked.length;
    const code = {GLOBE_GLSL: '/*globe*/', HALO: ['void main() {}', 'void main() {}']};
    // (An engine whose switch to the globe waits, with no tile to cut: see `holdGlobe`.)
    let repaints = 0;
    const engine = {globeWait: {stops: [0, 1], since: performance.now()}, tr: {globe: code}, renderer: r, style: {sources: {}}, layers: [], repaint: () => repaints++, invalidate() {}};
    assert.equal(holdGlobe.call(engine, new Set(), 1), false, 'the map stays flat while the variants link');
    const started = linked.slice(before);
    assert.ok(started.some(p => p.source.includes('#define GLOBE') && p.source.includes('/*globe*/')), 'the variant of fill starts before the first frame of the globe');
    assert.ok(repaints > 0, 'a frame comes again to ask');
    assert.deepEqual([...new Set(asked.filter(([p]) => started.includes(p as never)).map(([, name]) => name))], [COMPLETION_STATUS], 'only COMPLETION_STATUS_KHR was asked, which does not wait');
    for (const p of started) done.add(p);
    assert.equal(holdGlobe.call(engine, new Set(), 2), true, 'the map switches once they have linked');
    assert.equal(linked.length, before + started.length, 'no program links twice');
});
