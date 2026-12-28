// Maps with the same source object share its request, which ends with the last map that waits for it (#5742).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveStyle} from '../../src/style/resolve.ts';

const data = {type: 'FeatureCollection', features: []}, wait = () => new Promise(r => setTimeout(r, 5));
/** A style with a source of its own, and a `fetch` that answers when `answer` is called and rejects when its signal aborts. */
const setup = () => {
    const style = {version: 8, sources: {s: {type: 'geojson', data: 'https://example.com/d.json'}}, layers: []};
    const signals: AbortSignal[] = [], answers: (() => void)[] = [];
    const get = ((_: string, init: RequestInit) => new Promise((ok, fail) => {
        signals.push(init.signal!); answers.push(() => ok(new Response(JSON.stringify(data))));
        init.signal!.addEventListener('abort', () => fail(init.signal!.reason));
    })) as unknown as typeof fetch;
    const map = () => {
        const gone = new AbortController(), errors: unknown[] = [];
        const p = resolveStyle(style, get, undefined, undefined, e => errors.push(e), undefined, true, undefined, gone.signal);
        return {gone, errors, p};
    };
    return {signals, answers, map};
};

test('the request goes on while one of the maps waits for it, and that map gets the data (#5742)', async () => {
    const {signals, answers, map} = setup(), a = map(), b = map();
    await wait();
    assert.equal(signals.length, 1);
    a.gone.abort();
    assert.equal(signals[0].aborted, false);
    answers[0]();
    assert.deepEqual((await b.p).sources.s.data, data);
    assert.deepEqual(b.errors, []);
    b.gone.abort();
    assert.equal(signals[0].aborted, false); // (it has its answer)
});

test('the request ends with the last map that waits for it, and a later map asks again (#5742)', async () => {
    const {signals, answers, map} = setup(), a = map(), b = map();
    await wait();
    a.gone.abort(); b.gone.abort();
    assert.equal(signals[0].aborted, true);
    await Promise.all([a.p, b.p]);
    const c = map();
    await wait();
    assert.equal(signals.length, 2);
    answers[1]();
    assert.deepEqual((await c.p).sources.s.data, data);
    assert.deepEqual(c.errors, []);
});
