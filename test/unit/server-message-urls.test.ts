// Unit tests for the URLs in the messages of the limits of the server renderer (#3220).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderToSVG} from '../../src/server.ts';

const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const n = 2 ** 14, center: [number, number] = [(4823 + 0.5) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (6160 + 0.5) / n))) * 180 / Math.PI];
const style = (tiles: string) => ({
    version: 8,
    sources: {s: {type: 'vector', tiles: [tiles], maxzoom: 14}},
    layers: [{id: 'water', type: 'fill', source: 's', 'source-layer': 'water', paint: {'fill-color': '#0af'}}],
});
const hang = () => new Promise<Response>(() => {});

test('server messages: a long URL is cut and control characters are escaped', async () => {
    const big = 'data:text/plain,' + 'a'.repeat(50000) + '\n' + 'b'.repeat(50000);
    const long = 'https://evil.test/' + 'x'.repeat(5000) + '\nz/{z}/{x}/{y}.pbf';
    const messages: string[] = [];
    const run = async (more: object, tile: string, fetch: () => Promise<Response> = async () => new Response(bytes)) => {
        try { await renderToSVG({style: style(tile), center, zoom: 14, width: 200, height: 200, fetch: fetch as any, ...more}); } catch (e) { messages.push((e as Error).message); }
    };
    await run({allowHosts: ['tiles.test']}, 'file:///x\n' + 'y'.repeat(5000) + '/{z}/{x}/{y}.pbf');
    await run({allowHosts: ['tiles.test']}, long);
    await run({requestTimeout: 20}, long, hang);
    await run({timeout: 20}, long, hang);
    await run({maxBytes: 10}, long);
    await run({maxBytes: 10}, big);
    assert.ok(messages.length >= 5, messages.join('\n'));
    for (const m of messages) {
        assert.ok(m.length < 600, `${m.length}: ${m.slice(0, 100)}`);
        assert.doesNotMatch(m, /[\n\r]/);
    }
    const all = messages.join(' ');
    for (const code of ['E3204', 'E20025', 'E30025', 'E40025', 'E60025']) assert.match(all, new RegExp(code), code);
});
