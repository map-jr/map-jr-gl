// Runs the in-browser benchmark (/bench) in a browser that is driven through WebDriver, and writes the results.
//   WD_URL=http://localhost:4444 WD_NAME=darwin-safari node test/bench/webdriver.mjs out-dir
// This is for browsers that Playwright cannot drive: Safari itself (safaridriver, on macOS and in the iOS Simulator),
// and the browsers of real phones on a device farm. The script speaks the W3C WebDriver protocol with `fetch`, so it
// needs no package. The workflow "Browsers" runs it; test/bench/browsers.mjs is the same for Playwright's browsers.
//
// Variables:
//   WD_URL       the WebDriver server (the default is http://localhost:4444). A device farm takes the user name and the
//                access key in it (https://user:key@hub.example.com/wd/hub), or in the two variables below
//   WD_USER, WD_KEY   the user name and the access key of a device farm. They are sent as basic authentication, they win
//                over the user part of WD_URL, and they are not printed or written (they are cut from error messages,
//                from the capabilities in the result files and from `driver`)
//   WD_CAPS      the capabilities as JSON (the default is {"browserName":"safari"})
//   WD_NAME      the name of the result files (the default is the browser name that the server reports)
//   BENCH_BASE   where the demo server is (the default is http://localhost:8080). With BENCH_URL, the benchmark page
//                is opened there (for example https://map-jr.org/bench/), and the short checks are left out.
//   BENCH_SECONDS, BENCH_QUERY   the length of each animation, and more of the query of the benchmark page
//   BENCH_RUNS, BENCH_BUDGET_MIN   the page runs again, up to BENCH_RUNS times (3), while another run, as long as
//                the longest so far, still ends within BENCH_BUDGET_MIN minutes (12; the Safari job has a limit of 30 minutes)
//   WD_TIMEOUT_S the longest wait for the answer to one command (120; 180 for opening a page). A browser that does not
//                answer in that time has stopped: the result names the scenario that the page was running, and the run
//                ends with a failure (#3926). Safari on the macOS runner stopped answering for 16 minutes in some runs.
import {mkdirSync, writeFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const out = process.argv[2] ?? '.cache/bench';
const hub = new URL(process.env.WD_URL ?? 'http://localhost:4444');
// (`fetch` refuses an address with credentials, so they are taken out of it and sent as an Authorization header.)
const user = process.env.WD_USER ?? decodeURIComponent(hub.username), key = process.env.WD_KEY ?? decodeURIComponent(hub.password);
hub.username = hub.password = '';
const server = hub.href.replace(/\/$/, '');
const authorization = user || key ? 'Basic ' + Buffer.from(`${user}:${key}`).toString('base64') : null;
const caps = JSON.parse(process.env.WD_CAPS ?? '{"browserName":"safari"}');
// (The access key can also be a value of the capabilities, as `accessKey` in `bstack:options`: it is cut out there too.)
const inCaps = (v, k = '') => typeof v === 'string' ? (/key|pass|secret|token/i.test(k) ? [v] : []) : v && typeof v === 'object' ? Object.entries(v).flatMap(([n, x]) => inCaps(x, n)) : [];
const secrets = [...new Set([key, ...inCaps(caps)].flatMap(x => [x, encodeURIComponent(x)]).concat(authorization ? [authorization.slice(6)] : []).filter(x => x && x.length > 2))];
/** Cuts the access key out of a text (an error message, a URL) or out of every string of a value (the capabilities). */
const scrub = v => typeof v === 'string' ? secrets.reduce((t, x) => t.split(x).join('***'), v)
    : Array.isArray(v) ? v.map(scrub) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scrub(x)])) : v;
const base = process.env.BENCH_BASE ?? 'http://localhost:8080';
const seconds = process.env.BENCH_SECONDS ?? 4, more = process.env.BENCH_QUERY ? '&' + process.env.BENCH_QUERY : '';
const benchURL = (process.env.BENCH_URL ?? `${base}/bench`) + `?auto&seconds=${seconds}&runs=1${more}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const limit = +(process.env.WD_TIMEOUT_S ?? 120) * 1000;
mkdirSync(out, {recursive: true});

// A phone needs an https page: Safari on iOS 27 runs JavaScript without the JIT on an http page whose address is not
// localhost (WebKit bug 324968), and the numbers then are wrong by 15 fps (#3069).
const phone = /^(ios|android)$/i.test(String(caps.platformName ?? caps['appium:platformName'] ?? ''));
const target = new URL(benchURL);
if (phone && target.protocol === 'http:' && !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname)) {
    console.error(`[bench] ${target.origin} is an http page, and a phone does not measure well on it: Safari on iOS 27 runs JavaScript without the JIT there. Use https, for example BENCH_URL=https://map-jr.org/bench or the https server of the demo (BENCH_URL=https://<address of this machine>:8443/bench; see "Opening the demo on a phone over https" in docs/development.md).`);
    process.exit(1);
}

/**
 * One command of the protocol. A failure of the browser is an error with the message of the server. A command that has
 * no answer within `ms` fails with "no answer in N s" (without the limit, `fetch` waited 5 minutes for the headers, #3926).
 */
async function wd(method, url, body, ms = /\/url$/.test(url) ? limit * 1.5 : limit) {
    const res = await fetch(server + url, {method, headers: {'content-type': 'application/json', ...(authorization && {authorization})}, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(ms)})
        .catch(e => { throw new Error(scrub(`${method} ${url.replace(/\/session\/[^/]+/, '')}: ${e.name === 'TimeoutError' ? `no answer in ${Math.round(ms / 1000)} s` : e.message}${e.cause?.message ? ' (' + e.cause.message + ')' : ''}`)); });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.value?.error) throw new Error(scrub(`${method} ${url.replace(/\/session\/[^/]+/, '')}: ${json.value?.message || json.value?.error || 'HTTP ' + res.status}`.split('\n')[0]));
    return json.value;
}

const session = await wd('POST', '/session', {capabilities: {alwaysMatch: caps}}).catch(e => {
    // (The browser did not start: that is a result too, with the reason of the driver.)
    const n = process.env.WD_NAME ?? 'webdriver';
    writeFileSync(path.join(out, `${n}.md`), `### ${n}\n\nThe browser did not start: ${e.message}\n\nCapabilities: \`${JSON.stringify(scrub(caps))}\`\n`);
    console.error(e.message);
    process.exit(1);
});
const id = session.sessionId, got = session.capabilities ?? {};
const name = process.env.WD_NAME ?? `${os.platform()}-${got.browserName ?? caps.browserName}`.toLowerCase().replace(/\s+/g, '-');
// Every way out deletes the session, so that the next run does not find Safari "already paired" with this one (#2220):
// the end of the script, an error that nothing catches, and a signal (a step that times out sends SIGTERM).
let closed = false;
const close = async () => { if (!closed) { closed = true; await Promise.race([wd('DELETE', `/session/${id}`).catch(() => {}), sleep(10000)]); } };
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, async () => { console.error(`[bench] ${sig}: the session is deleted`); await close(); process.exit(1); });
for (const ev of ['uncaughtException', 'unhandledRejection']) process.on(ev, async e => { console.error(`[bench] ${ev}: ${e?.stack || e}`); await close(); process.exit(1); });
// (Set when the browser stopped answering or ended the session during the benchmark page: it names the scenario.)
let stopped = null;
const started = Date.now(), lists = []; // (the benchResults of each run of the page)
const run = (script, args = []) => wd('POST', `/session/${id}/execute/sync`, {script, args});
/** Waits until a script of the page gives a value that `ready` accepts (the default: a value that is not empty). */
async function until(script, ms, step = 1000, ready = v => v) {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(step)) { const v = await run(script); if (ready(v)) return v; }
    throw new Error(`no result after ${Math.round(ms / 1000)} s: ${script}`);
}

const result = {name, os: `${got.platformName ?? ''} ${got['safari:platformVersion'] ?? got.platformVersion ?? ''}`.trim() || `${os.platform()} ${os.release()}`, cpu: os.cpus()[0]?.model, browser: got.browserName ?? caps.browserName,
    version: got.browserVersion ?? '', device: got['safari:deviceName'] ?? got.deviceName ?? '', driver: scrub(caps), date: new Date().toISOString(), commit: process.env.GITHUB_SHA ?? '', checks: [], bench: [], errors: []};

// What the browser can do, asked on the page and in a worker. (Safari does not say which GPU it has, and some of its
// versions have no OffscreenCanvas, or only its 2D context, in a worker. The library chooses its renderer by this.)
const PROBE = `const done = arguments[arguments.length - 1], page = {
        offscreenCanvas: typeof OffscreenCanvas !== 'undefined', transfer: 'transferControlToOffscreen' in HTMLCanvasElement.prototype,
        webgl2: !!document.createElement('canvas').getContext('webgl2'), reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, pixelRatio: devicePixelRatio, screen: screen.width + 'x' + screen.height, userAgent: navigator.userAgent};
    // (Frames in one second, on the page and in a worker: an engine in a worker draws with requestAnimationFrame there.)
    let frames = 0; const tick = () => { frames++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    const code = 'const has = typeof OffscreenCanvas !== "undefined", get = kind => { try { const c = new OffscreenCanvas(1, 1).getContext(kind); c && c.getExtension && c.getExtension("WEBGL_lose_context") && c.getExtension("WEBGL_lose_context").loseContext(); return !!c; } catch (e) { return String(e.message); } };' +
        'let frames = 0, raf = typeof requestAnimationFrame !== "undefined"; if (raf) { const tick = () => { frames++; requestAnimationFrame(tick); }; requestAnimationFrame(tick); }' +
        'setTimeout(() => postMessage({offscreenCanvas: has, webgl2: has && get("webgl2"), context2d: has && get("2d"), createImageBitmap: typeof createImageBitmap !== "undefined", requestAnimationFrame: raf, frames}), 1000)';
    try {
        const w = new Worker(URL.createObjectURL(new Blob([code], {type: 'text/javascript'})));
        // (The worker is terminated at its answer, its error or the limit of 8 s, so that it keeps no WebGL context for the whole run; #4206.)
        const end = v => { clearTimeout(limit); w.terminate(); done(v); };
        w.onmessage = e => { page.frames = frames; end({page, worker: e.data}); };
        w.onerror = e => end({page, worker: {error: String(e.message)}});
        const limit = setTimeout(() => end({page, worker: {error: 'no answer from the worker'}}), 8000);
    } catch (e) { done({page, worker: {error: String(e.message)}}); }`;

try {
    await wd('POST', `/session/${id}/timeouts`, {script: 30000, pageLoad: 120000});
    // (Some drivers start with a small window. A phone ignores this.)
    await wd('POST', `/session/${id}/window/rect`, {width: 1100, height: 850}).catch(() => {});

    // 1. A short check in each renderer, on the demo server: the map loads, and with the renderer that was asked for or
    //    with the main thread where the browser cannot draw in a worker.
    if (!process.env.BENCH_URL) for (const mode of ['worker', 'main']) {
        const check = {mode, loaded: false, errors: []};
        try {
            await wd('POST', `/session/${id}/url`, {url: `${base}/?renderer=${mode}&nomarkers`});
            await until('return !!(window.map && window.map.loaded && window.map.loaded())', 60000);
            Object.assign(check, await run('const m = window.map, c = m.getCanvas(); return {loaded: true, renderer: m.renderer, zoom: +m.getZoom().toFixed(2), canvas: c.width + "x" + c.height}'));
        } catch (e) {
            check.error = e.message;
            // What the map says about itself, and a picture of the window, for a map that did not load.
            check.state = await run('const m = window.map; return m ? {renderer: m.renderer || null, styleLoaded: m.isStyleLoaded(), tilesLoaded: m.areTilesLoaded(), zoom: m.getZoom(), canvas: m.getCanvas().width + "x" + m.getCanvas().height, visibilityState: document.visibilityState} : {map: false, visibilityState: document.visibilityState}').catch(err => ({error: err.message}));
            const png = await wd('GET', `/session/${id}/screenshot`).catch(() => null);
            if (png) writeFileSync(path.join(out, `${name}-${mode}.png`), Buffer.from(png, 'base64'));
        }
        result.checks.push(check);
    }

    // 1b. For a renderer that did not load: a map of its own with listeners from the start, so that the result has the
    //     events and the errors, and whether the canvas shows a picture. This map comes from the development build, which
    //     writes into `__mapJrDebug` what it does about a lost WebGL context (see `note` in src/page/map.ts).
    for (const check of result.checks.filter(c => !c.loaded || process.env.WD_CLOSER)) {
        check.closer = await wd('POST', `/session/${id}/execute/async`, {args: [check.mode], script: `const mode = arguments[0], done = arguments[arguments.length - 1];
            const debug = window.__mapJrDebug = [], pageErrors = [];
            const onError = e => pageErrors.push(String(e.message || (e.reason && e.reason.message) || e.reason).slice(0, 200));
            addEventListener('error', onError); addEventListener('unhandledrejection', onError);
            import('/dist/map-jr-gl-maplibre-compat.dev.js').then(async mod => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:9999'}));
                const seen = [], warnings = [], warn = console.warn, error = console.error;
                console.warn = (...a) => { warnings.push(a.join(' ').slice(0, 200)); warn(...a); };
                console.error = (...a) => { warnings.push('error: ' + a.map(x => x && x.message || x).join(' ').slice(0, 200)); error(...a); };
                const m = new mod.Map({container: el, style: '/style.json', center: [-74.0065, 40.7085], zoom: 14, renderer: mode, attributionControl: false});
                for (const type of ['load', 'idle', 'error', 'styledata', 'sourcedata', 'webglcontextlost', 'webglcontextrestored']) m.on(type, e => seen.push(type === 'error' ? 'error: ' + String(e.error && e.error.message || e.error).slice(0, 200) : type));
                let frames = 0; m.on('stats', () => frames++);
                setTimeout(() => {
                    // (A copy of what the canvas shows: with the engine in a worker, the page can still draw the canvas as an image.)
                    const pad = Object.assign(document.createElement('canvas'), {width: 20, height: 15}).getContext('2d');
                    let drawn = 'unknown';
                    // (Only for the worker renderer: on the main thread the browser clears the drawing buffer after each frame.)
                    if (m.renderer !== 'worker') drawn = 'not checked for this renderer'; else try { pad.drawImage(m.getCanvas(), 0, 0, 20, 15); const d = pad.getImageData(0, 0, 20, 15).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; drawn = n + ' of 300 points have a picture'; } catch (e) { drawn = 'not readable: ' + e.message; }
                    const counts = {}; for (const s of seen) counts[s] = (counts[s] || 0) + 1;
                    const out = {renderer: m.renderer || null, events: counts, order: seen.filter(s => s !== 'styledata' && s !== 'sourcedata').slice(0, 20), warnings: warnings.slice(0, 12), pageErrors: pageErrors.slice(0, 12), statsReports: frames, drawn, styleLoaded: m.isStyleLoaded(), tilesLoaded: m.areTilesLoaded(),
                        build: 'development', visibilityState: document.visibilityState, hidden: document.hidden, now: Math.round(performance.now()),
                        debug: debug.map(r => r[0] + ' ms: ' + r[1] + (r[2] === undefined ? '' : ' ' + JSON.stringify(r[2])))};
                    m.remove(); el.remove(); console.warn = warn; console.error = error;
                    removeEventListener('error', onError); removeEventListener('unhandledrejection', onError); delete window.__mapJrDebug;
                    done(out);
                }, 15000);
            }).catch(e => done({error: String(e.message)}));`}).catch(e => ({error: e.message}));
    }

    // 2. The benchmark page, and what the browser can do.
    await wd('POST', `/session/${id}/url`, {url: benchURL});
    result.probe = await wd('POST', `/session/${id}/execute/async`, {script: PROBE, args: []}).catch(e => ({error: e.message}));
    // (The page sets `benchResults` when it has finished. Each question to the browser also keeps a device farm from
    // closing a session that looks idle.)
    // (When the page does not finish, the rows that it has and its status line are still read.)
    const budget = +(process.env.BENCH_BUDGET_MIN ?? 12) * 60000, most = +(process.env.BENCH_RUNS ?? 3), t0 = Date.now();
    // (Each question also reads the status line of the page, which names the scenario, the library and the run, so that a
    // browser that stops answering or ends the session can be named with the scenario that it was in, #3926.)
    const STATE = 'const s = document.getElementById("status"); return {error: window.benchError ? String(window.benchError) : null, done: !!window.benchResults, status: s ? s.textContent : ""}';
    let seen = {status: '', at: Date.now()};
    for (let longest = 0, start = Date.now(); ; start = Date.now()) {
        // (A page that has an error in benchError cannot finish: the wait ends at once, and the error is the result's error.)
        const ok = await until(STATE, Math.max(60000, Math.min(14 * 60000, t0 + budget - Date.now())), 2000, v => { if (v?.status) seen = {status: v.status, at: Date.now()}; return v?.error || v?.done; }).then(v => {
            if (v.error) { result.errors.push(`the page failed: ${v.error}`); return false; }
            return true;
        }, async e => {
            if (/no answer in|invalid session id|fetch failed/.test(e.message)) {
                stopped = `${result.browser} ${/invalid session id/.test(e.message) ? 'ended the session' : 'stopped answering'} during "${seen.status || 'the start of the page'}" (the last answer of the page came ${Math.round((Date.now() - seen.at) / 1000)} s before)`;
                result.errors.push(`${stopped}: ${e.message}`);
            } else result.errors.push(`${e.message}; the page says: ${await run('return document.getElementById("status").textContent').catch(() => '?')}`);
            return false;
        });
        // (A browser that stopped answers no more commands, and each one would wait for its limit.)
        if (stopped) break;
        lists.push(await run('return window.benchResults || []'));
        longest = Math.max(longest, Date.now() - start);
        if (!ok || lists.length >= most || Date.now() + longest - t0 >= budget) break;
        await wd('POST', `/session/${id}/url`, {url: benchURL});
    }
    if (stopped) throw new Error(stopped);
    result.env = await run('return document.getElementById("env").textContent');
    // (The last list is the page that is open; with a page that did not finish, its rows are read as they are.)
    const merged = lists.at(-1).length ? await run('return window.benchMerge(arguments[0])', [lists]).catch(() => null) : null;
    result.bench = merged?.bench ?? lists.flat();
    result.table = merged?.table ?? await run('return [...document.querySelectorAll("#results tr")].map(tr => [...tr.cells].map(c => c.textContent))');
    result.runs = lists.length; result.minutes = +((Date.now() - t0) / 60000).toFixed(1);
    console.log(`bench: ${lists.length} runs of the page in ${result.minutes} min`);
} catch (e) { if (e.message !== stopped) result.errors.push(e.message); }
// (The runs of the page that finished before the browser stopped go into the JSON file; the table needs the page.)
if (stopped) Object.assign(result, {stopped, bench: lists.flat(), runs: lists.length, minutes: +((Date.now() - started) / 60000).toFixed(1)});
await close();

writeFileSync(path.join(out, `${name}.json`), JSON.stringify(result, null, 1));
const table = result.table ?? [], rows = table.filter(r => r.length > 1), failedRows = table.filter(r => r.length === 1 && r[0]), p = result.probe ?? {}, yes = v => v === true ? 'yes' : v === false ? 'no' : String(v ?? 'unknown');
const md = [`### ${name} (${result.browser} ${result.version}${result.device ? ', ' + result.device : ''})`, '', `${result.os}, through WebDriver`, '',
    ...(stopped ? [`**The benchmark did not finish: ${stopped}.**`, ''] : []), result.env ?? '', '', ...(result.runs ? [`Runs of the page: ${result.runs} in ${result.minutes} min.`, ''] : []),
    ...(p.page ? [`- On the page: OffscreenCanvas ${yes(p.page.offscreenCanvas)}, transferControlToOffscreen ${yes(p.page.transfer)}, WebGL2 ${yes(p.page.webgl2)}, "reduce motion" ${yes(p.page.reducedMotion)}, pixel ratio ${p.page.pixelRatio}, screen ${p.page.screen}`,
        `- In a worker: ${p.worker?.error ? 'FAILED: ' + p.worker.error : `OffscreenCanvas ${yes(p.worker?.offscreenCanvas)}, WebGL2 context ${yes(p.worker?.webgl2)}, 2D context ${yes(p.worker?.context2d)}, requestAnimationFrame ${yes(p.worker?.requestAnimationFrame)}`}`,
        `- Frames in one second: ${p.page.frames ?? 'unknown'} on the page, ${p.worker?.frames ?? 'unknown'} in a worker`] : p.error ? [`- The check of what the browser can do failed: ${p.error}`] : []),
    ...result.checks.map(c => `- ${c.mode}: ${(c.error ? 'FAILED: ' + c.error + ' — the map says ' + JSON.stringify(c.state) : `loaded, renderer ${c.renderer}, canvas ${c.canvas}`) + (c.closer ? '; a second map with listeners, after 15 s: ' + JSON.stringify({...c.closer, debug: undefined}) : '')}`),
    // What the map of the development build wrote about its WebGL context, one line for each entry.
    ...result.checks.filter(c => c.closer?.debug).flatMap(c => ['', `The debug record of the second map (${c.mode}, ${c.closer.debug.length} entries):`, '', '```', ...c.closer.debug, '```']), '',
    // (rows[0] is the header: a page that measured nothing has only that row, and it is no result, #3926.)
    ...(rows.length > 1 ? [`| ${rows[0].join(' | ')} |`, `|${rows[0].map(() => '---').join('|')}|`, ...rows.slice(1).map(r => `| ${r.join(' | ')} |`)] : ['(no benchmark results)']),
    ...failedRows.map(r => `- ${r[0]}`),
    // (The page marks a run that it measured while the map was not in view, #973.)
    ...(() => { const n = (result.bench ?? []).reduce((k, r) => k + (r.runs ?? []).filter(x => x.outOfView).length, 0); return n ? ['', `Out of view: ${n} runs were measured while the map was less than 90 % in view or the tab was not in front; their numbers are not comparable.`] : []; })(),
    ...(result.errors.length ? ['', 'Errors: ' + result.errors.join(' | ')] : []), ''].join('\n');
writeFileSync(path.join(out, `${name}.md`), md);
console.log(md);
// (A run with no benchmark results, or in which the browser stopped, is a failure for the caller, which records it. The file
// `<name>-failed.txt` says why; the job "safari" of the workflow "Browsers" prints it.)
const failed = stopped ? `the benchmark did not finish: ${stopped}` : rows.length > 1 ? null : `the benchmark did not finish: no benchmark results${result.errors.length ? ' (' + result.errors.join(' | ') + ')' : ''}`;
if (failed) { writeFileSync(path.join(out, `${name}-failed.txt`), failed + '\n'); if (process.env.GITHUB_ACTIONS) console.log(`::error::${name}: ${failed}`); }
process.exit(failed ? 1 : 0);
