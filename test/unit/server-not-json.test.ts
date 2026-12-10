// A style, TileJSON or GeoJSON of the server render whose body is not JSON rejects with a `[map-jr-gl]` message that names
// the resource and the URL, and does not quote the body (#4073).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const html = (async () => new Response('<html>secret page</html>', {headers: {'content-type': 'text/html'}})) as unknown as typeof globalThis.fetch;
const render = (style: unknown) => renderToSVG({center: [0, 0], zoom: 1, width: 100, height: 100, fetch: html, style: style as never}).then(() => null, (e: Error) => e);

test('a body that is not JSON rejects with a [map-jr-gl] message for the style, a TileJSON and a GeoJSON', async () => {
    for (const [what, style] of [
        ['style', 'https://x.test/style.json'],
        ['source', {version: 8, sources: {a: {type: 'vector', url: 'https://x.test/tiles.json'}}, layers: [{id: 'l', type: 'line', source: 'a', 'source-layer': 'x'}]}],
        ['GeoJSON', {version: 8, sources: {a: {type: 'geojson', data: 'https://x.test/a.geojson'}}, layers: [{id: 'l', type: 'line', source: 'a'}]}],
    ] as const) {
        const e = await render(style);
        assert.match(String(e?.message), new RegExp(`^\\[map-jr-gl\\] E4073 the ${what} https://x\\.test/\\S+ is not JSON\\.`), `${what}: ${e?.message}`);
        assert.ok(!e!.message.includes('secret'), 'the body is not quoted');
    }
});
