// test/worker-moves.mjs: a check named [worker] during which the watch moved a map to the main thread fails and names the
// move, in test/host.mjs and test/interact.mjs (#4549). A fake browser stands for Playwright.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trackMoves} from '../worker-moves.mjs';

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
