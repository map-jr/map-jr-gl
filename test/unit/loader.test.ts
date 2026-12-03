// The shared pool of tile workers (src/loader.ts). Run with: pnpm test:unit
import {mock, test} from 'node:test';
import assert from 'node:assert/strict';
(globalThis as any).__VERSION__ = 'test';
(globalThis as any).__WORKER_SRC__ = '';
const {acquireTileWorkers} = await import('../../src/loader.ts');
/** The tile workers of a map, once they are ready. */
const acquired = async (o: Parameters<typeof acquireTileWorkers>[0]) => { const p = acquireTileWorkers(o); await p.ready; return p; };

/** A worker that says hello at once and records whether it was terminated. */
function fakeWorker(all: {terminated: boolean}[]) {
    const t = new EventTarget() as any, rec = {terminated: false};
    all.push(rec);
    t.postMessage = () => {};
    t.terminate = () => { rec.terminated = true; };
    queueMicrotask(() => t.dispatchEvent(Object.assign(new Event('message'), {data: {type: 'hello', version: 'test'}})));
    return t as Worker;
}

test('the workers of a replaced pool end when its last map releases them', async () => {
    const a: {terminated: boolean}[] = [], b: {terminated: boolean}[] = [];
    const first = await acquired({createWorker: () => fakeWorker(a), tileWorkers: 2});
    const second = await acquired({createWorker: () => fakeWorker(b), tileWorkers: 2});
    first.release();
    assert.deepEqual(a.map(w => w.terminated), [true, true]);
    assert.deepEqual(b.map(w => w.terminated), [false, false]);
    // (The pool of the page lives 3 s after its last release, #2998: a test below checks that.)
    second.release();
    assert.deepEqual(b.map(w => w.terminated), [false, false]);
});

test('a map that connects again closes its old tile ports and leaves the other map\'s open (#838)', async () => {
    // The fake tile worker keeps its open ports by id, as src/worker.ts does.
    const open: Set<number>[] = [];
    const tileWorker = () => {
        const w = fakeWorker([]) as any, mine = new Set<number>();
        open.push(mine);
        w.postMessage = (m: any) => { if (m.role === 'tiles') { mine.add(m.id); m.port.close(); } else if (m.role === 'drop') mine.delete(m.id); };
        return w as Worker;
    };
    const o = {createWorker: tileWorker, tileWorkers: 2};
    const a = await acquired(o), b = await acquired(o);
    for (const p of [...a.connect(), ...b.connect()]) p.close();
    const sizes = () => open.map(s => s.size);
    assert.deepEqual(sizes(), [2, 2]);
    for (const p of a.connect()) p.close(); // a fallback to the main thread (#812)
    assert.deepEqual(sizes(), [2, 2]);
    a.release();
    assert.deepEqual(sizes(), [1, 1]);
    b.release();
    assert.deepEqual(sizes(), [0, 0]);
});

test('a map connects before its tile workers are ready, and its messages reach them in order; without workers, this thread builds its tiles (#1108)', async () => {
    // The fake tile worker records what reaches it: its messages, and those of each port.
    const got: string[] = [];
    let hello!: () => void;
    const late = new Promise<void>(r => hello = r);
    const tileWorker = () => {
        const t = new EventTarget() as any;
        t.postMessage = (m: any) => {
            got.push(m.role ?? m.type ?? 'other');
            if (m.role === 'tiles') m.port.onmessage = (e: MessageEvent) => { got.push(`port ${e.data.type}`); if (e.data.type === 'close') m.port.close(); };
        };
        t.terminate = () => {};
        late.then(() => t.dispatchEvent(Object.assign(new Event('message'), {data: {type: 'hello', version: 'test'}})));
        return t as Worker;
    };
    const p = acquireTileWorkers({createWorker: tileWorker, tileWorkers: 1});
    const [first] = p.connect();
    first.postMessage({type: 'style'});
    const [second] = p.connect(); // (a second engine before the workers are ready: the first channel is dropped after it was given)
    second.postMessage({type: 'requests'});
    await new Promise(r => setTimeout(r, 10));
    assert.deepEqual(got, [], 'nothing reaches a worker before it is ready');
    hello();
    await p.ready;
    await new Promise(r => setTimeout(r, 10));
    p.release();
    await new Promise(r => setTimeout(r, 10));
    assert.deepEqual(got, ['tiles', 'drop', 'tiles', 'port style', 'port requests', 'drop', 'port close']);
    first.close();

    // Workers that cannot start: the ports that the map has are served on this thread, as a worker serves them.
    const broken = acquireTileWorkers({createWorker: () => { const t = new EventTarget() as any; t.postMessage = () => {}; t.terminate = () => {}; queueMicrotask(() => t.dispatchEvent(Object.assign(new Event('error'), {message: 'no file'}))); return t as Worker; }, tileWorkers: 2});
    const ports = broken.connect();
    await assert.rejects(broken.ready as Promise<unknown>, /no file/);
    const answer = new Promise<any>(r => ports[1].onmessage = e => r(e.data));
    ports[1].postMessage({type: 'geojson', id: -1, source: 's', data: {type: 'FeatureCollection', features: []}});
    assert.deepEqual(await answer, {id: -1, result: null});
    broken.release();

    // A map that is removed before its workers are ready, and after the 3 s of the pool: the workers end when they are.
    const ended: boolean[] = [];
    let go!: () => void;
    const slow = new Promise<void>(r => go = r);
    const gone = acquireTileWorkers({tileWorkers: 2, createWorker: () => {
        const t = new EventTarget() as any, i = ended.push(false) - 1;
        t.postMessage = () => {}; t.terminate = () => { ended[i] = true; };
        slow.then(() => t.dispatchEvent(Object.assign(new Event('message'), {data: {type: 'hello', version: 'test'}})));
        return t as Worker;
    }});
    gone.connect();
    gone.release();
    await new Promise(r => setTimeout(r, 3100));
    assert.deepEqual(ended, [false, false]);
    go();
    await gone.ready;
    await new Promise(r => setTimeout(r, 0));
    assert.deepEqual(ended, [true, true]);
});

test('the workers live 3 s after the last release, a map in that time takes them, and another count ends them at once (#2998)', async () => {
    const a: {terminated: boolean}[] = [];
    const o = {createWorker: () => fakeWorker(a), tileWorkers: 2}, ended = () => a.map(w => w.terminated);
    // (The first map ends the pool that the test before left, with the real timers.)
    const first = await acquired(o);
    mock.timers.enable({apis: ['setTimeout']});
    try {
        first.release();
        mock.timers.tick(2000);
        // A map within the time takes the two workers, and the timer of the first release does not end them.
        const second = await acquired(o);
        assert.equal(a.length, 2);
        mock.timers.tick(2000);
        assert.deepEqual(ended(), [false, false]);
        // Its release starts a new period of 3 s.
        second.release();
        mock.timers.tick(2999);
        assert.deepEqual(ended(), [false, false]);
        mock.timers.tick(1);
        assert.deepEqual(ended(), [true, true]);
        // After the time, a map starts new workers.
        (await acquired(o)).release();
        assert.equal(a.length, 4);
        // A map with another count ends the pool that waits at once.
        const other = await acquired({createWorker: o.createWorker, tileWorkers: 1});
        assert.deepEqual(ended(), [true, true, true, true, false]);
        other.release();
        mock.timers.tick(3000);
        assert.deepEqual(ended(), [true, true, true, true, true]);
    } finally { mock.timers.reset(); }
});

test('a map that waits for the pool while the last other map is removed keeps the workers, and a pool that does not start keeps no count (#2998)', async () => {
    const a: {terminated: boolean}[] = [];
    const o = {createWorker: () => fakeWorker(a), tileWorkers: 2}, ended = () => a.map(w => w.terminated);
    const first = await acquired(o);
    mock.timers.enable({apis: ['setTimeout']});
    try {
        // A single-page app creates the next map and removes the old one in the same task.
        const next = acquired(o);
        first.release();
        const second = await next;
        mock.timers.tick(3000);
        assert.deepEqual(ended(), [false, false]);
        second.release();
        mock.timers.tick(3000);
        assert.deepEqual(ended(), [true, true]);
        // Workers that never say hello: the acquire rejects after the start time of a worker (8 s).
        const silent = {createWorker: () => { const t = new EventTarget() as any; t.postMessage = () => {}; t.terminate = () => {}; return t as Worker; }, tileWorkers: 1};
        const failing = acquireTileWorkers(silent);
        const waiting = acquireTileWorkers(silent);
        const failed = Promise.all([failing, waiting].map(p => p.ready.then(() => 'resolved', (e: Error) => e.message)));
        mock.timers.tick(8000);
        assert.deepEqual(await failed, ['the worker did not start', 'the worker did not start']);
        // The next map starts its own workers, and they end 3 s after its release.
        (await acquired(o)).release();
        assert.equal(a.length, 4);
        mock.timers.tick(3000);
        assert.deepEqual(ended(), [true, true, true, true]);
    } finally { mock.timers.reset(); }
});
