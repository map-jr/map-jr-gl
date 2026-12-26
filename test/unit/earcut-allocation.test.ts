// The triangulation of polygons in `toGL` allocates little (#3407). earcut made an object for each vertex of each polygon
// and a list of numbers for each call: 5.8 of the 8.8 MB that `toGL` allocated for the tile of the fixture. The patch
// `patches/earcut.patch` reuses the objects and the list of triangles between calls. The test takes the bytes that the
// sampling heap profiler of V8 sees in `toGL` and checks the share of them that earcut allocates (a number of bytes depends on the machine), and checks that the buffers are the ones that earcut made without the patch
// (a hash that was taken on main before the patch).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Session} from 'node:inspector/promises';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, toGL} from '../../src/tiles/tile.ts';
import {fourNumbersOf, withWallVertices, withoutDistances} from './building-vertices.ts';

const GOLDEN = '0250922877cc486c8fd5a87dae97fc628b4c536b89fe3bd772dbf435ccd51e40';
const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const layer = (id: string, source: string, type = 'fill', paint: object = {}) => compileLayer({id, type, source: 's', 'source-layer': source, paint} as never)!;
const layers = [layer('w', 'water'), layer('lc', 'landcover'), layer('lu', 'landuse'), layer('p', 'park'), layer('a', 'aeroway'), layer('b', 'building'), layer('bx', 'building', 'fill-extrusion', {'fill-extrusion-height': 20, 'fill-extrusion-color': '#ccc'})];
const ir = () => withWallVertices(buildTile(bytes, 14, layers, 14));

test('toGL: the buffers of the fills and extrusions of a tile are the ones of main', () => {
    const hash = createHash('sha256');
    let buffers = 0;
    const walk = (o: Record<string, unknown>) => {
        for (const k of Object.keys(o)) if (k !== 'tops') { // (`tops`, the heights of the buildings, came with #5494.)
            const v = o[k];
            if (ArrayBuffer.isView(v)) { buffers++; hash.update(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)); }
            else if (v && typeof v === 'object' && !Array.isArray(v)) walk(v as Record<string, unknown>);
        }
    };
    // (Twice: the second build reuses what the first one left in the pools of earcut.)
    toGL(ir());
    const {tile} = toGL(ir());
    walk({...tile, layers: withoutDistances(fourNumbersOf(tile.layers))} as never);
    assert.equal(buffers, 24);
    assert.equal(hash.digest('hex'), GOLDEN);
});

test('toGL: the triangulation of the polygons of a tile allocates little (the share of earcut is under 10%)', async () => {
    const irs = Array.from({length: 20}, ir);
    for (let i = 0; i < 4; i++) toGL(ir());
    const session = new Session();
    session.connect();
    await session.post('HeapProfiler.startSampling', {samplingInterval: 1024, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true});
    for (const x of irs) toGL(x);
    const {profile} = await session.post('HeapProfiler.stopSampling');
    session.disconnect();
    let total = 0, inEarcut = 0;
    const walk = (n: typeof profile.head, inside: boolean) => {
        inside ||= n.callFrame.functionName === 'toGL';
        if (inside) { total += n.selfSize; if (n.callFrame.url.includes('earcut')) inEarcut += n.selfSize; }
        for (const c of n.children) walk(c, inside);
    };
    walk(profile.head, false);
    // (The share of the bytes that earcut itself allocates does not depend on the machine: 0.5% with the patch and 42% without
    // it. A checkout whose `node_modules` was installed before the patch fails here and needs `pnpm install` (#3473).)
    const share = inEarcut / total;
    assert.ok(share < 0.1, `earcut allocates ${(share * 100).toFixed(1)}% of the ${(total / irs.length / 1e6).toFixed(2)} MB of toGL for the tile; is patches/earcut.patch applied? Run pnpm install.`);
});
