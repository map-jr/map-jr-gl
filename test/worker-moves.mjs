// The moves of a map from its engine worker to the main thread that the watch of the map makes, for the browser suites
// (test/host.mjs, test/interact.mjs). A map with the worker renderer moves to the main thread and warns with E798 when
// its engine does not draw and answer within 5 seconds of its start (`watch` in src/page/map.ts). On a loaded runner of
// CI, a slow but working worker can be moved in this way (#4549), and after that each later map of the page that makes
// its workers in the same way starts on the main thread and warns with E798 too (#4196). A check named [worker] then
// tests the main renderer: it passed without saying so, or it failed for a reason that did not name the move.
//
// `trackMoves(browser)` listens to the console of each page that `browser.newPage` makes from then on (a page of
// `browser.newContext` is not watched). Each result of a check goes through `result`: a check named [worker] during
// which such a warning came (since the result before it) fails, and its detail names the move.
export const moveWarning = /\bE798\b.*did not draw or answer within 5 seconds/;

export function trackMoves(browser) {
    const seen = [], perPage = new WeakMap(), expected = new WeakSet();
    const newPage = browser.newPage.bind(browser);
    browser.newPage = async (...args) => {
        const page = await newPage(...args);
        page.on('console', m => {
            const text = m.text();
            if (expected.has(page) || !moveWarning.test(text)) return;
            seen.push(text);
            perPage.set(page, (perPage.get(page) ?? 0) + 1);
        });
        return page;
    };
    let from = 0;
    return {
        /** The checks of `page` move a map to the main thread on purpose: the warnings of that page do not count. */
        expect(page) { expected.add(page); },
        /** The number of moves seen on `page`. */
        on(page) { return perPage.get(page) ?? 0; },
        /**
         * The result to print for a check, as `[ok, detail]`: a check named [worker] during which a map moved fails, and
         * its detail names the move before the detail of the check. Each call starts the span of the next check.
         */
        result(name, ok, detail = '') {
            const since = seen.slice(from);
            from = seen.length;
            if (!since.length || !name.startsWith('[worker]')) return [ok, detail];
            const more = since.length > 1 ? ` (and ${since.length - 1} more)` : '';
            return [false, `(a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "${since[0]}"${more}; the check ${ok ? 'passed' : 'failed'} on the main thread) ${detail}`];
        },
        /** A check that was skipped: the span of the next check starts now. */
        skip() { from = seen.length; },
    };
}
