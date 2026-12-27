// The collection of the garbage of a tile worker (#5510): only Chromium is asked for the 16 GB that start it (#5593).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {collect} from '../../src/tiles/tiles.ts';

const AGENTS = {
    Chrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36',
    Safari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15',
    Firefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:159.0) Gecko/20100101 Firefox/159.0',
};

test('only Chromium gets the allocation that collects the garbage of a tile worker', async () => {
    const own = Object.getOwnPropertyDescriptor(globalThis, 'navigator'), Buffer16 = globalThis.ArrayBuffer;
    const asked: string[] = [];
    let agent = '';
    try {
        globalThis.ArrayBuffer = class extends Buffer16 { constructor(n: number) { if (n >= 2 ** 34) { asked.push(agent); throw new RangeError('refused'); } super(n); } } as typeof ArrayBuffer;
        for (const [name, userAgent] of Object.entries(AGENTS)) {
            agent = name;
            Object.defineProperty(globalThis, 'navigator', {value: {userAgent}, configurable: true});
            collect(0, 0);
            await new Promise(done => setTimeout(done, 20));
        }
    } finally {
        globalThis.ArrayBuffer = Buffer16;
        if (own) Object.defineProperty(globalThis, 'navigator', own);
    }
    assert.deepEqual(asked, ['Chrome']);
});
