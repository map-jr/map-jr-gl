// The index of a sprite is bounded as a style is, and a sprite above the bound fails alone (#4085).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadSprite} from '../../src/style/style.ts';
import {MAX_JSON_BYTES} from '../../src/tiles/bounds.ts';

test('#4085: a sprite index above the bound rejects with a message that names it, and the next sprite loads', async () => {
    let read = 0;
    const part = new Uint8Array(1 << 20);
    const big = new ReadableStream<Uint8Array>({pull(c) { read++; c.enqueue(part); }, cancel() {}});
    const fetchFn = (async (url: string) => url.includes('big') ? new Response(big) : new Response('{"a":{"x":0,"y":0,"width":4,"height":4,"pixelRatio":1}}')) as typeof fetch;
    await assert.rejects(loadSprite('https://s.test/big', false, fetchFn), /\[map-jr-gl\].*sprite https:\/\/s\.test\/big\.json failed: the response has more than/);
    assert.ok(read <= (MAX_JSON_BYTES >> 20) + 2, `read ${read} MB`);
    assert.deepEqual(Object.keys((await loadSprite('https://s.test/ok', false, fetchFn)).icons), ['a']);
});
