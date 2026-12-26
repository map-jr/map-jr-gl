// The page script names the files that the chunk of the engine for main-thread rendering imports, and loads them at the same
// time as that chunk: build.mjs puts the names into `engineFiles` of src/page/map.ts. It reads dist/, so it needs `pnpm build`.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';

const dist = new URL('../../dist/', import.meta.url), read = (f: string) => readFileSync(new URL(f, dist), 'utf8');
const imports = (f: string) => [...read(f).matchAll(/(?:from|import)\s*["'`]\.\/([^"'`]+)["'`]/g)].map(m => m[1]);

test('the page script loads each file that the engine for main-thread rendering imports, in both builds', () => {
    const maps = readdirSync(dist).filter(f => /^map-jr-gl-map-[\w-]{8}\.js$/.test(f));
    assert.equal(maps.length, 2, 'the map chunk of the production build and of the development build');
    for (const map of maps) {
        const code = read(map), engine = /import\(\s*["'`]\.\/(map-jr-gl-engine-entry-[\w-]{8}\.js)["'`]\s*\)/.exec(code)![1];
        const all = new Set<string>(), add = (f: string) => { for (const i of imports(f)) if (i !== map && !all.has(i)) { all.add(i); add(i); } };
        add(engine);
        const named = [.../\[([^\]]*map-jr-gl-[^\]]*)\]\.filter/.exec(code)![1].matchAll(/map-jr-gl-[\w-]+\.js/g)].map(m => m[0]);
        assert.ok(all.size > 1);
        // (The first name is that of the page script itself, by which it knows the published files.)
        assert.equal(named.shift(), map);
        assert.deepEqual(named.sort(), [...all].filter(f => !imports(map).includes(f)).sort());
    }
});
