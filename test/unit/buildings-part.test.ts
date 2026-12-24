// The size pass of #2861: the shaders and the drawing code of fill-extrusion layers are the part `buildings` of the
// worker (map-jr-gl-worker-buildings.js), and the worker file and server.js do not have them.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const sources = (file: string): string[] => JSON.parse(readFileSync(`dist/${file}.map`, 'utf8')).sources.map((s: string) => s.replace(/^.*\/src\//, 'src/'));

test('the code that draws buildings is the part buildings, and not in the worker file or server.js', () => {
    const file = 'src/engine/buildings.ts';
    for (const f of ['map-jr-gl-worker.js', 'server.js']) assert.ok(!sources(f).includes(file), f);
    assert.ok(sources('map-jr-gl-worker-buildings.js').includes(file));
    assert.match(readFileSync('dist/map-jr-gl-worker-buildings.js', 'utf8'), /^var MapJrPart=/m);
});
