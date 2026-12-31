// The server build stops when the built server.js reads a method that `serverDrops` leaves out, in any form (#2041).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {privateNames, shortenPrivateNames} from '../../scripts/private-names.mjs';
import {removedReads} from '../../scripts/server-reads.mjs';

const methods = new Map([['unproject', {name: 'unproject', private: false}], ['project', {name: 'project', private: false}],
    ['_aB', {name: 'setLocationAt', private: false}], ['find', {name: 'find', private: true}]]);

test('a read of a removed method by a name, a string key or a destructuring key is found', () => {
    assert.deepEqual(removedReads('export const a = t => { const {unproject} = t; return unproject.call(t, 1, 1); };', methods), ['unproject']);
    assert.deepEqual(removedReads('export const b = t => t["project"](0, 0);', methods), ['project']);
    assert.deepEqual(removedReads('export const c = t => t[`project`](0, 0);', methods), ['project']);
    assert.deepEqual(removedReads('export const d = t => { const {"project": p} = t; return p; };', methods), ['project']);
    assert.deepEqual(removedReads('export const e = ([{x: {unproject: u}}]) => u;', methods), ['unproject']);
    assert.deepEqual(removedReads('export const f = t => t.unproject?.(1, 1);', methods), ['unproject']);
    assert.deepEqual(removedReads('export const g = t => t._aB(1, 2, 3, 4);', methods), ['setLocationAt']);
    assert.deepEqual(removedReads('export class C { h() { return this.find(1); } }', methods), ['find']);
    assert.deepEqual(removedReads('export class C { h(o) { return o["find"](1); } }', methods), ['find']);
});

test('other reads are not found', () => {
    assert.deepEqual(removedReads('export const a = l => l.find(x => x > 1);', methods), []);
    assert.deepEqual(removedReads('export const b = t => ({project: 1, unproject: t.lng});', methods), []);
    assert.deepEqual(removedReads('export const c = (t, k) => t[k] + "project";', methods), []);
});

// Two classes can give their private members one short name (#5967). server.js keeps the name of the method that it
// leaves out, so that the check does not take a read of the other member for a read of it.
test('a read of a private member that would share the short name of a removed method is not found (#5971)', () => {
    const code = {
        'transform.ts': 'export class Transform { private groundHeight() { return 1; } top() { return this.groundHeight(); } }',
        'builder.ts': 'export class Builder { private fetchTile() { return 2; } run() { return load.call(this); } }',
        // (A function of another file that runs with the object as `this`: no class is around the read.)
        'load.ts': 'export function load(this: any) { return this.fetchTile(); }',
    };
    const dir = mkdtempSync(path.join(tmpdir(), 'server-reads-'));
    try {
        for (const [f, text] of Object.entries(code)) writeFileSync(path.join(dir, f), text);
        const short: Map<string, string> = privateNames(dir, []), shared = short.get('groundHeight')!;
        assert.equal(short.get('fetchTile'), shared);
        const dropped = new Map([['groundHeight', {name: 'groundHeight', private: true}]]);
        const [plugin] = shortenPrivateNames(dir, [], ['groundHeight']);
        const built = (f: keyof typeof code) => plugin.transform(code[f], path.join(dir, f)).code as string;
        // The other member gets its short name, and the removed method keeps its name.
        assert.match(built('load.ts'), new RegExp(`this\\.${shared}\\(\\)`));
        assert.match(built('transform.ts'), /this\.groundHeight\(\)/);
        const js = (text: string) => text.replace('(this: any)', '()').replaceAll('private ', '');
        assert.deepEqual(removedReads(js(built('load.ts')), dropped), []);
        // A read that is left of the removed method is still found.
        assert.deepEqual(removedReads(js(built('transform.ts')), dropped), ['groundHeight']);
    } finally { rmSync(dir, {recursive: true}); }
});
