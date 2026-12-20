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
            if (text.startsWith('[diag]')) console.log('PASS  diag ' + text.slice(0, 580)); // DIAG (#4931)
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

/**
 * The runs of the blocks of checks of an area in the worker renderer (test/interact/raster.mjs, #3612). `fresh(block)`
 * calls `block(page)`, and runs it again with new maps, up to three times, when a map moved to the main thread during
 * the run (E798). The results of `check` during a run are held and reported once the block has a run without a move;
 * after three runs with a move they are skipped with the reason. In the main renderer `fresh` calls the block once.
 *
 * A map that the watch moved marks its page: each later map of that page that makes its workers in the same way starts
 * on the main thread (#4196). So the run after a move gets a new page from `open()`, and later blocks use that page
 * (#4679). The first page stays open for the runner of the suite, which gives the next area a new page after a move.
 * `close()` closes the last page that `open` gave, and the close of the first page closes it too.
 */
export function freshRuns({page: first, mode, open, report, skip, moves}) {
    let page = first, moved = 0, stale = false, pending = null;
    const listen = p => p.on('console', m => { if (p === page && m.text().includes('] E798 ')) { moved++; stale = true; } });
    listen(first);
    const close = async () => { if (page !== first) await page.close().catch(() => {}); };
    first.once('close', close);
    const check = (...result) => pending ? pending.push(result) : report(...result);
    const fresh = async block => {
        if (mode !== 'worker') return block(page);
        for (let run = 1; ; run++) {
            if (stale) {
                await close();
                page = await open();
                listen(page);
                stale = false;
            }
            const before = moved;
            pending = [];
            moves.skip(); // (the moves of an earlier run of the block do not count against this run)
            let error;
            try { await block(page); } catch (e) { error = e; }
            const results = pending;
            pending = null;
            if (moved === before) { for (const result of results) report(...result); if (error) throw error; return; }
            console.log(`INFO  [worker] a map went to the main thread (E798) in run ${run} of 3 of the block of "${results[0]?.[0] ?? '(no result)'}"${error ? ', which threw: ' + error.message : ''}; the next block or run starts on a new page`);
            if (run < 3) continue;
            if (error && !results.length) throw error;
            for (const [name] of results) skip(name, 'in each of 3 runs a map went to the main thread under load, #3612');
            return;
        }
    };
    return {check, fresh, close};
}
