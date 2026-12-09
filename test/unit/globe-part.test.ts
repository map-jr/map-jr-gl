// The size passes of #2006 and #2075: the globe, with the GLSL of its programs, is a part of the worker
// (map-jr-gl-worker-globe.js), and the server renderer reads the members of Math through the names of the plugin global-names.
// The server renderer has the maths of the globe (#3216), and none of its GLSL.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('the worker file has no globe code, and the part of the globe has it', () => {
    const sources = (file: string) => JSON.parse(readFileSync(`dist/${file}.map`, 'utf8')).sources.map((s: string) => s.replace(/^.*\/src\//, 'src/'));
    assert.ok(!sources('map-jr-gl-worker.js').includes('src/geo/globe.ts'));
    assert.ok(sources('map-jr-gl-worker-globe.js').includes('src/geo/globe.ts'));
    assert.match(readFileSync('dist/map-jr-gl-worker-globe.js', 'utf8'), /^var MapJrPart=/m);
});

test('the cut of tiles for the globe is the part subdivide, and the worker file and server.js do not have it (#2075)', () => {
    const sources = (file: string) => JSON.parse(readFileSync(`dist/${file}.map`, 'utf8')).sources.map((s: string) => s.replace(/^.*\/src\//, 'src/'));
    assert.ok(!sources('map-jr-gl-worker.js').includes('src/tiles/subdivide.ts'));
    assert.ok(!sources('server.js').includes('src/tiles/subdivide.ts'));
    assert.ok(sources('map-jr-gl-worker-subdivide.js').includes('src/tiles/subdivide.ts'));
    // (earcut is read from the worker file, and not copied into the part.)
    assert.ok(!sources('map-jr-gl-worker-subdivide.js').some((s: string) => s.includes('earcut')));
});

test('the GLSL of the globe and of its atmosphere is in the part of the globe, and not in the worker file or its part engine (#2075)', () => {
    // (32766.5 is the test for a pole of `GLOBE_GLSL`, 6471e3 the radius of the atmosphere of `HALO`.)
    // (The renderer, with VS_COMMON, is the part engine of the worker file: #3969.)
    const worker = readFileSync('dist/map-jr-gl-worker.js', 'utf8'), engine = readFileSync('dist/map-jr-gl-worker-engine.js', 'utf8'), part = readFileSync('dist/map-jr-gl-worker-globe.js', 'utf8');
    for (const glsl of ['32766.5', '6471e3']) {
        assert.ok(!worker.includes(glsl), `the worker file has ${glsl}`);
        assert.ok(!engine.includes(glsl), `the part engine has ${glsl}`);
        assert.ok(part.includes(glsl), `the part of the globe has no ${glsl}`);
    }
    assert.match(engine, /#ifdef GLOBE\nGLOBE_GLSL\n#else/, 'VS_COMMON keeps the place of the code of the globe');
});

test('the server renderer has the maths of the globe and none of its GLSL or WebGL, and reads each member of Math once', () => {
    // (The server render draws the globe since #3216, with the functions of globe.ts that do not draw with WebGL.)
    const code = readFileSync('dist/server.js', 'utf8'), reads = code.match(/\bMath\.\w+/g) ?? [];
    const sources = JSON.parse(readFileSync('dist/server.js.map', 'utf8')).sources as string[];
    assert.ok(sources.some(s => s.endsWith('/src/geo/globe.ts')));
    assert.ok(!sources.some(s => s.endsWith('/src/engine/gl.ts')));
    for (const glsl of ['32766.5', 'u_globe', 'drawElements']) assert.ok(!code.includes(glsl), `server.js has ${glsl}`);
    assert.equal(reads.length, new Set(reads).size, reads.join(' '));
});
