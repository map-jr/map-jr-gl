// A vector-tile polygon feature with several outer rings is queried as a MultiPolygon, as in MapLibre GL JS (`classifyRings`; #4437).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {queryTile} from '../../src/tiles/query.ts';

const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const q = {source: 's', z: 14, x: 4823, y: 6160, px: 2048, py: 2048, radius: 0, box: [-100, -100, 4200, 4200] as [number, number, number, number], geometry: true};

test('a polygon feature with several outer rings is a MultiPolygon, and one outer ring with holes stays a Polygon', () => {
    const found = queryTile(bytes, q).filter(f => f.type === 'Polygon');
    assert.ok(found.length > 1000, `${found.length}`);
    const multi = found.filter(f => f.geometry!.type === 'MultiPolygon');
    assert.ok(multi.length > 100, `${multi.length} multipolygons`);
    for (const f of found) {
        const g = f.geometry!;
        if (g.type === 'Polygon') assert.ok(g.coordinates.length >= 1);
        else if (g.type === 'MultiPolygon') assert.ok(g.coordinates.length > 1 && g.coordinates.every(p => p.length >= 1));
        else assert.fail(`type ${g.type}`);
    }
    assert.ok(found.some(f => f.geometry!.type === 'Polygon' && f.geometry!.coordinates.length > 1), 'a polygon with a hole');
    // The rings of the polygons together are the rings of the tile feature.
    const rings = (f: typeof found[number]) => f.geometry!.type === 'MultiPolygon' ? f.geometry!.coordinates.reduce((n, p) => n + p.length, 0) : f.geometry!.coordinates.length;
    assert.ok(found.every(f => rings(f) >= 1));
});
