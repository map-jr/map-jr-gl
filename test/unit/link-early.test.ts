// The programs that a part adds on demand start to link before their first draw, and the engine can ask whether one
// has linked without waiting for it (#3861): in Safari the query of LINK_STATUS waited 130 to 200 ms for the program
// `terrain`, and the frames of a flight stopped for that time.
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
    const r = Object.assign(Object.create(GLRenderer.prototype), {gl, programs: {}, globePrograms: {}}) as any;
    return {r, SHADERS, linked, asked, done};
}

test('a program that a part adds after the first frame starts to link at once, and linked() does not wait for it', async () => {
    const {r, SHADERS, linked, asked, done} = await renderer();
    assert.equal(r.linked('terrain'), true, 'before the first frame the engine does not wait');
    assert.equal(linked.length, 0);
    r.ready('fill');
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
    const {r} = await renderer(false);
    r.ready('fill');
    (await import('../../src/engine/terrain.ts')).registerShaders();
    assert.equal(r.linked('terrain'), true);
});
