// test/worker-moves.mjs: a check named [worker] during which the watch moved a map to the main thread fails and names the
// move, in test/host.mjs and test/interact.mjs (#4549). A fake browser stands for Playwright.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trackMoves, freshRuns} from '../worker-moves.mjs';

type Listener = (m: {text(): string}) => void;
const fakeBrowser = () => {
    const pages: {listeners: Listener[]; say(text: string): void}[] = [];
    const browser = {
        async newPage() {
            const page = {listeners: [] as Listener[], on(type: string, f: Listener) { if (type === 'console') page.listeners.push(f); }, say(text: string) { for (const f of page.listeners) f({text: () => text}); }};
            pages.push(page);
            return page;
        },
    };
    return {browser, pages};
};
const moved = '[map-jr-gl] E798 Worker rendering unavailable, using the main thread: the worker did not draw or answer within 5 seconds';
const later = '[map-jr-gl] E798 https://map-jr.org/e/798 why="an engine worker of this page did not draw or answer within 5 seconds before"';

test('a [worker] check during which the watch moved a map fails and names the move; the next check does not', async () => {
    const {browser} = fakeBrowser(), moves = trackMoves(browser), page = await browser.newPage();
    assert.deepEqual(moves.result('[worker] a', true, 'x'), [true, 'x']);
    page.say(moved);
    const [ok, detail] = moves.result('[worker] b', true, '{"renderer":"main"}');
    assert.equal(ok, false);
    assert.match(detail, /ran on the main thread, not in a worker.*#4549.*did not draw or answer within 5 seconds.*the check passed on the main thread\) \{"renderer":"main"\}$/);
    assert.deepEqual(moves.result('[worker] c', true, ''), [true, '']);
    assert.equal(moves.on(page), 1);
});

test('the warning of a later map of a stalled page counts too, in the production build form', async () => {
    const {browser} = fakeBrowser(), moves = trackMoves(browser), page = await browser.newPage();
    page.say(later);
    page.say(later);
    const [ok, detail] = moves.result('[worker] d', false, 'other');
    assert.equal(ok, false);
    assert.match(detail, /\(and 1 more\); the check failed on the main thread\) other$/);
});

test('a [main] check, a skip, a page that moves on purpose and other E798 reasons do not fail a later [worker] check', async () => {
    const {browser} = fakeBrowser(), moves = trackMoves(browser), page = await browser.newPage(), own = await browser.newPage();
    page.say(moved);
    assert.deepEqual(moves.result('[main] e', true, ''), [true, '']);
    page.say(moved);
    moves.skip();
    assert.deepEqual(moves.result('[worker] f', true, ''), [true, '']);
    moves.expect(own);
    own.say(moved);
    page.say('[map-jr-gl] E798 Worker rendering unavailable, using the main thread: the WebGL context was lost');
    assert.deepEqual(moves.result('[worker] g', true, ''), [true, '']);
    assert.equal(moves.on(own), 0);
});

// A page for freshRuns: it says `later` for each map that a block makes after a move on it, as a page of the demo does
// after the watch moved a map of it (#4196).
const freshPage = (name: string) => {
    const listeners: Listener[] = [], closers: (() => void)[] = [];
    const page = {name, stalled: false, closed: false,
        on(type: string, f: Listener) { if (type === 'console') listeners.push(f); },
        once(type: string, f: () => void) { if (type === 'close') closers.push(f); },
        async close() { page.closed = true; for (const f of closers) f(); },
        /** A map of a block: it moves when the page has stalled or when `move` is set, and the page then stays stalled. */
        map(move = false) {
            if (page.stalled || move) { page.stalled = true; for (const f of listeners) f({text: () => move ? moved : later}); return 'main'; }
            return 'worker';
        }};
    return page;
};
const freshSetup = (mode = 'worker') => {
    const pages = [freshPage('first')], reported: unknown[][] = [], skipped: string[] = [];
    const runs = freshRuns({page: pages[0], mode, open: async () => { const p = freshPage('page ' + pages.length); pages.push(p); return p; },
        report: (...r: unknown[]) => reported.push(r), skip: (name: string) => skipped.push(name), moves: {skip() {}}});
    return {pages, reported, skipped, ...runs};
};

test('fresh: the run after a move starts on a new page, where its maps run in a worker again, and later blocks keep that page (#4679)', async () => {
    const {pages, reported, skipped, check, fresh, close} = freshSetup();
    const log = console.log;
    console.log = () => {};
    let run = 0;
    try {
        await fresh(async page => { run++; const used = page.map(run === 1); check('[worker] a', used === 'worker', page.name); });
        await fresh(async page => { check('[worker] b', page.map() === 'worker', page.name); });
    } finally { console.log = log; }
    assert.equal(run, 2);
    assert.deepEqual(reported, [['[worker] a', true, 'page 1'], ['[worker] b', true, 'page 1']]);
    assert.deepEqual(skipped, []);
    assert.equal(pages.length, 2);
    assert.equal(pages[0].closed, false, 'the first page is left to the runner of the suite');
    await close();
    assert.equal(pages[1].closed, true);
});

test('fresh: a block without a move runs once on its page, and the close of the first page closes a page that fresh opened', async () => {
    const quiet = freshSetup();
    await quiet.fresh(async page => quiet.check('[worker] c', page.map() === 'worker', page.name));
    assert.deepEqual(quiet.reported, [['[worker] c', true, 'first']]);
    assert.equal(quiet.pages.length, 1);

    const moving = freshSetup(), log = console.log;
    console.log = () => {};
    try { await moving.fresh(async page => moving.check('[worker] d', page.map(page.name === 'first') === 'worker', page.name)); } finally { console.log = log; }
    assert.equal(moving.pages.length, 2);
    await moving.pages[0].close();
    assert.equal(moving.pages[1].closed, true);
});

test('fresh: the checks of a block whose maps moved in each of 3 runs are skipped; the main renderer runs a block once on its page', async () => {
    const {pages, reported, skipped, check, fresh} = freshSetup(), log = console.log;
    console.log = () => {};
    try { await fresh(async page => check('[worker] e', page.map(true) === 'worker')); } finally { console.log = log; }
    assert.deepEqual(reported, []);
    assert.deepEqual(skipped, ['[worker] e']);
    assert.equal(pages.length, 3);

    const main = freshSetup('main');
    await main.fresh(async page => main.check('[main] f', page.name === 'first'));
    assert.deepEqual(main.reported, [['[main] f', true]]);
});
