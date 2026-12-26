// Checks the output of `pnpm generate` in Chromium, the table of contents on a phone also in WebKit, and the editor in
// the browsers of --browsers, behind the plain static server of scripts/serve.mjs.
//
// Usage: node scripts/check.mjs [--no-map] [--only=<paths>] [--screenshots=<path and start of the file names>] [--browsers=<list>]
//   --no-map       does not wait for the map of the home page. The map needs the style and the tiles of other hosts.
//   --only         runs only the groups of checks that open one of these pages, for example --only=/play,/ssr
//                  (paths separated by commas). A path that no group opens is an error that lists the paths there are.
//   --screenshots  also saves pictures of the home page and of one docs page (light and dark), of the install block
//                  and of the code of /reference/server, each 1440 and 390 wide.
//   --browsers     the browsers of Playwright for the checks of the editor and of /play, separated by commas
//                  (chromium, firefox, webkit). The default is chromium.
import {existsSync, readFileSync} from 'node:fs';
import * as playwright from 'playwright';
import {serve} from './serve.mjs';
import {chromiumOptions} from '../../test/launch.mjs';
import {urlAttribute} from '../build/format.mjs';

const {chromium, devices, webkit} = playwright;
const withMap = !process.argv.includes('--no-map');
const screenshots = process.argv.find(argument => argument.startsWith('--screenshots='))?.slice('--screenshots='.length);
const editorBrowsers = process.argv.find(argument => argument.startsWith('--browsers='))?.slice('--browsers='.length).split(',') ?? ['chromium'];
const only = process.argv.find(argument => argument.startsWith('--only='))?.slice('--only='.length).split(',').filter(Boolean);
const docsPage = '/reference/vue';
// A page with several groups of code variants and without Nuxt.
const variantsPage = '/guide/markers-and-popups';
// A page with a group of package managers first and then groups of code variants.
const installPage = '/guide/getting-started';

// The pages that each group of checks opens, by the number at the start of the name of the group (--only).
const groupPages = {
    1: [docsPage], 2: ['/guide/getting-started'], 3: ['/examples', '/reference', '/guide', '/migrate', '/styles', '/play'], 4: ['/no-such-page'],
    5: [docsPage, '/', '/guide/getting-started'], 6: [variantsPage], 7: [installPage], 8: ['/play'], 9: ['/reference/description'],
    10: ['/reference/map'], 11: ['/reference/server'], 12: [installPage, '/reference/server'], 13: ['/reference/map', '/reference/description'],
    14: ['/guide/view-and-camera'], 15: ['/guide/globe', '/guide/view-and-camera', '/play'], 16: ['/reference/map'], 17: ['/play'],
    18: ['/examples/query'], 19: ['/', '/llms.txt'], 20: ['/'], 21: ['/'], 22: ['/'], 23: ['/'], 24: ['/'], 25: ['/'], 26: ['/'],
    27: ['/styles'], 28: ['/ssr'], 29: [], 30: ['/'],
};
const knownPages = [...new Set(Object.values(groupPages).flat())].sort();
if (only) {
    const unknown = only.filter(path => !knownPages.includes(path));
    if (!only.length || unknown.length) {
        console.error(`[map-jr-gl] check.mjs: --only has ${unknown.length ? 'no group of checks for ' + unknown.join(', ') : 'no path'}. The paths with checks are: ${knownPages.join(' ')}.`);
        process.exit(2);
    }
}

const server = await serve(0);
const base = `http://localhost:${server.address().port}`;
const browser = await chromium.launch({...chromiumOptions(chromium), args: ['--enable-unsafe-swiftshader']});
let failures = 0;
let groupsRun = 0;
// Waits until a predicate of the page holds, or for at most `timeout` ms; the check after it reads the value again and
// reports what it finds. A reload waits for `load` and then for this, not for network idle (#1608).
async function until(predicate, timeout = 10000) {
    for (const end = Date.now() + timeout; Date.now() < end; await new Promise(done => setTimeout(done, 100))) {
        if (await predicate().catch(() => false)) return;
    }
}

// A check that this machine cannot decide: it prints `skip` and the reason, and it does not count as a failure.
function skip(name, reason) {
    console.log(`skip ${name}: ${reason}`);
}

function check(name, ok, detail = '') {
    if (!ok) failures++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ': ' + detail : ''}`);
}

// Runs one group of checks. An error that the group throws (a timeout, a failed navigation) prints one FAIL line with the
// name of the group and counts as a failure, and the groups after it still run (#1407). Each group opens its own pages.
async function runGroup(name, run) {
    if (only) {
        const pages = groupPages[parseInt(name, 10)];
        if (!pages) console.log(`note: the group "${name}" has no line in groupPages of check.mjs, so --only runs it. Add it to groupPages.`);
        else if (!pages.some(path => only.includes(path))) return;
    }
    groupsRun++;
    try {
        await run();
    } catch (error) {
        failures++;
        console.log(`FAIL ${name}: ${String(error?.message ?? error).split('\n')[0].slice(0, 300)}`);
    }
}

// Launches a browser other than Chromium. Where it is not installed, the checks that need it print one `skip` line each
// and the others run (#1389). In CI (the variable CI is set) a launch that fails is an error, so that a broken install
// of the browser is not hidden.
async function launchOther(type, what) {
    try {
        return await type.launch();
    } catch (error) {
        if (process.env.CI) throw error;
        console.log(`skip ${what}: ${type.name()} cannot be launched (${error.message.split('\n')[0].slice(0, 120)}). Run "pnpm exec playwright install ${type.name()}".`);
        return null;
    }
}

// The server of the styles answers 404 for a tile of the names of regions (Natural Earth) that has no region, over the sea,
// and the map draws nothing there. A flight over the sea loads such tiles, and the browser writes each 404 to the console.
const emptyTile = message => message.text().startsWith('Failed to load resource') && /^https:\/\/styles\.map-jr\.org\/data\/ne-regions-[\d.]+\/\d+\/\d+\/\d+\.pbf$/.test(message.location().url ?? '');
// Waits until the map of the home page has stopped and drawn (a flight between demos takes 4 seconds).
async function homeStopped(page) {
    await page.waitForTimeout(300);
    await page.waitForFunction(() => {
        const state = document.querySelector('[data-home-map]')?.__homeMap?.state.get();
        return !!state && !state.moving && state.idle;
    }, null, {timeout: 30000, polling: 200}).catch(() => {});
}
async function open(path, {width = 1440, height = 900, scheme = 'light', reducedMotion = 'no-preference', init = '', before} = {}) {
    const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion});
    const page = await context.newPage();
    if (init) await page.addInitScript(init);
    const problems = [];
    page.on('pageerror', error => problems.push('error: ' + error.message.slice(0, 200)));
    page.on('console', message => { if (message.type() === 'error' && !emptyTile(message)) problems.push('console: ' + message.text().slice(0, 200)); });
    page.on('response', response => { if (response.status() >= 400 && response.url().startsWith(base)) problems.push(response.status() + ' ' + response.url().slice(base.length)); });
    if (before) await before(page);
    // The map of the home page can load tiles for a long time, so that page does not wait for a quiet network.
    // A load that times out on a slow runner is tried once more (#4597); an error that is not a timeout is thrown at once.
    for (let attempt = 1; ; attempt++) {
        try {
            await page.goto(base + path, {waitUntil: path === '/' ? 'load' : 'networkidle'});
            break;
        } catch (error) {
            if (attempt === 2 || error?.name !== 'TimeoutError') throw error;
        }
    }
    return {page, problems, close: () => context.close()};
}
// The contrast ratio of WCAG 2 between two colors written as #RRGGBB.
function contrast(a, b) {
    const luminance = hex => {
        const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (high + 0.05) / (low + 0.05);
}
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

try {
    // A docs page: the title, the navigation at the left, the contents at the right, and the links to GitHub.
    await runGroup('1 A docs page', async () => {
        {
            const {page, problems, close} = await open(docsPage);
            check('docs page: the title is the first heading of the file', await page.locator('h1').first().textContent() === 'Vue', await page.locator('h1').first().textContent());
            check('docs page: one h1', await page.locator('h1').count() === 1);
            check('docs page: the navigation has the section "Reference"', await page.locator('aside').getByText('Reference').count() > 0);
            // Each title of the navigation fits at 1440 px without a cut (#1530).
            const cutLinks = await page.locator('aside a').evaluateAll(links => links
                .filter(link => [link, ...link.querySelectorAll('*')].some(element => element.scrollWidth > element.clientWidth + 1))
                .map(link => link.textContent.trim()));
            const linkCount = await page.locator('aside a[href^="/examples/"]').count();
            check('docs page: the navigation shows each title without a cut', linkCount > 0 && cutLinks.length === 0, cutLinks.join(', ') || `${await page.locator('aside a').count()} links`);
            check('docs page: the contents list names a heading', await page.getByRole('link', {name: 'MapJr', exact: true}).count() > 0);
            const edit = await page.getByRole('link', {name: 'Edit this page'}).first().getAttribute('href');
            check('docs page: "Edit this page" names the file', edit === 'https://github.com/map-jr/map-jr-gl/edit/main/docs/reference/vue.md', edit);
            const report = await page.getByRole('link', {name: 'Report a problem with this page'}).first().getAttribute('href');
            check('docs page: "Report a problem with this page" opens a new issue', !!report?.startsWith('https://github.com/map-jr/map-jr-gl/issues/new?title=Docs'), report);
            const hrefs = await page.locator('main a').evaluateAll(links => links.map(link => link.getAttribute('href')));
            check('docs page: a link to description.md is the route /reference/description', hrefs.some(href => href?.startsWith('/reference/description#')));
            check('docs page: no link names a .md file of the site', !hrefs.some(href => href && !href.startsWith('http') && /\.md(#|$)/.test(href)), hrefs.filter(href => href && !href.startsWith('http') && /\.md(#|$)/.test(href)).join(' '));
            check('docs page: no horizontal scroll at 1440', await overflow(page) <= 0);

            // Navigation: a click changes the page with no load of a document, and previous and next follow the manifest.
            await page.evaluate(() => { window.__sameDocument = true; });
            await page.locator('aside a[href="/reference/react"]').click();
            await page.waitForURL('**/reference/react');
            await page.locator('h1', {hasText: 'React'}).waitFor();
            check('navigation: a click leads to /reference/react in the same document', await page.evaluate(() => window.__sameDocument === true));
            const surround = await page.locator('main a[href="/reference/server"], main a[href="/reference/svelte"]').evaluateAll(links => links.map(link => link.getAttribute('href')));
            check('navigation: previous is /reference/server and next is /reference/svelte', surround.includes('/reference/server') && surround.includes('/reference/svelte'), surround.join(' '));

            // Search.
            await page.keyboard.press('ControlOrMeta+k');
            await page.getByPlaceholder(/search/i).fill('cooperative gestures');
            await page.getByRole('option').first().waitFor({timeout: 15000}).catch(() => {});
            const options = await page.getByRole('option').count();
            check('search: "cooperative gestures" has results', options > 0, options + ' results');
            if (options) {
                await page.getByRole('option').first().click();
                await page.waitForTimeout(800);
                check('search: a result leads to a page', new URL(page.url()).pathname !== '/reference/react' || !!new URL(page.url()).hash, page.url().slice(base.length));
            }

            // Color mode.
            await page.goto(base + docsPage, {waitUntil: 'networkidle'});
            const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
            const light = await background();
            await page.getByRole('button', {name: /switch to dark mode/i}).first().click();
            await page.waitForFunction(() => document.documentElement.classList.contains('dark'));
            const dark = await background();
            check('color mode: the light page is #ffffff and the night is #17181a', light === 'rgb(255, 255, 255)' && dark === 'rgb(23, 24, 26)', `${light} / ${dark}`);
            await page.reload({waitUntil: 'load'});
            await until(() => page.evaluate(() => document.documentElement.classList.contains('dark')));
            check('color mode: the choice stays after a load', await page.evaluate(() => document.documentElement.classList.contains('dark')));
            check('docs page: no failed request and no error', problems.length === 0, problems.join(' | '));
            await close();
        }
    });

    // The colors of the code (#1209): the tokens have the colors of the theme of the scheme, the block has the
    // sheet of the code, and each token has 4.5:1 or more against it. The lists are the foreground colors of the
    // themes github-light-default and github-dark-default of Shiki 4.6.0. The block has its own background (#1331), and
    // the light tokens are darkened by 15% (color-mix in main.css), so that the comment color keeps 4.5:1 on it.
    await runGroup('2 The colors of the code', async () => {
        {
            const darken = colour => '#' + [1, 3, 5].map(i => Math.round(parseInt(colour.slice(i, i + 2), 16) * 0.85).toString(16).padStart(2, '0')).join('').toUpperCase();
            const themes = {
                light: {sheet: '#FCFCFA', colours: ['#1F2328', '#6E7781', '#CF222E', '#0550AE', '#953800', '#8250DF', '#116329', '#0A3069', '#82071E', '#57606A'].map(darken)},
                dark: {sheet: '#1B1C1E', colours: ['#E6EDF3', '#8B949E', '#FF7B72', '#79C0FF', '#FFA657', '#D2A8FF', '#7EE787', '#A5D6FF', '#FFA198', '#F0F6FC']},
            };
            for (const scheme of ['light', 'dark']) {
                const {page, problems, close} = await open('/guide/getting-started', {scheme});
                await page.waitForFunction(scheme => document.documentElement.classList.contains(scheme), scheme);
                const blocks = await page.locator('main pre.shiki').evaluateAll(blocks => {
                    // The computed color is rgb(r, g, b), or color(srgb r g b) with fractions from color-mix.
                    const hex = colour => '#' + (colour.startsWith('color(') ? colour.match(/[\d.]+/g).slice(-3).map(n => Math.round(Number(n) * 255)) : colour.match(/\d+/g).slice(0, 3).map(Number)).map(n => n.toString(16).padStart(2, '0')).join('').toUpperCase();
                    return blocks.map(block => ({
                        sheet: hex(getComputedStyle(block).backgroundColor),
                        // A block in a language that Shiki did not load has no token colors and takes the text color.
                        highlighted: !!block.querySelector('code span[style*="--shiki"], code span[class^="s"]'),
                        colours: [...block.querySelectorAll('code span')].filter(span => !span.children.length && span.textContent.trim()).map(span => hex(getComputedStyle(span).color)),
                    }));
                });
                const {sheet, colours} = themes[scheme];
                const used = [...new Set(blocks.flatMap(block => block.colours))];
                check(`code in ${scheme}: every code block is highlighted`, blocks.length > 0 && blocks.every(block => block.highlighted), `${blocks.filter(block => block.highlighted).length} of ${blocks.length} blocks`);
                check(`code in ${scheme}: each block has the sheet ${sheet}`, blocks.every(block => block.sheet === sheet), [...new Set(blocks.map(block => block.sheet))].join(' '));
                // The browser and darken() can round a half differently, so a channel may differ by 1.
                const near = (a, b) => [1, 3, 5].every(i => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) <= 1);
                const foreign = used.filter(colour => !colours.some(expected => near(colour, expected)));
                check(`code in ${scheme}: the tokens have the colors of the theme`, foreign.length === 0, foreign.join(' '));
                const low = used.map(colour => [colour, contrast(colour, sheet)]).filter(([, ratio]) => ratio < 4.5);
                check(`code in ${scheme}: every token has 4.5:1 or more on the sheet`, low.length === 0, low.map(([colour, ratio]) => `${colour} ${ratio.toFixed(2)}`).join(' ') || 'lowest ' + Math.min(...used.map(colour => contrast(colour, sheet))).toFixed(2));
                check(`code in ${scheme}: no failed request and no error`, problems.length === 0, problems.join(' | '));
                await close();
            }
        }
    });

    // The pages of the header, and an address with no page.
    await runGroup('3 The pages of the header', async () => {
        for (const path of ['/examples', '/reference', '/guide', '/migrate', '/styles', '/play']) {
            const {page, problems, close} = await open(path);
            check(`${path}: the page has a heading and no error`, await page.locator('h1').count() === 1 && problems.length === 0, problems.join(' | '));
            await close();
        }
        {
            // The first item of the header leads to the guide and is named for it (#3865), in the bar and in the menu for phones.
            const wide = await open('/examples', {width: 1280, height: 800});
            const bar = wide.page.getByRole('navigation', {name: 'Site'});
            check('header: the first item is "Guide", and no item is "Docs"', await bar.getByRole('link', {name: 'Guide', exact: true}).count() === 1 && await bar.getByRole('link', {name: 'Docs', exact: true}).count() === 0);
            await wide.close();
            const phone = await open('/examples', {width: 390, height: 844});
            await phone.page.getByRole('button', {name: 'Open the menu'}).click();
            const menu = phone.page.getByRole('dialog');
            await menu.getByRole('link', {name: 'Guide', exact: true}).first().waitFor();
            check('header: the menu for phones has "Guide" and no "Docs"', await menu.getByRole('link', {name: 'Docs', exact: true}).count() === 0);
            await phone.close();
        }
    });
    await runGroup('4 /no-such-page', async () => {
        {
            const response = await fetch(base + '/no-such-page');
            check('/no-such-page: the status is 404', response.status === 404, String(response.status));
            const internal = await Promise.all(['/development', '/style-guide', '/ecosystem', '/agents/worker-brief', '/development/error-codes', '/development/similarity-scan'].map(path => fetch(base + path).then(response => response.status)));
            check('the files for people who work on the library are not on the site', internal.every(status => status === 404), internal.join(' '));
        }
    });

    // A phone.
    await runGroup('5 A phone', async () => {
        {
            const {page, problems, close} = await open(docsPage, {width: 390, height: 844});
            check('phone: no horizontal scroll on a docs page', await overflow(page) <= 0, (await overflow(page)) + ' px');
            await page.getByRole('button', {name: 'Open the menu'}).click();
            const link = page.getByRole('dialog').locator('a[href="/reference/svelte"]');
            await link.waitFor();
            await link.click();
            await page.waitForURL('**/reference/svelte');
            check('phone: the menu leads to /reference/svelte', true);
            check('phone: no failed request and no error', problems.length === 0, problems.join(' | '));
            await close();
            const home = await open('/', {width: 390, height: 844});
            check('phone: no horizontal scroll on the home page', await overflow(home.page) <= 0, (await overflow(home.page)) + ' px');
            await home.close();
        }
    });

    // The web fonts move nothing in the first view when they arrive (#3864). The body text uses the fonts of the system,
    // and the text in Besley and IBM Plex Mono is laid out in the fallback faces of app/assets/css/main.css, which have
    // the widths of the web fonts, until the file arrives. The font files are held back until the page has hydrated and
    // kept its height for 1 s, and 1 s or 3.5 s have passed since the first of them was requested: after 3.5 s the block
    // period of `font-display: block` (3 s) is over and the fallback faces show. The check compares the boxes of the text of the
    // first view and the height of the document before and after; Chromium also reports the layout shift (CLS).
    await runGroup('5 The web fonts', async () => {
        for (const type of [chromium, webkit]) {
            const engine = type === chromium ? browser : await launchOther(type, 'the web fonts in webkit');
            if (!engine) continue;
            for (const delay of [1000, 3500]) for (const [path, width, height] of [['/guide/getting-started', 1440, 900], ['/guide/getting-started', 390, 844], ['/', 1440, 900], ['/', 390, 844]]) {
                const name = `the web fonts after ${delay / 1000} s on ${path} at ${width} px in ${type.name()}`;
                const context = await engine.newContext({viewport: {width, height}});
                const page = await context.newPage();
                let release, requested = 0;
                const held = new Promise(done => { release = done; });
                await page.route(/\.woff2(\?|$)/, async route => { requested ||= Date.now(); await held; await route.continue(); });
                await page.addInitScript(() => {
                    window.__shift = 0;
                    if (PerformanceObserver.supportedEntryTypes?.includes('layout-shift')) {
                        new PerformanceObserver(list => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__shift += entry.value; }).observe({type: 'layout-shift', buffered: true});
                    }
                });
                await page.goto(base + path, {waitUntil: 'domcontentloaded'});
                await page.waitForFunction(() => !!document.querySelector('#__nuxt')?.__vue_app__ && document.querySelector('h1'), null, {timeout: 30000});
                // The frame of a live example takes the height that its code reports, after hydration and apart from the
                // fonts (520 px, then 508 px on /guide/getting-started). The page has to be still before the first
                // measure: each frame that has started and reaches into the view has its height (`data-frame-sized` of
                // MapFrame.vue), and the height of the document stays the same for 1 s. A frame below the view can stay
                // without its height: Chromium need not render a cross-origin frame out of the view, so its document may
                // not report a size until it is scrolled to (seen on Linux in the check of CI).
                await page.waitForFunction(() => {
                    if ([...document.querySelectorAll('.map-frame')].some(frame => frame.querySelector('iframe') && frame.getBoundingClientRect().top < innerHeight && !frame.hasAttribute('data-frame-sized'))) return false;
                    const height = document.documentElement.scrollHeight - [...document.querySelectorAll('.map-frame > iframe, .map-frame > div:first-child')].reduce((sum, box) => sum + box.offsetHeight, 0);
                    if (window.__still?.height !== height) window.__still = {height, since: performance.now()};
                    return performance.now() - window.__still.since >= 1000;
                }, null, {timeout: 30000, polling: 100}).catch(async error => {
                    const state = await page.evaluate(() => JSON.stringify({still: window.__still, now: performance.now(), frames: [...document.querySelectorAll('.map-frame')].map(frame => ({iframe: !!frame.querySelector('iframe'), sized: frame.hasAttribute('data-frame-sized'), state: frame.dataset.mapState}))}));
                    throw new Error(`${path} at ${width} px in ${type.name()}, the page was not still: ${state}. ${error.message}`);
                });
                await page.waitForTimeout(Math.max(300, requested + delay - Date.now()));
                // The boxes of the text of the first view, and the height of the document.
                // The text inside the map of the home page (`[data-home-map]`: the loading text, the first paint) is left out: the
                // demo replaces it when the map is ready, at any time, and the fonts do not decide when (#4135). The check
                // counts the text of the page around the map.
                const layout = () => ({
                    boxes: [...document.querySelectorAll('h1, h2, h3, p, li, pre, td')].filter(element => !element.closest('[data-home-map]')).map(element => element.getBoundingClientRect())
                        .filter(box => box.height && box.top < innerHeight && box.bottom > 0).map(box => [Math.round(box.top), Math.round(box.height)]),
                    // The height of the document without the live-example frames. A frame outside the first view reports
                    // its height when its code has run, at any time (#3923), and the fonts do not change that height: the
                    // frame has a height in pixels. The text around the frames is in this number, so a font that moves
                    // the page still changes it.
                    height: document.documentElement.scrollHeight - [...document.querySelectorAll('.map-frame > iframe, .map-frame > div:first-child')].reduce((sum, box) => sum + box.offsetHeight, 0),
                    // The height of each block of text on the page and its start, to name the block that changes.
                    blocks: [...document.querySelectorAll('h1, h2, h3, p, li, pre, td')].filter(element => !element.closest('[data-home-map]')).map(element => `${element.tagName} ${Math.round(element.getBoundingClientRect().height)} px "${element.textContent.trim().slice(0, 50)}"`),
                    // The status of the faces, not `document.fonts.check()`: WebKit answers true for a face whose block
                    // period is over, before its file has arrived.
                    loaded: [...document.fonts].some(face => /^"?(Besley|IBM Plex Mono)"?$/.test(face.family) && face.status === 'loaded'),
                });
                const before = await page.evaluate(layout);
                const shiftBefore = await page.evaluate(() => window.__shift);
                release();
                await page.waitForFunction(() => ['Besley', 'IBM Plex Mono'].every(name => [...document.fonts].some(face => face.family.replace(/"/g, '') === name && face.status === 'loaded')), null, {timeout: 30000});
                await page.evaluate(() => document.fonts.ready.then(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))));
                const after = await page.evaluate(layout);
                const moved = before.boxes.filter((box, i) => !after.boxes[i] || Math.abs(box[0] - after.boxes[i][0]) > 1 || Math.abs(box[1] - after.boxes[i][1]) > 1).length;
                check(`${name}: the page was drawn before the fonts arrived`, requested > 0 && !before.loaded && before.boxes.length > 0, `requested: ${requested > 0}, loaded: ${before.loaded}, boxes: ${before.boxes.length}`);
                // The face of main.css that Chromium finds by the PostScript name "LiberationMono" is 98.4% wide, for a Chromium
                // that draws at whole pixels (full hinting, as on the runner of CI). Where Chromium draws Liberation Mono at
                // fractions of a pixel, as in the cloud VM of the agents (no hinting in its fontconfig), that face is 1.6%
                // narrower than IBM Plex Mono and a narrow card on / wraps its text again (#4126). No width fits both ways of
                // drawing, so the two checks of the layout report `skip` there when they fail.
                const unhinted = type === chromium && await page.evaluate(() => {
                    const width = family => { const span = Object.assign(document.createElement('span'), {textContent: 'x'.repeat(100)}); span.style.cssText = `position:absolute;white-space:pre;font:15.75px '${family}'`; document.body.append(span); const w = span.getBoundingClientRect().width; span.remove(); return w; };
                    return width('Liberation Mono') < 960 && width('IBM Plex Mono Fallback LiberationMono') < width('Liberation Mono') - 1;
                });
                const layoutCheck = (label, ok, detail) => unhinted && !ok ? skip(label, `Chromium draws Liberation Mono at fractions of a pixel here, so the 98.4% fallback face is narrower than IBM Plex Mono (#4126); ${detail}`) : check(label, ok, detail);
                layoutCheck(`${name}: no box of the text of the first view moves`, moved === 0, `${moved} of ${before.boxes.length}`);
                layoutCheck(`${name}: the height of the document stays`, Math.abs(before.height - after.height) <= 1, `${before.height} px, then ${after.height} px${before.blocks.flatMap((block, i) => block === after.blocks[i] ? [] : [`; ${block} became ${after.blocks[i]}`]).slice(0, 2).join('')}`);
                // The body text uses the fonts of the system (#3875).
                const webFamilies = await page.evaluate(() => [...new Set([...document.fonts].map(face => face.family.replace(/"/g, '')))].join(', '));
                check(`${name}: the page has no face of IBM Plex Sans`, !webFamilies.includes('IBM Plex Sans'), webFamilies);
                if (type === chromium) {
                    const shift = await page.evaluate(() => window.__shift) - shiftBefore;
                    check(`${name}: the layout shift is below 0.01`, shift < 0.01, shift.toFixed(4));
                }
                await context.close();
            }
            if (engine !== browser) await engine.close();
        }
    });

    // The code variants (build/variants.ts): one choice for every group of the site and for the menu in the header.
    await runGroup('6 The code variants', async () => {
        {
            const {page, problems, close} = await open(variantsPage);
            const shownPanels = () => page.locator('.code-variant:visible').evaluateAll(panels => panels.map(panel => panel.id.split('-').pop()));
            // Each group that has the variant shows it, and a group without it shows its first variant.
            const showsEverywhere = slug => page.locator('.code-variants').evaluateAll((groups, slug) => groups.every(group => {
                const available = [...group.querySelectorAll('.code-variant')].map(panel => panel.dataset.variant);
                const visible = [...group.querySelectorAll('.code-variant')].filter(panel => panel.checkVisibility()).map(panel => panel.dataset.variant);
                return visible.length === 1 && visible[0] === (available.includes(slug) ? slug : available[0]);
            }), slug);
            const headerLabel = () => page.locator('.variant-menu .variant-label:visible').textContent();
            const groups = await page.locator('.code-variants').count();
            check('variants: the page has groups, each with one visible panel', groups > 1 && (await shownPanels()).length === groups, `${groups} groups`);
            check('variants: with no choice, the groups show the main API', await showsEverywhere('main') && await headerLabel() === 'Map Jr', (await shownPanels()).join(' '));
            await page.locator('.code-variants').first().getByRole('tab', {name: 'Vue', exact: true}).click();
            check('variants: a tab of one group switches every group and the header', await showsEverywhere('vue') && await headerLabel() === 'Vue', (await shownPanels()).join(' '));
            check('variants: the chosen tab is selected', await page.locator('.code-variants').last().getByRole('tab', {name: 'Vue', exact: true}).getAttribute('aria-selected') === 'true');
            await page.locator('.variant-menu').click();
            await page.getByRole('menuitemcheckbox', {name: 'React'}).click();
            check('variants: the menu in the header switches every group', await showsEverywhere('react') && await headerLabel() === 'React', (await shownPanels()).join(' '));
            await page.locator('aside').getByRole('link', {name: 'The description', exact: true}).click();
            await page.waitForURL('**/reference/description');
            await page.locator('aside').getByRole('link', {name: 'Markers and popups', exact: true}).click();
            await page.waitForURL('**' + variantsPage);
            await page.locator('.code-variants').first().waitFor();
            check('variants: the choice stays after a navigation', await showsEverywhere('react'), (await shownPanels()).join(' '));
            await page.reload({waitUntil: 'load'});
            await until(async () => await showsEverywhere('react') && await headerLabel() === 'React');
            check('variants: the choice stays after a reload', await showsEverywhere('react') && await headerLabel() === 'React', (await shownPanels()).join(' '));
            const shift = await page.evaluate(() => new Promise(done => {
                new PerformanceObserver(list => done(list.getEntries().reduce((sum, entry) => sum + entry.value, 0))).observe({type: 'layout-shift', buffered: true});
                setTimeout(() => done(0), 500);
            }));
            check('variants: a reload with a stored choice has no layout shift', shift < 0.01, `CLS ${shift}`);
            await page.evaluate(key => localStorage.setItem(key, 'nuxt'), 'map-jr-docs-variant');
            await page.reload({waitUntil: 'load'});
            await until(async () => await showsEverywhere('vue') && await headerLabel() === 'Vue');
            check('variants: a choice of Nuxt shows Vue where a group has no Nuxt', await showsEverywhere('vue') && await headerLabel() === 'Vue', (await shownPanels()).join(' '));
            const hrefs = await page.locator('main a').evaluateAll(links => links.map(link => link.getAttribute('href')));
            check('variants page: no link names a .md file of the site', !hrefs.some(href => href && !href.startsWith('http') && /\.md(#|$)/.test(href)), hrefs.filter(href => href && /\.md(#|$)/.test(href)).join(' '));
            check('variants page: no failed request and no error', problems.length === 0, problems.join(' | '));
            await close();
        }
    });

    // The package managers (build/variants.ts): a second set with its own choice, not in the header.
    await runGroup('7 The package managers', async () => {
        {
            const {page, problems, close} = await open(installPage);
            const group = page.locator('.code-variants').first();
            const shownPm = () => group.locator('.code-variant:visible').evaluateAll(panels => panels.map(panel => panel.dataset.variant).join(' '));
            const tabNames = await group.getByRole('tab').allTextContents();
            check('package managers: the install block has the tabs npm, pnpm, yarn, bun', tabNames.map(name => name.trim()).join(' ') === 'npm pnpm yarn bun', tabNames.join(' '));
            check('package managers: with no choice, the block shows npm', await shownPm() === 'npm', await shownPm());
            const menuLabels = await page.locator('.variant-menu .variant-label').allTextContents();
            check('package managers: the menu in the header does not list them', !menuLabels.some(label => ['npm', 'pnpm', 'yarn', 'bun'].includes(label.trim())), menuLabels.join(' '));
            await group.getByRole('tab', {name: 'pnpm', exact: true}).click();
            check('package managers: a tab switches the block', await shownPm() === 'pnpm' && await group.getByRole('tab', {name: 'pnpm', exact: true}).getAttribute('aria-selected') === 'true', await shownPm());
            const variantAttribute = () => page.evaluate(() => document.documentElement.getAttribute('data-variant'));
            check('package managers: the choice does not change the code variant', await variantAttribute() === 'none',await variantAttribute());
            await page.locator('.code-variants').nth(1).getByRole('tab', {name: 'React', exact: true}).click();
            check('package managers: a choice of a code variant does not change the package manager', await shownPm() === 'pnpm', await shownPm());
            await page.locator('aside').getByRole('link', {name: 'Markers and popups', exact: true}).click();
            await page.waitForURL('**' + variantsPage);
            await page.locator('aside').getByRole('link', {name: 'Quick start', exact: true}).click();
            await page.waitForURL('**' + installPage);
            await group.waitFor();
            // waitForURL can return before the page of the new URL is rendered, so the check waits for the value it reads
            // (#1373), for up to 5 s.
            let afterNavigation = '';
            for (const start = Date.now(); Date.now() - start < 5000; await page.waitForTimeout(50)) {
                afterNavigation = await shownPm().catch(() => '');
                if (afterNavigation === 'pnpm') break;
            }
            check('package managers: the choice stays after a navigation', afterNavigation === 'pnpm', afterNavigation);
            await page.reload({waitUntil: 'load'});
            await until(async () => await shownPm() === 'pnpm' && await variantAttribute() === 'react');
            check('package managers: the choice stays after a reload', await shownPm() === 'pnpm' && await variantAttribute() === 'react', `${await shownPm()} / ${await variantAttribute()}`);
            const shift = await page.evaluate(() => new Promise(done => {
                new PerformanceObserver(list => done(list.getEntries().reduce((sum, entry) => sum + entry.value, 0))).observe({type: 'layout-shift', buffered: true});
                setTimeout(() => done(0), 500);
            }));
            check('package managers: a reload with a stored choice has no layout shift', shift < 0.01, `CLS ${shift}`);
            check('package managers page: no failed request and no error', problems.length === 0, problems.join(' | '));

        if (screenshots) {
                for (const width of [1440, 390]) {
                    await page.setViewportSize({width, height: width === 390 ? 844 : 900});
                    await group.scrollIntoViewIfNeeded();
                    const file = `${screenshots}-install-${width}.png`;
                    await page.screenshot({path: file});
                    console.log('screenshot', file);
                }
            }
            await close();
        }
    });

    // Each example of /play runs without an error (#1339): the map reaches idle and the frame shows no error. The
    // examples load the style and tiles of other hosts, so this runs with the map only.
    await runGroup('8 Each example of /play runs without an error', async () => {
        if (withMap) {
            const {page, problems, close} = await open('/play');
            const examplesButton = page.getByRole('button', {name: 'Examples', exact: true});
            await examplesButton.click();
            const labels = (await page.getByRole('menuitem').allTextContents()).map(label => label.trim());
            await page.keyboard.press('Escape');
            for (const label of labels) {
                await examplesButton.click();
                await page.getByRole('menuitem', {name: label, exact: true}).click();
                const idle = await page.locator('[data-map-state="idle"]').waitFor({timeout: 90000}).then(() => true, () => false);
                await page.waitForTimeout(1500);
                const log = page.locator('.map-frame [role="log"]');
                const logged = await log.count() ? await log.textContent() : '';
                check(`/play example "${label}": the map reaches idle with no error`, idle && !logged.trim(), logged.trim().slice(0, 200) || (idle ? '' : 'no idle'));
            }
            check('/play examples: no error of the page', problems.length === 0, problems.join(' | '));
            await close();
        }
    });

    // A reference table (build/markdown.ts): a row has an id and an anchor, and the stacked layout fits a phone.
    await runGroup('9 A reference table', async () => {
        for (const width of [1440, 390]) {
            const {page, problems, close} = await open('/reference/description', {width, height: width === 390 ? 844 : 900});
            const href = await page.locator('.reference-table .reference-anchor').first().getAttribute('href');
            check(`reference table at ${width}: the anchor of a row names the row`, !!href && await page.locator(`tr[id="${href.slice(1)}"]`).count() === 1, href);
            check(`reference table at ${width}: no horizontal scroll`, await overflow(page) <= 0, (await overflow(page)) + ' px');
            if (width === 390) check('reference table at 390: the head of the table is hidden', !await page.locator('.reference-table thead').first().isVisible());
            await page.goto(base + '/reference/description' + href, {waitUntil: 'networkidle'});
            const top = await page.locator(`tr[id="${href.slice(1)}"]`).evaluate(row => row.getBoundingClientRect().top);
            check(`reference table at ${width}: a link to a row shows it below the header`, top > 0 && top < 300, `${Math.round(top)} px`);
            check(`reference table at ${width}: no failed request and no error`, problems.length === 0, problems.join(' | '));
            await close();
        }
    });

    // A table without a Default column (Name, Type, Description) and the tables of /reference/server are reference
    // tables too: a row has an anchor, the rows stack on a phone, and the page does not scroll sideways (#1221).
    await runGroup('10 A table without a Default column', async () => {
        {
            const {page, problems, close} = await open('/reference/map', {width: 390, height: 844});
            const table = page.locator('.reference-table').filter({has: page.locator('thead th:nth-child(3)')}).filter({hasNot: page.locator('thead th:nth-child(4)')}).first();
            const href = await table.locator('.reference-anchor').first().getAttribute('href').catch(() => null);
            check('three-column reference table at 390 on /reference/map: a row has an anchor', !!href && await page.locator(`tr[id="${href.slice(1)}"]`).count() === 1, href ?? 'no table');
            const display = await table.locator('tbody tr').first().evaluate(row => getComputedStyle(row).display).catch(() => 'none found');
            check('three-column reference table at 390 on /reference/map: the rows stack', display === 'block', display);
            check('reference tables at 390 on /reference/map: no horizontal scroll', await overflow(page) <= 0, (await overflow(page)) + ' px');
            check('reference tables at 390 on /reference/map: no failed request and no error', problems.length === 0, problems.join(' | '));
            if (screenshots) { const file = `${screenshots}-reference-map-390.png`; await table.scrollIntoViewIfNeeded(); await page.screenshot({path: file}); console.log('screenshot', file); }
            await close();
        }
    });
    await runGroup('11 /reference/server at 390', async () => {
        {
            const {page, problems, close} = await open('/reference/server', {width: 390, height: 844});
            check('/reference/server at 390: no horizontal scroll of the page', await overflow(page) <= 0, (await overflow(page)) + ' px');
            const plain = await page.locator('main table').evaluateAll(tables => tables.filter(table => !table.closest('.reference-table')).map(table => [...table.querySelectorAll('th')].map(th => th.textContent.trim()).join('|')));
            check('/reference/server at 390: every table of members is a reference table', !plain.some(head => /^(Name|Option)\|Type\|/.test(head)), plain.join(', '));
            check('/reference/server at 390: no failed request and no error', problems.length === 0, problems.join(' | '));
            if (screenshots) { const file = `${screenshots}-reference-server-390.png`; await page.locator('.reference-table').nth(2).scrollIntoViewIfNeeded(); await page.screenshot({path: file}); console.log('screenshot', file); }
            await close();
        }
    });

    // The forms of the code (#1250): a code line never wraps, the phone form shows below 48rem and the desktop form
    // from it, and no code block or its code is wider than its column (scrollWidth <= clientWidth).
    await runGroup('12 The forms of the code', async () => {
        for (const path of [installPage, '/reference/server']) {
            for (const width of [1440, 390]) {
                const {page, problems, close} = await open(path, {width, height: width === 390 ? 844 : 900});
                // At 390 a block may scroll only for a line that one string, URL or regular expression makes long
                // (build/format.mjs, overflowOf); at 1440 a block may scroll only for a line that is one attribute with a URL.
                const found = await page.locator('main pre').evaluateAll((blocks, [phone, tokens, attribute]) => {
                    const shown = blocks.filter(block => block.checkVisibility());
                    const wrapped = [], wide = [];
                    let lines = 0, scrolling = 0;
                    const unbreakable = text => {
                        const longest = Math.max(0, ...[...text.matchAll(new RegExp(tokens, 'g'))].map(match => match[0].length));
                        return longest > 0 && text.length - longest <= 38;
                    };
                    for (const block of shown) {
                        if (block.offsetWidth > block.parentElement.clientWidth || block.getBoundingClientRect().right > document.documentElement.clientWidth) wide.push('block: ' + block.textContent.slice(0, 30));
                        const blockLines = [...block.querySelectorAll('.line')];
                        if (block.scrollWidth > block.clientWidth) {
                            scrolling++;
                            const widest = blockLines.reduce((a, b) => b.textContent.length > a.textContent.length ? b : a, blockLines[0]);
                            const text = widest?.textContent ?? '';
                            if (phone ? !unbreakable(text) : !new RegExp(attribute).test(text)) wide.push(`code ${block.scrollWidth - block.clientWidth} px: ${text.trim().slice(0, 50)}`);
                        }
                        for (const line of blockLines) {
                            lines++;
                            const range = document.createRange();
                            range.selectNodeContents(line);
                            if (new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size > 1) wrapped.push(line.textContent.slice(0, 30));
                        }
                    }
                    const forms = {phone: shown.filter(block => block.closest('.code-phone')).length, desktop: shown.filter(block => block.closest('.code-desktop')).length};
                    return {blocks: shown.length, lines, scrolling, wrapped, wide, forms};
                }, [width === 390, String.raw`'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\x60[^\x60]*\x60|https?:\/\/\S+|\/(?:[^/\\\n]|\\.)+\/[dgimsuy]*`, urlAttribute.source]);
                check(`code at ${width} on ${path}: no code line wraps`, found.lines > 0 && found.wrapped.length === 0, `${found.wrapped.length} of ${found.lines} lines wrap ${found.wrapped.join(' | ')}`);
                check(`code at ${width} on ${path}: no code block scrolls${width === 390 ? ' except for a string or URL' : ''}`, found.wide.length === 0, `${found.blocks} blocks, ${found.scrolling} scroll sideways; ${found.wide.join(' | ')}`);
                check(`code at ${width} on ${path}: the ${width === 390 ? 'phone' : 'desktop'} form shows`, width === 390 ? found.forms.phone > 0 && found.forms.desktop === 0 : found.forms.desktop > 0 && found.forms.phone === 0, JSON.stringify(found.forms));
                check(`code at ${width} on ${path}: no horizontal scroll of the page`, await overflow(page) <= 0, (await overflow(page)) + ' px');
                check(`code at ${width} on ${path}: no failed request and no error`, problems.length === 0, problems.join(' | '));
                if (screenshots && path === '/reference/server') {
                    await page.locator('main pre:visible').filter({hasText: 'ImageDecoder'}).first().scrollIntoViewIfNeeded();
                    const file = `${screenshots}-server-code-${width}.png`;
                    await page.screenshot({path: file});
                    console.log('screenshot', file);
                }
                await close();
            }
        }
    });

    // A long table of contents on a phone, in Chromium and in WebKit with touch, scrolls to its last entry, which is
    // in the window and takes the reader to its heading (#1312). The list is as high as the window without the
    // toolbars of the browser (`dvh`); Playwright has no toolbars, so Safari on iOS needs a check on the device.
    // Chromium scrolls the list with the wheel: a synthesized touch swipe scrolls nothing in headless Chromium on Linux,
    // not even the page. Playwright cannot swipe or turn the wheel in WebKit with touch, so there the list is scrolled
    // by its `scrollTop`.
    await runGroup('13 A long table of contents on a phone', async () => {
        for (const type of [chromium, webkit]) {
            const engine = type === chromium ? browser : await launchOther(type, 'table of contents on a phone');
            if (!engine) continue;
            for (const path of ['/reference/map', '/reference/description']) {
                const name = `table of contents of ${path} on a phone in ${type.name()}`;
                const context = await engine.newContext(devices['iPhone 13']);
                const page = await context.newPage();
                await page.goto(base + path, {waitUntil: 'networkidle'});
                const trigger = page.getByRole('button', {name: 'On this page'});
                const list = page.locator('nav').filter({has: trigger});
                const entries = list.locator('[data-slot="content"][data-state="open"] a');
                // A tap before the page has hydrated does nothing, and a slow runner can reach that state even after
                // `networkidle`: tap again until the list is open, and never tap while it is already open (#3068).
                for (let attempt = 1; ; attempt++) {
                    if ((await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.tap();
                    try {
                        await entries.first().waitFor({timeout: 5000});
                        break;
                    } catch (error) {
                        if (attempt === 6) throw error;
                    }
                }
                await page.waitForTimeout(300);
                const box = await list.boundingBox();
                if (type === chromium) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
                for (let last = -1; ;) {
                    if (type === chromium) await page.mouse.wheel(0, 400);
                    else await list.evaluate(element => element.scrollBy(0, 400));
                    await page.waitForTimeout(100);
                    const top = await list.evaluate(element => element.scrollTop);
                    if (top === last) break;
                    last = top;
                }
                const place = await list.evaluate(element => {
                    const links = element.querySelectorAll('[data-slot="content"][data-state="open"] a');
                    return {
                        entries: links.length,
                        list: Math.round(element.getBoundingClientRect().bottom),
                        last: Math.round(links[links.length - 1].getBoundingClientRect().bottom),
                        window: innerHeight,
                        page: scrollY,
                        scrolled: element.scrollTop > 0 && element.scrollTop >= element.scrollHeight - element.clientHeight - 1,
                    };
                });
                check(`${name}: the list is longer than the window and scrolls to its end`, place.scrolled, JSON.stringify(place));
                check(`${name}: the last entry is in the window`, place.last <= place.list && place.list <= place.window, JSON.stringify(place));
                // The last turn of the wheel in the loop is past the end of the list.
                if (type === chromium) check(`${name}: the wheel past the end of the list does not scroll the page`, place.page === 0, JSON.stringify(place));
                const lastEntry = entries.last();
                const id = decodeURIComponent((await lastEntry.getAttribute('href')).slice(1));
                await lastEntry.tap();
                await page.waitForTimeout(1000);
                check(`${name}: a tap on the last entry goes to "${id}"`, decodeURIComponent(new URL(page.url()).hash.slice(1)) === id, page.url());
                await context.close();
            }
            if (engine !== browser) await engine.close();
        }
    });

    // The table of contents (useTocActive) marks exactly one entry: the section that the reader is in (#1251).
    await runGroup('14 The table of contents', async () => {
        {
            const tocPage = '/guide/view-and-camera';
            const {page, problems, close} = await open(tocPage);
            const entries = page.locator('a.legend-link:visible');
            const ids = (await entries.evaluateAll(links => links.map(link => decodeURIComponent(link.getAttribute('href').slice(1)))));
            const activeIds = () => entries.evaluateAll(links => links.filter(link => link.classList.contains('toc-active')).map(link => decodeURIComponent(link.getAttribute('href').slice(1))));
            const settle = () => page.waitForTimeout(300);
            const expectOne = async (where, id) => {
                const found = await activeIds();
                check(`table of contents ${where}: one entry is active, "${id}"`, found.length === 1 && found[0] === id, JSON.stringify(found));
            };
            check('table of contents: the page has at least four entries', ids.length >= 4, String(ids.length));
            await settle();
            await expectOne('at the top', ids[0]);
            const middle = ids[Math.floor(ids.length / 2)];
            // The heading a little below the place where a link puts it is still the active one.
            await page.evaluate(id => {
                const heading = document.getElementById(id);
                window.scrollTo(0, window.scrollY + heading.getBoundingClientRect().top - parseFloat(getComputedStyle(heading).scrollMarginTop) + 2);
            }, middle);
            await settle();
            await expectOne('in the middle', middle);
            if (screenshots) { const file = `${screenshots}-toc-middle-1440.png`; await page.screenshot({path: file}); console.log('screenshot', file); }
            await page.mouse.wheel(0, -60);
            await settle();
            await expectOne('a little above a heading', ids[ids.indexOf(middle) - 1]);
            // A live example near the end starts its map when it comes into view, and that can change the height of the page,
            // so the second scroll reaches the bottom of the page as it is then.
            await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
            await page.waitForTimeout(1500);
            await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
            await settle();
            await expectOne('at the bottom', ids.at(-1));
            if (screenshots) { const file = `${screenshots}-toc-bottom-1440.png`; await page.screenshot({path: file}); console.log('screenshot', file); }
            await entries.nth(1).click();
            await page.waitForTimeout(1000);
            await expectOne('after a click on the second entry', ids[1]);
            check('table of contents: no failed request and no error', problems.length === 0, problems.join(' | '));
            await close();

            const context = await browser.newContext({viewport: {width: 1440, height: 900}, javaScriptEnabled: false});
            const plain = await context.newPage();
            await plain.goto(base + tocPage);
            const plainEntries = plain.locator('a.legend-link:visible');
            check('table of contents without JavaScript: no entry is active', await plain.locator('a.toc-active').count() === 0);
            check('table of contents without JavaScript: the entries link to the headings', (await plainEntries.count()) === ids.length && (await plainEntries.first().getAttribute('href')) === '#' + encodeURIComponent(ids[0]));
            await context.close();
        }
    });

    // The map of an example page and its editor (#1121), and /play, in each browser of --browsers. The map runs in a sandboxed
    // frame (app/utils/map-frame.ts); the checks look for its canvas, which the map makes before the style loads, so
    // they do not need other hosts.
    await runGroup('15 The map of an example page and its editor', async () => {
        for (const engine of editorBrowsers) {
            const own = engine === 'chromium' ? browser : await launchOther(playwright[engine], `editor and /play in ${engine}`);
            if (!own) continue;
            const context = await own.newContext({viewport: {width: 1440, height: 900}});
            const page = await context.newPage();
            // (Playwright reports the errors of the frames here too, so the check runs before the code with an error.)
            const problems = [];
            page.on('pageerror', error => problems.push('error: ' + error.message.slice(0, 200)));
            // The scripts of the site that the page loads (the library of the frame in /lib/ is not counted).
            const scripts = [];
            page.on('response', response => {
                if (response.request().resourceType() === 'script' && response.url().startsWith(base) && !response.url().startsWith(base + '/lib/')) scripts.push(response.body().then(body => body.toString(), () => ''));
            });
            const loaded = async () => { const bodies = await Promise.all(scripts); return {bytes: bodies.reduce((sum, body) => sum + body.length, 0), editor: bodies.some(body => body.includes('cm-content'))}; };
            const replace = async (editor, text) => {
                await editor.click();
                await page.keyboard.press('ControlOrMeta+a');
                await page.keyboard.insertText(text);
            };
            const shown = (locator, state = 'visible') => locator.waitFor({state, timeout: 30000}).then(() => true, () => false);
            // The text of a CodeMirror editor that shows all of its lines.
            const textOf = editor => editor.evaluate(content => [...content.querySelectorAll('.cm-line')].map(line => line.textContent).join('\n'));

            // The editor takes the height of the code that it replaces, and "Close the editor" gives the code back at the same
            // height (#1538). The line under the map is one line at 1440, and the line and its buttons stay inside the page at
            // 390, while the reader reads and while the reader edits (#1539).
            for (const width of engine === 'chromium' ? [390, 1440] : []) {
                const sized = await own.newContext({viewport: {width, height: width === 390 ? 844 : 900}});
                const small = await sized.newPage();
                await small.goto(base + '/guide/globe', {waitUntil: 'networkidle'});
                const height = selector => small.locator(selector).first().evaluate(element => Math.round(element.getBoundingClientRect().height));
                // The number of lines of the line under the map, whether its buttons share its row, and how far the line or
                // a button reaches past the page.
                const footer = () => small.locator('.live-example-line').first().evaluate(line => {
                    const lines = Math.round(line.getBoundingClientRect().height / parseFloat(getComputedStyle(line).lineHeight));
                    const boxes = [...line.parentElement.children].map(element => element.getBoundingClientRect());
                    const row = boxes.every(box => box.top < boxes[0].bottom && box.bottom > boxes[0].top);
                    const right = Math.max(...boxes.map(box => box.right));
                    return {lines, row, past: Math.round(right - document.documentElement.clientWidth), text: line.textContent.trim()};
                });
                const fits = ({lines, row, past}) => past <= 0 && (width !== 1440 || lines === 1 && row);
                // A variant that the frame cannot run gives the longest line.
                const unrun = small.locator('.live-example [role="tablist"]').first().getByRole('tab', {name: 'Vue', exact: true});
                await unrun.click();
                const other = await footer();
                check(`${engine}: example: at ${width} the line under the map fits for a variant that does not run`, fits(other), JSON.stringify(other));
                if (screenshots) { const file = `${screenshots}-live-example-vue-${width}.png`; await small.locator('.live-example').first().screenshot({path: file}); console.log('screenshot', file); }
                await small.locator('.live-example [role="tablist"]').first().getByRole('tab').first().click();
                const code = await height('.live-example > div:last-child');
                const reading = await footer();
                check(`${engine}: example: at ${width} the line under the map fits while reading`, fits(reading), JSON.stringify(reading));
                if (screenshots) { const file = `${screenshots}-live-example-reading-${width}.png`; await small.locator('.live-example').first().screenshot({path: file}); console.log('screenshot', file); }
                await small.getByRole('button', {name: 'Edit the Map Jr code'}).click();
                await small.locator('.live-example .cm-content').waitFor();
                const editing = await height('.live-example .code-editor');
                const edited = await footer();
                check(`${engine}: example: at ${width} the line under the map fits while editing`, fits(edited), JSON.stringify(edited));
                if (screenshots) { const file = `${screenshots}-live-example-editing-${width}.png`; await small.locator('.live-example').first().screenshot({path: file}); console.log('screenshot', file); }
                await small.getByRole('button', {name: 'Close the editor'}).click();
                const closed = await height('.live-example > div:last-child');
                check(`${engine}: example: at ${width} the editor has the height of the code`, editing === code && closed === code, `code ${code}, editor ${editing}, after closing ${closed}`);
                // The variants differ in height, and a click on a tab keeps the tab bar where it was on the screen. The
                // place is read when the map frame shows the map of the code that it runs and has the height of its
                // document, and the page has drawn twice since: the page holds the tab bar when it draws, and a loaded
                // machine can draw no frame for seconds (#1659).
                const bar = small.locator('.live-example [role="tablist"]').first();
                const drawn = async () => {
                    const frame = small.frameLocator('.live-example iframe').first();
                    await frame.locator('canvas').first().waitFor({state: 'attached', timeout: 30000});
                    await until(async () => {
                        const inner = await frame.locator('html').evaluate(element => Math.ceil(element.getBoundingClientRect().height));
                        const own = await small.locator('.live-example iframe').first().evaluate(element => Math.round(element.getBoundingClientRect().height));
                        return own === Math.max(100, Math.min(inner, 2000));
                    });
                    await small.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
                };
                await bar.evaluate(element => scrollBy(0, element.getBoundingClientRect().top - 300));
                const top = () => bar.evaluate(element => Math.round(element.getBoundingClientRect().top));
                const start = await top();
                const moves = [];
                for (const tab of await bar.getByRole('tab').all()) {
                    await tab.click();
                    await drawn();
                    const panel = await height('.live-example .code-variant:visible');
                    moves.push(`${(await tab.textContent()).trim()} ${panel} px, bar ${await top() - start}`);
                }
                check(`${engine}: example: at ${width} a click on a variant tab does not move the tab bar`, moves.every(move => move.endsWith('bar 0')), moves.join('; '));
                // The same with the arrow keys: the keydown that chooses the tab must not end the hold of the tab bar (#3657).
                await bar.getByRole('tab').first().click();
                await drawn();
                const keyStart = await top();
                const keyMoves = [];
                for (const count = await bar.getByRole('tab').count(); keyMoves.length < count - 1;) {
                    await small.keyboard.press('ArrowRight');
                    await drawn();
                    keyMoves.push(`${(await bar.getByRole('tab', {selected: true}).textContent()).trim()} bar ${await top() - keyStart}`);
                }
                check(`${engine}: example: at ${width} a variant tab chosen with an arrow key does not move the tab bar`, keyMoves.every(move => move.endsWith('bar 0')), keyMoves.join('; '));
                // The map frame grows 120 px under its map more than 2 s after the click, as when the messages of its code
                // come late, and then the page changes size after a scroll by a script (#1659).
                const grow = (selector, size) => small.evaluate(async ({selector, size}) => {
                    const extra = document.createElement('div');
                    extra.style.height = `${size}px`;
                    document.querySelector(selector).append(extra);
                    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
                    return Math.round(scrollY);
                }, {selector, size});
                await bar.getByRole('tab').first().click();
                await drawn();
                const held = await top();
                await small.waitForTimeout(2500);
                await grow('.live-example .map-frame', 120);
                const late = await top();
                check(`${engine}: example: at ${width} the tab bar stays in place when the map frame grows 2.5 s after a click on a tab`, late === held, `${held} -> ${late}`);
                // (The map frame runs the Map Jr code for Vue too, so this click changes no frame.)
                await bar.getByRole('tab', {name: 'Vue', exact: true}).click();
                await drawn();
                const scrolled = await small.evaluate(async () => {
                    scrollBy(0, -200);
                    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
                    return Math.round(scrollY);
                });
                const after = await grow('main', 50);
                check(`${engine}: example: at ${width} a scroll after a click on a tab is not undone when the page changes size`, after === scrolled, `${scrolled} -> ${after}`);
                await sized.close();
            }

            // The guide to the globe has one live example, so the locators below find one editor and one frame.
            await page.goto(base + '/guide/globe', {waitUntil: 'load'});
            // The frame starts its map when it comes into view, and the example is below the first screen of the guide.
            await page.locator('.live-example .map-frame').first().scrollIntoViewIfNeeded();
            const frame = page.frameLocator('.live-example iframe');
            check(`${engine}: example: the map of the Map Jr code starts`, await shown(frame.locator('#map canvas').first()));
            // The stylesheet of the frame styles the buttons of the example code and not the buttons of the map controls (#1355).
            const controlButton = frame.locator('.map-jr-ctrl-group button').first();
            check(`${engine}: example: a button of a map control has no margin, padding or border from the frame`, await shown(controlButton) && await controlButton.evaluate(button => {
                const style = getComputedStyle(button);
                return [style.marginLeft, style.marginBottom, style.paddingTop, style.paddingLeft, style.borderTopWidth].every(value => value === '0px');
            }));
            const before = await loaded();
            check(`${engine}: example: the page loads no code of the editor before "Edit"`, !before.editor, `${(before.bytes / 1024).toFixed(1)} KB of scripts`);
            await page.getByRole('button', {name: 'Edit the Map Jr code'}).click();
            const editor = page.locator('.live-example .cm-content');
            await shown(editor);
            const after = await loaded();
            check(`${engine}: example: "Edit" loads the editor`, after.editor, `${((after.bytes - before.bytes) / 1024).toFixed(1)} KB more`);

            const code = await page.locator('.live-example .code-variant[data-variant="main"] pre').first().textContent();
            await replace(editor, code + "\ndocument.body.append(Object.assign(document.createElement('output'), {id: 'edited', textContent: 'zoom 3 · ©'}));\n");
            await page.getByRole('button', {name: 'Run', exact: true}).click();
            check(`${engine}: example: a changed example runs`, await shown(frame.locator('#edited'), 'attached') && await frame.locator('#map canvas').count() > 0);
            // The document of the frame has to name its character set, or "·" shows as "Â·".
            const edited = await frame.locator('#edited').textContent();
            check(`${engine}: example: the frame shows characters outside ASCII`, edited === 'zoom 3 · ©', edited);
            // On a page of its own, so that the later checks keep the page and the editor of the guide to the globe. The
            // example "fit" is the first of the two live examples of the guide to the view.
            const fitPage = await context.newPage();
            await fitPage.goto(base + '/guide/view-and-camera', {waitUntil: 'load'});
            await fitPage.locator('.live-example .map-frame').first().scrollIntoViewIfNeeded();
            const ownButton = fitPage.frameLocator('.live-example iframe').first().getByRole('button', {name: 'Show all landings'});
            check(`${engine}: example: a button of the example code keeps the style of the frame`, await shown(ownButton) && await ownButton.evaluate(button => {
                const style = getComputedStyle(button);
                return style.marginLeft === '12px' && style.paddingLeft === '10px' && style.borderTopWidth === '1px';
            }));
            await fitPage.close();
            check(`${engine}: example: no error of the page`, problems.length === 0, problems.join(' | '));
            await replace(editor, "import {createMap} from '@map-jr/map-jr-gl';\nconst map = createMap(;\n");
            await page.keyboard.press('ControlOrMeta+Enter');
            const log = page.locator('.live-example [role="log"]');
            const logged = await shown(log) ? await log.textContent() : '';
            check(`${engine}: example: an error of the code shows as text below the map, with its line`, /SyntaxError/.test(logged) && /line 2/.test(logged), logged.trim());
            problems.length = 0;

            // /play keeps the code and the view in the address, and a copied address shows both again.
            await page.goto(base + '/play', {waitUntil: 'load'});
            const playFrame = page.frameLocator('.map-frame iframe');
            const playEditor = page.locator('.cm-content');
            check(`${engine}: /play: the editor and the map start`, await shown(playEditor) && await shown(playFrame.locator('#map canvas').first()));
            check(`${engine}: /play: has no section "The code"`, await page.getByText('The code is a module').count() === 0 && await page.locator('main p').filter({hasText: 'default export'}).count() === 0);
            const changed = "import {navigation} from '@map-jr/map-jr-gl/controls';\n\nexport default {\n  style: 'https://styles.map-jr.org/1/elevation-zero.json',\n  initialView: {center: [2.35, 48.86], zoom: 5},\n  controls: [navigation()],\n};";
            await replace(playEditor, changed);
            const written = await page.waitForFunction(() => location.hash.includes('code=') && location.hash.includes('view=5/48.86/2.35'), null, {timeout: 30000}).then(() => true, () => false);
            check(`${engine}: /play: the address follows the code and the map`, written, new URL(page.url()).hash.slice(0, 80));
            const copied = new URL(page.url());
            copied.hash = copied.hash.replace(/view=[^&]*/, 'view=7/48.9/2.4/20/30');
            const second = await context.newPage();
            await second.goto(copied.href, {waitUntil: 'load'});
            await shown(second.locator('.cm-content'));
            await shown(second.frameLocator('.map-frame iframe').locator('#map canvas').first());
            await second.waitForTimeout(2000);
            const text = await textOf(second.locator('.cm-content'));
            check(`${engine}: /play: a copied address shows the same code`, text.trim() === changed, text.slice(0, 80));
            const view = new URLSearchParams(new URL(second.url()).hash.slice(1)).get('view');
            check(`${engine}: /play: a copied address shows the same view`, view === '7/48.9/2.4/20/30', view);
            // A module that makes its own map runs without an error (#2455), and a module with no description and no map still
            // gets the message. Each run shows only its own errors (#3546): an error of an earlier run goes when the code changes.
            const background = color => `{version: 8, sources: {}, layers: [{id: 'b', type: 'background', paint: {'background-color': '${color}'}}]}`;
            const ownMap = color => `import {createMap} from '@map-jr/map-jr-gl';\n\ncreateMap(document.getElementById('map'), {style: ${background(color)}, initialView: {center: [0, 0], zoom: 1}});`;
            const described = `export default {style: ${background('#ccc')}, initialView: {center: [0, 0], zoom: 1}};`;
            const playLog = () => page.locator('.map-frame [role="log"]').allTextContents().then(texts => texts.join(' | ').trim());
            // Waits until the map of the frame is there, then for the messages that the code sends right after it ran.
            const settled = async () => { await shown(playFrame.locator('#map canvas').first()); await page.waitForTimeout(1500); };
            await replace(playEditor, ownMap('#cc0000'));
            await settled();
            check(`${engine}: /play: code that makes its own map shows no error`, await playLog() === '', await playLog());
            await replace(playEditor, ownMap('#0000cc'));
            await settled();
            const maps = await playFrame.locator('#map canvas').count();
            check(`${engine}: /play: changed code that makes its own map runs in a new frame with one map and no error`, maps === 1 && await playLog() === '', `${maps} canvases, ${await playLog()}`);
            await replace(playEditor, 'export const answer = 42;');
            await until(async () => (await playLog()).includes('exports no description'));
            check(`${engine}: /play: code with no description and no map gets the message`, (await playLog()).includes('exports no description'), await playLog());
            await replace(playEditor, described);
            await settled();
            check(`${engine}: /play: the message of the earlier code is gone after the code is corrected`, await playLog() === '', await playLog());
            for (const [name, broken] of [['a syntax error', 'export default {style: '], ['a thrown error', "throw new Error('boom');\nexport default {};"], ['a rejected description', 'export default {style: 5};'], ['a message on the console', `console.error('late');\n${described}`]]) {
                await replace(playEditor, broken);
                await until(async () => (await playLog()) !== '');
                const shownError = await playLog();
                await replace(playEditor, described);
                await settled();
                check(`${engine}: /play: after ${name} and the corrected code, no error is shown`, shownError !== '' && await playLog() === '', `${shownError.slice(0, 80)} -> ${await playLog()}`);
            }
            // The examples are one menu, and it fits a phone (#1339). Each item puts its code into the editor.
            const examplesButton = page.getByRole('button', {name: 'Examples', exact: true});
            const menuItems = page.getByRole('menuitem');
            const chosen = [];
            await examplesButton.click();
            const labels = (await shown(menuItems.first()) ? await menuItems.allTextContents() : []).map(label => label.trim());
            await page.keyboard.press('Escape');
            check(`${engine}: /play: the examples menu has 10 or more examples`, labels.length >= 10, labels.join(', '));
            for (const label of labels) {
                await examplesButton.click();
                await page.getByRole('menuitem', {name: label, exact: true}).click();
                await page.waitForTimeout(300);
                const code = await textOf(playEditor);
                const duplicate = chosen.includes(code);
                chosen.push(code);
                check(`${engine}: /play: the example "${label}" puts a description into the editor`, /export default \{/.test(code) && !duplicate, code.split('\n').slice(0, 3).join(' ').slice(0, 80));
            }
            {
                const phone = await own.newContext({viewport: {width: 390, height: 700}});
                const small = await phone.newPage();
                await small.goto(base + '/play', {waitUntil: 'load'});
                await small.getByRole('button', {name: 'Examples', exact: true}).click();
                await small.getByRole('menuitem').first().waitFor();
                const box = await small.locator('[role="menu"]').evaluate(menu => { const {left, right, top, bottom} = menu.getBoundingClientRect(); return {left, right, top, bottom, width: innerWidth, height: innerHeight}; });
                check(`${engine}: /play: at 390 the examples menu is inside the window`, box.left >= 0 && box.right <= box.width && box.top >= 0 && box.bottom <= box.height, JSON.stringify(box));
                await small.getByRole('menuitem').last().scrollIntoViewIfNeeded();
                check(`${engine}: /play: at 390 the last example can be reached`, await small.getByRole('menuitem').last().isVisible());
                await phone.close();
            }

            // The code of a map frame runs at the origin of the frame host, not at the origin of the site (#4459,
            // app/utils/sandbox.ts). It cannot read the page, the storage or the cookies of the site, and geolocate() gets
            // the position that the browser grants, which WebKit refuses to an opaque origin.
            {
                const located = await own.newContext({viewport: {width: 1440, height: 900}, geolocation: {latitude: 48.8584, longitude: 2.2945, accuracy: 20}, permissions: ['geolocation']});
                await located.addCookies([{name: 'site_secret', value: '1', url: base}]);
                const sitePage = await located.newPage();
                await sitePage.goto(base + '/play', {waitUntil: 'load'});
                await sitePage.evaluate(() => { localStorage.setItem('site_secret', '1'); window.siteSecret = 1; });
                const frame = sitePage.frameLocator('.map-frame iframe');
                await shown(frame.locator('#map canvas').first());
                const reach = await frame.locator('html').evaluate(() => {
                    const read = get => { try { return 'read ' + get(); } catch (error) { return error.name; } };
                    return {origin: location.origin, parent: read(() => parent.document.title), top: read(() => top.location.href), global: read(() => parent.siteSecret), cookie: document.cookie, storage: localStorage.getItem('site_secret')};
                });
                check(`${engine}: /play: the frame has an origin of its own, not opaque and not the origin of the site`, /^https?:\/\//.test(reach.origin) && reach.origin !== new URL(base).origin, reach.origin);
                check(`${engine}: /play: the code of the frame cannot read the page, its globals, its cookies or its storage`, reach.parent === 'SecurityError' && reach.top === 'SecurityError' && reach.global === 'SecurityError' && !reach.cookie.includes('site_secret') && reach.storage === null, JSON.stringify(reach));
                // The document of the frame is a blob: URL, so it carries a <base href> of the site (#4465): a relative URL in
                // the code resolves to the site, and /lib/ sends CORS headers for the frame origin.
                const relative = await frame.locator('html').evaluate(async () => {
                    try {
                        const response = await fetch('/lib/map-jr-gl.dev.js');
                        return {base: document.baseURI, status: response.status, resolved: new URL('/x', document.baseURI).href, text: (await response.text()).slice(0, 20)};
                    } catch (error) { return {base: document.baseURI, error: String(error)}; }
                });
                check(`${engine}: /play: a relative URL in the frame code resolves to the site, not to the blob: document`, relative.base === base + '/' && relative.status === 200 && relative.resolved === base + '/x' && relative.text.length > 0, JSON.stringify(relative));
                await sitePage.locator('.cm-content').click();
                await sitePage.keyboard.press('ControlOrMeta+a');
                await sitePage.keyboard.insertText("import {geolocate} from '@map-jr/map-jr-gl/controls';\n\nexport default {\n  style: {version: 8, sources: {}, layers: [{id: 'b', type: 'background', paint: {'background-color': '#ccc'}}]},\n  initialView: {center: [0, 0], zoom: 1},\n  controls: [geolocate({trackUserLocation: true})],\n};");
                await sitePage.waitForTimeout(1000);
                await frame.getByRole('button', {name: 'Find my location'}).click();
                await until(() => sitePage.evaluate(() => /view=[\d.]+\/48\.8\d*\/2\.29/.test(location.hash)), 15000);
                const view = new URLSearchParams(new URL(sitePage.url()).hash.slice(1)).get('view');
                const frameLog = await sitePage.locator('.map-frame [role="log"]').allTextContents();
                check(`${engine}: /play: geolocate({trackUserLocation: true}) in the frame moves the map to the granted position`, /^[\d.]+\/48\.8\d*\/2\.29/.test(view ?? '') && !frameLog.join(''), `${view} ${frameLog.join(' | ')}`);
                await located.close();
            }

            // The grabber between the editor and the map (#1337): a pointer and the keys change the split, the map follows,
            // and the page below the width "lg" has no grabber.
            await page.goto(base + '/play', {waitUntil: 'load'});
            await shown(playFrame.locator('#map canvas').first());
            const grabber = page.getByRole('separator', {name: 'Width of the editor and the map'});
            const sizes = async () => {
                const editorBox = await page.locator('.code-editor').boundingBox();
                const frameBox = await page.locator('.map-frame iframe').boundingBox();
                await page.waitForTimeout(300);
                const canvas = await playFrame.locator('#map canvas').first().evaluate(element => element.getBoundingClientRect().width);
                return {editor: Math.round(editorBox.width), map: Math.round(frameBox.width), canvas: Math.round(canvas)};
            };
            check(`${engine}: /play: the grabber has a name, a value and the keyboard focus`, await grabber.getAttribute('aria-valuenow') === '50' && await grabber.getAttribute('tabindex') === '0' && await grabber.getAttribute('aria-orientation') === 'vertical');
            const first = await sizes();
            check(`${engine}: /play: the split starts at half`, Math.abs(first.editor - first.map) <= 2, JSON.stringify(first));
            const spot = await grabber.boundingBox();
            await page.mouse.move(spot.x + spot.width / 2, spot.y + spot.height / 2);
            await page.mouse.down();
            await page.mouse.move(spot.x + spot.width / 2 + 100, spot.y + spot.height / 2, {steps: 5});
            // Over the frame of the map, the drag goes on.
            await page.mouse.move(spot.x + spot.width / 2 + 200, spot.y + spot.height / 2, {steps: 5});
            await page.mouse.up();
            const dragged = await sizes();
            check(`${engine}: /play: a drag of 200 px makes the editor 200 px wider and the map narrower`, Math.abs(dragged.editor - first.editor - 200) <= 3 && Math.abs(first.map - dragged.map - 200) <= 3, JSON.stringify({first, dragged}));
            check(`${engine}: /play: the canvas of the map follows the split`, Math.abs(dragged.canvas - dragged.map) <= 2 && dragged.canvas < first.canvas - 150, `${first.canvas} -> ${dragged.canvas}`);
            await page.mouse.move(0, spot.y + 100);
            await page.mouse.down();
            await page.mouse.move(2, spot.y + 100);
            await page.mouse.up();
            // (A drag that starts away from the grabber does not move it.)
            check(`${engine}: /play: a press away from the grabber does not move the split`, (await sizes()).editor === dragged.editor);
            await grabber.focus();
            await page.keyboard.press('ArrowLeft');
            const left = await sizes();
            check(`${engine}: /play: ArrowLeft makes the editor narrower by 2% and ArrowRight wider`, left.editor < dragged.editor && Math.abs(dragged.editor - left.editor - 0.02 * 1440) <= 3, `${dragged.editor} -> ${left.editor}`);
            await page.keyboard.press('ArrowRight');
            check(`${engine}: /play: ArrowRight undoes ArrowLeft`, Math.abs((await sizes()).editor - dragged.editor) <= 2);
            await page.keyboard.press('Home');
            const least = await sizes();
            check(`${engine}: /play: Home gives the editor 20% of the width`, await grabber.getAttribute('aria-valuenow') === '20' && Math.abs(least.editor - 0.2 * 1440) <= 3, JSON.stringify(least));
            await page.keyboard.press('ArrowLeft');
            check(`${engine}: /play: the split stops at 20%`, (await sizes()).editor === least.editor);
            await page.keyboard.press('End');
            check(`${engine}: /play: End gives the editor 80% of the width`, await grabber.getAttribute('aria-valuenow') === '80' && Math.abs((await sizes()).editor - 0.8 * 1440) <= 3);
            // The split stays while the visitor moves around the site.
            await page.locator('header a[href="/examples"]').first().click();
            await page.waitForURL('**/examples');
            await page.goBack();
            await page.locator('.code-editor').waitFor({timeout: 30000});
            check(`${engine}: /play: the split stays after a visit to another page`, await grabber.getAttribute('aria-valuenow') === '80');
            await page.setViewportSize({width: 390, height: 844});
            check(`${engine}: /play: below the width "lg" there is no grabber`, !(await grabber.isVisible()));
            check(`${engine}: /play: no error of the page`, problems.length === 0, problems.join(' | '));
            // The button reads "Copy link", and a popover says what the link keeps.
            check(`${engine}: /play: the button reads "Copy link"`, await page.getByRole('button', {name: 'Copy link', exact: true}).count() === 1);
            await page.getByRole('button', {name: 'What the link keeps'}).click();
            check(`${engine}: /play: a popover says that the link keeps the code and the view`, await shown(page.getByText('The link keeps the code and the view of the map')));

            // The steps of the history (#1338): Run, a choice of an example and Copy link make a step, a key stroke does not.
            // Each code sets `data-step` on the body of the frame, so the checks see which code the map got.
            await page.goto(base + '/play', {waitUntil: 'load'});
            await shown(playEditor);
            const step = name => `document.body.dataset.step = '${name}';\nexport default {\n  style: 'https://styles.map-jr.org/1/elevation-zero.json',\n  initialView: {center: [2.35, 48.86], zoom: 5},\n};`;
            const editorIs = async expected => {
                for (let tries = 0; tries < 80; tries++) {
                    if ((await textOf(playEditor)).trim() === expected.trim()) return true;
                    await page.waitForTimeout(100);
                }
                return false;
            };
            const editorStarts = async start => {
                for (let tries = 0; tries < 80; tries++) {
                    if ((await textOf(playEditor)).startsWith(start)) return true;
                    await page.waitForTimeout(100);
                }
                return false;
            };
            const mapHas = name => shown(playFrame.locator(`body[data-step="${name}"]`), 'attached');
            const undoButton = page.getByRole('button', {name: 'Undo', exact: true});
            const redoButton = page.getByRole('button', {name: 'Redo', exact: true});
            const firstExample = "import {navigation, scale}";
            check(`${engine}: /play history: Undo and Redo are disabled at the start`, await undoButton.isDisabled() && await redoButton.isDisabled());
            const entries = () => page.evaluate(() => history.length);
            const length = await entries();
            await replace(playEditor, step('a'));
            check(`${engine}: /play history: a key stroke is no step`, await entries() === length, `${length} entries before, ${await entries()} after`);
            await page.getByRole('button', {name: 'Run', exact: true}).click();
            await replace(playEditor, step('b'));
            await page.keyboard.press('ControlOrMeta+Enter');
            check(`${engine}: /play history: Run makes a step, and the map follows`, await mapHas('b') && await undoButton.isEnabled() && await redoButton.isDisabled());
            await undoButton.click();
            check(`${engine}: /play history: Undo restores the code of the first Run, and the map follows`, await editorIs(step('a')) && await mapHas('a') && await redoButton.isEnabled());
            await undoButton.click();
            check(`${engine}: /play history: Undo again restores the first example`, await editorStarts(firstExample) && await undoButton.isDisabled());
            await redoButton.click();
            check(`${engine}: /play history: Redo restores the first Run`, await editorIs(step('a')) && await mapHas('a'));
            await redoButton.click();
            check(`${engine}: /play history: Redo restores the second Run`, await editorIs(step('b')) && await mapHas('b') && await redoButton.isDisabled());
            await page.goBack();
            check(`${engine}: /play history: Back restores the first Run, and the map follows`, await editorIs(step('a')) && await mapHas('a') && await redoButton.isEnabled());
            await page.goForward();
            check(`${engine}: /play history: Forward restores the second Run`, await editorIs(step('b')) && await mapHas('b'));
            await replace(playEditor, step('c'));
            await undoButton.click();
            check(`${engine}: /play history: Undo keeps the work that no Run has saved as a step`, await editorIs(step('b')) && await mapHas('b'));
            await redoButton.click();
            check(`${engine}: /play history: Redo returns to that work`, await editorIs(step('c')) && await mapHas('c'));
            await page.getByRole('button', {name: 'Examples', exact: true}).click();
            await page.getByRole('menuitem', {name: 'Globe', exact: true}).click();
            check(`${engine}: /play history: choosing an example makes a step`, await editorStarts("import {navigation, globe}"));
            await undoButton.click();
            check(`${engine}: /play history: Undo returns from an example`, await editorIs(step('c')));
            await replace(playEditor, step('d'));
            await page.getByRole('button', {name: 'Copy link', exact: true}).click();
            await undoButton.click();
            check(`${engine}: /play history: Copy link makes a step`, await editorIs(step('c')));
            await redoButton.click();
            check(`${engine}: /play history: the step of Copy link has the code of the link`, await editorIs(step('d')) && decodeURIComponent(page.url()).includes('code='));
            check(`${engine}: /play history: no error of the page`, problems.length === 0, problems.join(' | '));
            await context.close();
            if (own !== browser) await own.close();
        }
    });

    // The table of contents on a phone, in Chromium and in WebKit with touch: a tap on an entry closes the list and
    // shows the heading below the bar of the list (#1311). The page has no scroll anchoring, as in Safari before 27.
    await runGroup('16 The table of contents on a phone', async () => {
        for (const type of [chromium, webkit]) {
            const name = `table of contents on a phone in ${type.name()}`;
            const engine = type === chromium ? browser : await launchOther(type, `${name.replace(/ in \w+$/, '')}`);
            if (!engine) continue;
            const context = await engine.newContext(devices['iPhone 13']);
            const page = await context.newPage();
            const problems = [];
            page.on('pageerror', error => problems.push('error: ' + error.message.slice(0, 200)));
            await page.goto(base + '/reference/map', {waitUntil: 'networkidle'});
            await page.addStyleTag({content: '* {overflow-anchor: none}'});
            const trigger = page.getByRole('button', {name: 'On this page'});
            const entries = page.locator('nav').filter({has: trigger}).locator('[data-slot="content"][data-state="open"] a');
            await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2));
            await trigger.tap();
            await entries.first().waitFor();
            const entry = entries.nth(Math.floor((await entries.count()) / 2));
            const id = decodeURIComponent((await entry.getAttribute('href')).slice(1));
            await entry.tap();
            await page.waitForTimeout(1000);
            const state = await trigger.getAttribute('data-state');
            const place = await page.evaluate(id => ({
                heading: Math.round(document.getElementById(id).getBoundingClientRect().top),
                bar: Math.round(document.querySelector('nav:has(button[data-slot="trigger"])').getBoundingClientRect().bottom),
                window: innerHeight,
            }), id);
            check(`${name}: a tap on an entry closes the list`, state === 'closed', state);
            check(`${name}: the heading "${id}" is in view below the bar`, place.heading >= place.bar && place.heading < place.window / 2, JSON.stringify(place));
            check(`${name}: no error`, problems.length === 0, problems.join(' | '));
            await context.close();
            if (engine !== browser) await engine.close();
        }
    });

    // /play on a phone, in Chromium and in WebKit with touch: the page has the width of the window, and no element is wider
    // than it, apart from the lines of the editor, which scroll inside it (#1336). The editor is above the map.
    await runGroup('17 /play on a phone', async () => {
        for (const type of [chromium, webkit]) {
            const name = `/play on a phone in ${type.name()}`;
            const engine = type === chromium ? browser : await launchOther(type, `${name.replace(/ in \w+$/, '')}`);
            if (!engine) continue;
            const context = await engine.newContext(devices['iPhone 13']);
            const page = await context.newPage();
            const problems = [];
            page.on('pageerror', error => problems.push('error: ' + error.message.slice(0, 200)));
            await page.goto(base + '/play', {waitUntil: 'load'});
            await page.locator('.cm-content').waitFor({timeout: 30000});
            await page.locator('.map-frame iframe').waitFor({timeout: 30000});
            const place = await page.evaluate(() => {
                const width = innerWidth;
                const wide = [...document.querySelectorAll('body *')]
                    .filter(element => !element.closest('.cm-scroller') && element.getBoundingClientRect().right > width + 1 && element.getBoundingClientRect().width > 0)
                    .map(element => `${element.tagName.toLowerCase()}.${String(element.className).slice(0, 40)}`);
                const top = selector => Math.round(document.querySelector(selector).getBoundingClientRect().top);
                return {
                    width, scroll: document.documentElement.scrollWidth, wide: wide.slice(0, 5),
                    header: Math.round(document.querySelector('header').getBoundingClientRect().width),
                    editor: top('.code-editor'), map: top('.map-frame'),
                };
            });
            check(`${name}: the layout width is that of the screen (390)`, place.width === 390 && place.scroll <= 390, `${place.width}, scroll ${place.scroll}`);
            check(`${name}: the header has the width of the window`, place.header === place.width, String(place.header));
            check(`${name}: no element is wider than the window`, place.wide.length === 0, place.wide.join(' | '));
            check(`${name}: the editor is above the map`, place.editor < place.map, `${place.editor} < ${place.map}`);
            check(`${name}: no error`, problems.length === 0, problems.join(' | '));
            await context.close();
            if (engine !== browser) await engine.close();
        }
    });

    // The raw Markdown of a page is the file of docs/.
    await runGroup('18 The raw Markdown of a page is the file of docs/', async () => {
        {
            const raw = await fetch(base + '/raw/examples/query.md').then(response => response.text());
            check('/raw/examples/query.md: equals docs/examples/query.md', raw === readFileSync(new URL('../../docs/examples/query.md', import.meta.url), 'utf8'));
            // The same page with the code of one variant (#5363). `/llms.txt` says how to form the address.
            const one = await fetch(base + '/raw/examples/query.react.md'), text = await one.text(), labels = [...text.matchAll(/^```\w+ (?:.*)\[(.+)\]$/gm)].map(match => match[1]);
            check('/raw/examples/query.react.md: has the code for React and no other variant', one.status === 200 && labels.length > 0 && labels.every(label => label === 'React'), `${one.status}, ${labels}`);
            const llms = await fetch(base + '/llms.txt').then(response => response.text());
            check('/llms.txt: names the address of a page with the code of one variant', llms.includes('/raw/guide/data.react.md'));
        }
    });

    // For agents: llms.txt, llms-full.txt, the prompt of the migration and the buttons that copy markdown.
    await runGroup('19 For agents', async () => {
        {
            const text = async path => { const response = await fetch(base + path); return {status: response.status, body: await response.text()}; };
            const llms = await text('/llms.txt');
            check('/llms.txt: answers with the title and a link to the raw prompt', llms.status === 200 && llms.body.startsWith('# Map Jr. GL') && llms.body.includes('/raw/migrate/from-maplibre.md'), String(llms.status));
            const full = await text('/llms-full.txt');
            check('/llms-full.txt: answers with the text of the pages', full.status === 200 && full.body.length > 100000 && full.body.includes('Migrate with a coding agent'), `${full.status}, ${full.body.length} characters`);
            const prompt = await text('/raw/migrate/from-maplibre.md');
            const source = readFileSync(new URL('../../docs/migrate/from-maplibre.md', import.meta.url), 'utf8');
            check('/raw/migrate/from-maplibre.md: equals docs/migrate/from-maplibre.md', prompt.body === source);
            const block = /^```text\n([\s\S]*?)\n```$/m.exec(source)?.[1] ?? '';
            check('docs/migrate/from-maplibre.md: the prompt is between 1,000 and 4,000 characters (about 1,000 tokens at most)', block.length >= 1000 && block.length <= 4000, `${block.length} characters`);

            // The clipboard needs its own context with the permission, and a page of its own.
            const context = await browser.newContext({viewport: {width: 1440, height: 900}});
            await context.grantPermissions(['clipboard-read', 'clipboard-write'], {origin: base});
            const page = await context.newPage();
            await page.goto(base + '/examples/query', {waitUntil: 'networkidle'});
            // What the button did: a tab that it opened (its fallback when the copy fails) and the warning that it wrote.
            const events = [];
            context.on('page', opened => events.push('opened a tab: ' + opened.url()));
            page.on('console', message => { if (message.text().includes('[map-jr site]')) events.push(message.text().slice(0, 200)); });
            // The check waits until the clipboard holds the expected text, and does not rely on the clipboard having been
            // emptied: a write with a promise of the text can leave the clipboard empty until the promise resolves. On a
            // timeout it reports the length of the last text that it read, and the events.
            const copy = async (name, expected) => {
                const started = Date.now();
                await page.getByRole('button', {name}).first().click();
                const arrived = await page.waitForFunction(async expected => {
                    window.__lastClipboard = await navigator.clipboard.readText();
                    return window.__lastClipboard === expected;
                }, expected, {timeout: 5000, polling: 100}).then(() => true, () => false);
                const last = await page.evaluate(() => window.__lastClipboard ?? null);
                return {ok: arrived, detail: arrived ? `${expected.length} characters in ${Date.now() - started} ms` : `the clipboard has ${last === null ? 'no read' : last.length + ' characters'} after ${Date.now() - started} ms; ${events.join(' | ') || 'the button did nothing visible'}`};
            };
            const first = await copy('Copy page as markdown', readFileSync(new URL('../../docs/examples/query.md', import.meta.url), 'utf8'));
            check('"Copy page as markdown" copies the file of docs/', first.ok, first.detail);
            // The labels change back after two seconds. The second click waits for that, so that a render of the buttons
            // cannot fall between its press and its release.
            const reverted = await page.getByRole('button', {name: 'Copy page as markdown'}).waitFor({timeout: 5000}).then(() => true, () => false);
            check('"Copied" changes back to "Copy page as markdown"', reverted);
            const second = await copy('Copy migration prompt', block);
            check('"Copy migration prompt" copies the block of the prompt', second.ok, second.detail);
            // The section on the compat entry of the home page has the button "Copy prompt" (#3867).
            await page.goto(base + '/', {waitUntil: 'load'});
            const home = await copy('Copy prompt', block);
            check('home page: "Copy prompt" of the compat section copies the block of the prompt', home.ok && await page.locator('[data-home-section="compat"] [data-home-copy-prompt]').count() === 1, home.detail);
            await context.close();
        }
    });

    // The home page (#1120).
    await runGroup('20 The home page', async () => {
        {
            const html = await (await fetch(base + '/')).text();
            check('home page: the first paint is the SVG of the server renderer', /<svg[^>]*data-map-jr-ssr/.test(html));
            // The page has the committed file whole (app/assets/home-first-paint.html, written by `pnpm first-paint`): the build needs no network.
            const committed = readFileSync(new URL('../app/assets/home-first-paint.html', import.meta.url), 'utf8');
            check('home page: the first paint is the committed file of app/assets', html.includes(committed), `${committed.length} bytes`);
            // The section on the compat entry shows the change of the imports, and the import of the CSS file is deleted (#3863).
            const diff = (/data-home-compat-diff[^>]*>([\s\S]*?)<\/pre>/.exec(html)?.[1] ?? '').replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
            check('home page: the compat section deletes the import of the CSS file of MapLibre GL JS', diff.includes("- import 'maplibre-gl/dist/maplibre-gl.css';") && diff.includes("+ import {Map} from '@map-jr/map-jr-gl/maplibre-compat';"), diff.slice(0, 200));
            // The owner's request of #3867: the page does not count the characters of the SVG templates of the road shields.
            check('home page: no mention of the number of characters of a shield template', !/number of characters/i.test(html));
        }
    });
    await runGroup('21 home page', async () => {
        if (withMap) {
            const {page, problems, close} = await open('/');
            const started = Date.now();
            const idle = await page.locator('[data-home-map][data-map-state="idle"]').waitFor({timeout: 90000}).then(() => true, () => false);
            check('home page: the map reaches idle', idle, idle ? `${Date.now() - started} ms after the load event` : await page.locator('[data-home-map]').getAttribute('data-map-state'));
            check('home page: the map has a canvas', await page.locator('[data-home-map] canvas').count() > 0);
            // The figure of the size shows the figure of docs/status.json (`pnpm status` computes it from the built files), and the page
            // measures nothing: the page script and the worker file of the main entry, in KB (gzip).
            const status = JSON.parse(readFileSync(new URL('../../docs/status.json', import.meta.url), 'utf8'));
            const expected = (status.sizes.find(row => row.file.startsWith('Page script and worker file of `@map-jr/map-jr-gl`')).bytes / 1024).toFixed(1);
            const shown = await page.locator('[data-home-size]').textContent();
            check('home page: the figure of the size shows the page script and the worker file of docs/status.json in KB', shown === expected, `${shown} shown, ${expected} in docs/status.json`);
            // "N× smaller": the download of MapLibre GL JS divided by that of Map Jr. GL, to one decimal, from docs/status.json.
            const mainRow = status.sizes.find(row => row.file.startsWith('Page script and worker file of `@map-jr/map-jr-gl`'));
            const smaller = (mainRow.maplibreBytes / mainRow.bytes).toFixed(1) + '× smaller';
            check('home page: the figure "smaller" is the download of MapLibre GL JS divided by that of the library', (await page.locator('[data-home-smaller]').textContent()) === smaller, `${await page.locator('[data-home-smaller]').textContent()}, expected ${smaller}`);
            const fetched = await page.evaluate(() => performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname));
            check('home page: no development file of the library is fetched', !fetched.some(path => /\.dev\.js$|mistakes/.test(path)), fetched.filter(path => /\.dev\.js$|mistakes/.test(path)).join(' '));

            // The wheel over the map scrolls the page and does not zoom the map (`cooperativeGestures`).
            const zoomBefore = await page.evaluate(() => document.querySelector('[data-home-map]').__homeMap.state.get().view.zoom);
            const stage = await page.locator('[data-home-map]').boundingBox();
            await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2);
            await page.mouse.wheel(0, 600);
            const scrolled = await page.waitForFunction(() => scrollY > 100, null, {timeout: 5000}).then(() => true, () => false);
            check('home page: the wheel over the map scrolls the page', scrolled);
            check('home page: the wheel over the map does not zoom the map', await page.evaluate(() => document.querySelector('[data-home-map]').__homeMap.state.get().view.zoom) === zoomBefore);
            await page.evaluate(() => scrollTo(0, 0));
            await page.waitForFunction(() => scrollY === 0);

            // The panel is one set of sections (components/home/HomeDemo.vue); `section` opens one by the text of its trigger.
            const section = async label => {
                const trigger = page.locator('[data-home-demo] [data-slot="trigger"]', {hasText: label}).first();
                if (await trigger.getAttribute('data-state') !== 'open') await trigger.click();
            };
            // A choice of the panel changes the description of the map, and the text of the description shows the change.
            await page.locator('[data-home-demo] [aria-label="Language of the names"]').click();
            await page.getByRole('option', {name: '日本語'}).click();
            const language = await page.waitForFunction(() => document.querySelector('[data-home-map]').__homeMap.description.globalState?.language === 'ja', null, {timeout: 5000}).then(() => true, () => false);
            check('home page: the choice "日本語" sets the global state `language` of the map', language);
            check('home page: the description of the panel shows the choice', (await page.locator('[data-home-code]').textContent()).includes("globalState: {language: 'ja'}"));
            // The choice "Dark" changes the map and not the page.
            const pageDark = () => page.evaluate(() => document.documentElement.classList.contains('dark'));
            const wasDark = await pageDark();
            await page.locator('[aria-label="Color scheme of the map"] [data-choice="dark"]').click();
            const mapDark = await page.waitForFunction(() => document.querySelector('[data-home-map]').__homeMap.state.get().colorScheme === 'dark', null, {timeout: 5000}).then(() => true, () => false);
            check('home page: the choice "Dark" of the panel makes the map dark and leaves the page as it was', mapDark && await pageDark() === wasDark);
            await page.locator('[aria-label="Color scheme of the map"] [data-choice="light"]').click();
            // After a use of the panel, the wheel zooms the map (the map leaves cooperative gestures).
            check('home page: after a use of the panel the map has no cooperative gestures', await page.evaluate(() => document.querySelector('[data-home-map]').__homeMap.description.cooperativeGestures !== true));
            // The panel has ten sections, and each trigger is inside the panel.
            const sections = await page.locator('[data-home-demo]').evaluate(panel => {
                const box = panel.getBoundingClientRect();
                const triggers = [...panel.querySelectorAll('[data-slot="trigger"]')].map(trigger => trigger.getBoundingClientRect());
                return {count: triggers.length, inside: triggers.every(trigger => trigger.left >= box.left - 0.5 && trigger.right <= box.right + 0.5)};
            });
            check('home page: the panel has ten sections inside it', sections.count === 10 && sections.inside, JSON.stringify(sections));
            // Flights: the switch loads the replay into a live source with the credit of adsb.lol, the code shows the sources
            // and leaves out the data, and a click on a plane moves the camera to it and then follows it.
            await section('Flights');
            await page.locator('[data-home-flights]').click();
            const flights = await page.waitForFunction(() => {
                const description = document.querySelector('[data-home-map]').__homeMap.description;
                return description.sources?.planes?.live && description.sources.planes.attribution?.includes('https://www.adsb.lol/') && description.data?.planes?.features?.length > 100 && description.interactiveLayers?.includes('flight-planes');
            }, null, {timeout: 20000}).then(() => true, () => false);
            check('home page: the switch of the section Flights sets a live source with the credit of adsb.lol and the planes of the replay', flights);
            const flightCode = await page.locator('[data-home-code]').textContent();
            check('home page: the code of the section Flights shows the sources and leaves out the data', flightCode.includes('data: {planes, focus}') && flightCode.includes('live: {glide: 1000, extrapolate: 3000, trail: {positions: 90}}') && !flightCode.includes('coordinates'));
            // A plane in the view, once the camera has reached New York: the first one that the map draws at its point.
            await page.waitForFunction(() => Math.abs(document.querySelector('[data-home-map]').__homeMap.state.get().view.zoom - 7.6) < 0.05, null, {timeout: 15000}).catch(() => {});
            const plane = await page.evaluate(async () => {
                const element = document.querySelector('[data-home-map]'), map = element.__homeMap, box = element.getBoundingClientRect();
                for (const feature of map.description.data.planes.features) {
                    const point = map.project(feature.geometry.coordinates);
                    if (point.x < 60 || point.y < 60 || point.x > box.width - 60 || point.y > box.height - 120) continue;
                    const hit = (await map.queryFeatures(point)).find(found => found.layer.id === 'flight-planes');
                    if (hit) return {x: box.left + point.x, y: box.top + point.y, id: String(hit.id)};
                }
                return null;
            });
            if (plane) await page.mouse.click(plane.x, plane.y);
            const following = plane && await page.waitForFunction(id => {
                const follow = document.querySelector('[data-home-map]').__homeMap.description.follow;
                return follow?.source === 'planes' && follow.id.split('#')[0] === id.split('#')[0] && document.querySelector('[data-home-flight-card]');
            }, plane.id, {timeout: 15000}).then(() => true, () => false);
            check('home page: a click on a plane shows its card and follows it, and the code shows the follow', following && (await page.locator('[data-home-code]').textContent()).includes("follow: {source: 'planes'"), JSON.stringify(plane));
            await page.locator('[data-home-flights]').click();
            const flightsGone = await page.waitForFunction(() => { const description = document.querySelector('[data-home-map]').__homeMap.description; return !description.sources?.planes && !description.follow && !document.querySelector('[data-home-flight-card]'); }, null, {timeout: 10000}).then(() => true, () => false);
            check('home page: the switch of the section Flights off takes the planes, the follow and the card away', flightsGone);
            // Markers: "+1,000" adds the symbol layer of the markers, which fills in over a few frames.
            await section('Markers');
            await page.locator('[data-home-add="1000"]').click();
            const layers = await page.waitForFunction(() => document.querySelector('[data-home-map]').__homeMap.description.layers?.some(layer => layer.id === 'places'), null, {timeout: 5000}).then(() => true, () => false);
            check('home page: "+1,000" of the section Markers adds the symbol layer of the markers', layers);
            const thousand = await page.waitForFunction(() => document.querySelector('[data-home-added]')?.textContent.includes('1,000'), null, {timeout: 15000}).then(() => true, () => false);
            check('home page: the markers reach the number that was added', thousand, await page.locator('[data-home-added]').textContent());
            // With "Adds a marker", a click on the map adds one more.
            await section('Click');
            await page.locator('[aria-label="What a click on the map does"] [data-choice="marker"]').click();
            const stageBox = await page.locator('[data-home-map]').boundingBox();
            await page.waitForFunction(() => document.querySelector('[data-home-map]').dataset.mapState === 'idle', null, {timeout: 60000}).catch(() => {});
            await page.mouse.click(stageBox.x + stageBox.width / 2, stageBox.y + stageBox.height / 2);
            const added = await page.waitForFunction(() => document.querySelector('[data-home-added]')?.textContent.includes('1,001'), null, {timeout: 5000}).then(() => true, () => false);
            check('home page: a click on the map with "Adds a marker" adds a marker', added, await page.locator('[data-home-added]').textContent());
            await page.locator('[aria-label="What a click on the map does"] [data-choice="popup"]').click();
            // View: the slider "Pitch" sets the pitch of the map (the key End sets its highest value, 85).
            await section('View');
            await page.locator('[data-home-slider="pitch"] [role="slider"]').focus();
            await page.keyboard.press('End');
            const pitched = await page.waitForFunction(() => Math.round(document.querySelector('[data-home-map]').__homeMap.state.get().view.pitch) === 85, null, {timeout: 5000}).then(() => true, () => false);
            check('home page: the slider "Pitch" sets the pitch of the map', pitched);
            // A place of "Fly to" is a flight, also when it is far: on the way the map is between the two places. The flight
            // starts after `preload: true` has waited up to 2 s for tiles and lasts 5 s. The samples run until the map has
            // stopped at Tokyo, for at most 30 s. In software WebGL on a busy machine a frame can take longer than the whole
            // flight, and then the view changes once, at the end (#4018); the map is "moving" for the time of the flight all
            // the same, and a jump or an ease of 500 ms is not. So the flight shows in a view between the places, or in
            // 4.5 s of `moving` when the samples show fewer than 3 places (rounded to degrees).
            // A hover over a place requests the tiles of its view before the click (`map.preload`, #4582). Crossing the chip of
            // Cairo, which first changes the names to their own script, requests nothing of Cairo: its tiles come with that change.
            const hovered = [];
            const listen = request => hovered.push(request.url());
            page.on('request', listen);
            await page.locator('[data-home-demo] [data-place="Cairo"]').hover();
            await page.locator('[data-home-demo] [data-place="Tokyo"]').hover();
            const requested = async pattern => { for (let waited = 0; waited < 30000; waited += 250) { if (hovered.some(url => pattern.test(url))) return true; await page.waitForTimeout(250); } return false; };
            const tokyoTiles = await requested(/\/14\/1455[0-6]\/645[0-3]\.pbf/);
            page.off('request', listen);
            check('home page: a hover over a place of "Fly to" requests the tiles of its view before the click', tokyoTiles, `${hovered.length} requests`);
            check('home page: a hover over a place that first changes the scene requests no tile of that place', !hovered.some(url => /\/1[0-4]\/240[0-9]\/16[45][0-9]\.pbf/.test(url)), `${hovered.length} requests`);
            await page.locator('[data-home-demo] [data-place="Tokyo"]').click();
            const flying = await page.evaluate(() => new Promise(done => {
                const map = document.querySelector('[data-home-map]').__homeMap;
                const start = map.state.get().view.center[0], seen = [];
                let from = 0, took = 0;
                const began = performance.now();
                const timer = setInterval(() => {
                    const {moving, view} = map.state.get(), x = view.center[0];
                    seen.push(Math.round(x));
                    if (moving && !from) from = performance.now();
                    const arrived = Math.abs(x - 139.77) < 1 && !moving && from;
                    if (arrived || performance.now() - began > 30000) {
                        clearInterval(timer);
                        took = from ? performance.now() - from : 0;
                        done({between: seen.some(each => Math.abs(each - start) > 1 && Math.abs(each - 139.77) > 1), views: new Set(seen).size, took, seen: [...new Set(seen)].join(' ')});
                    }
                }, 50);
            }));
            check('home page: "Fly to" Tokyo flies and does not jump', flying.between || flying.views < 3 && flying.took >= 4500, `${flying.seen}, ${flying.views} places, moving for ${Math.round(flying.took)} ms`);
            check('home page: the camera of "Fly to" is a flight', await page.locator('[data-home-map]').getAttribute('data-camera') === 'fly');
            // A click shows a popup with the features and the elevation at the point. "Hillshade and contours" goes to the
            // Matterhorn in the style Elevation, which has elevation tiles.
            await page.locator('[data-home-demo] [data-place="Matterhorn"]').click();
            await homeStopped(page);
            await page.mouse.click(stageBox.x + stageBox.width / 2, stageBox.y + stageBox.height / 2);
            const answered = await page.locator('[data-home-answer]').getByText('queryElevation').waitFor({timeout: 15000}).then(() => true, () => false);
            check('home page: a click shows a popup with the features and the elevation at the point', answered && /queryElevation: -?[\d,]+ m/.test(await page.locator('[data-home-answer]').textContent()), answered ? await page.locator('[data-home-answer]').textContent() : 'no popup');
            // A second click keeps the first answer until the new one is there: the text "Asking the map…" does not flash.
            await page.evaluate(() => {
                window.__homeFlash = false;
                new MutationObserver(() => { if (document.querySelector('[data-home-answer]')?.textContent.includes('Asking the map')) window.__homeFlash = true; }).observe(document.body, {childList: true, subtree: true, characterData: true});
            });
            await page.mouse.click(stageBox.x + stageBox.width / 2 + 40, stageBox.y + stageBox.height / 2 + 20);
            await page.waitForTimeout(1500);
            check('home page: a second click keeps the popup open', await page.locator('[data-home-answer]').count() === 1);
            check('home page: a second click does not make the text of the popup flash', !await page.evaluate(() => window.__homeFlash));
            await page.keyboard.press('Escape');
            // The section Worker names the renderer, and its button blocks the page and then says so.
            await section('Worker');
            const renderer = await page.locator('[data-home-renderer]').getAttribute('data-renderer');
            check('home page: the section Worker names the renderer of the map', renderer === 'worker' || renderer === 'main', renderer ?? '');
            const framesAt = async () => Number(await page.locator('[data-home-frames]').getAttribute('data-home-frames'));
            const firstFrames = await framesAt();
            // Wait for the counter to change (up to 15 s) instead of a fixed time, because a loaded machine draws few frames.
            let lastFrames = firstFrames;
            for (const start = Date.now(); lastFrames <= firstFrames && Date.now() - start < 15000;) {
                await page.waitForTimeout(100);
                lastFrames = await framesAt();
            }
            check('home page: the bar of the section Worker counts the frames of the page', lastFrames > firstFrames, `${firstFrames} -> ${lastFrames} (waited up to 15 s for the counter to change)`);
            await page.locator('[data-home-block]').click();
            const blockedText = await page.getByText('The page was busy for 2 seconds').waitFor({timeout: 15000}).then(() => true, () => false);
            check('home page: the button of the section Worker blocks the page and reports it', blockedText);
            // The view "Server render" loads the server renderer only when it is chosen, and shows the SVG as an image.
            check('home page: the server renderer is not fetched before the view "Server render"', !fetched.some(path => /map-jr-gl-server/.test(path)), fetched.filter(path => /server/.test(path)).join(' '));
            // The buildings layer of the panel, at Midtown Manhattan (Elevation Zero, where the layer applies).
            await page.locator('[data-home-style]').click();
            await page.getByRole('option').filter({hasText: 'Streets and 3D buildings'}).click();
            await section('Buildings');
            await page.getByRole('button', {name: 'Go to Midtown Manhattan'}).click();
            // The map stops first (the flight, the turn of the section Worker), so that the view, and with it the scene of the
            // cache, stays.
            await homeStopped(page);
            await section('Server render');
            const choose = view => page.locator(`[data-home-stage] [data-choice="${view}"]`).click();
            const tunedBox = page.getByRole('checkbox', {name: 'Settings of the style'});
            await choose('server');
            const rendered = await page.locator('[data-home-server][data-render="done"] [data-home-server-svg]').waitFor({timeout: 60000}).then(() => true, () => false);
            check('home page: the view "Server render" shows the SVG as an image of a blob URL', rendered && (await page.locator('[data-home-server-svg]').getAttribute('src')).startsWith('blob:'));
            check('home page: the view "Server render" says that buildings are flat', (await page.locator('[data-home-server] p').textContent()).includes('buildings flat'));
            // The checkbox "Settings of the style" renders with the settings of the style for the first view, and links to /ssr.
            const plainSrc = await page.locator('[data-home-server-svg]').getAttribute('src');
            await tunedBox.click();
            const tuned = await page.waitForFunction(previous => {
                const image = document.querySelector('[data-home-server][data-render="done"] [data-home-server-svg]');
                return !!image && image.getAttribute('src') !== previous;
            }, plainSrc, {timeout: 60000}).then(() => true, () => false);
            check('home page: the settings of the style render again and link to /ssr', tuned && await page.locator('[data-home-server] a[href="/ssr"]').count() === 1);
            // The two renders of the scene are in a cache: a switch back shows the first one at once.
            await tunedBox.click();
            const again = await page.evaluate(() => ({render: document.querySelector('[data-home-server]').dataset.render, src: document.querySelector('[data-home-server-svg]')?.getAttribute('src')}));
            check('home page: the server render comes from the cache when the checkbox goes back', again.render === 'done' && again.src === plainSrc, JSON.stringify(again));
            // Quick switches, also while a render runs, end in a drawn render: the hidden stage is never measured (E1670).
            for (let round = 0; round < 4; round++) {
                await choose('live');
                await choose('server');
                if (round === 1) await tunedBox.click();
            }
            const switched = await page.locator('[data-home-server][data-render="done"] [data-home-server-svg]').waitFor({timeout: 60000}).then(() => 'done', async () => page.locator('[data-home-server] p').textContent());
            check('home page: quick switches between "Live map" and "Server render" end in a drawn render', switched === 'done', switched);
            await choose('live');
            check('home page: the choice "Live map" hides the server render', !await page.locator('[data-home-server]').isVisible());
            // The sections Server render and Worker are not open at once, because the section Worker needs the live map:
            // opening Worker closes Server render and shows the live map, and opening Server render closes Worker.
            const trigger = label => page.locator('[data-home-demo] [data-slot="trigger"]', {hasText: label}).first();
            await choose('server');
            await section('Worker');
            await page.waitForTimeout(300);
            const apart = {server: await page.locator('[data-home-server]').isVisible(), serverSection: await trigger('Server render').getAttribute('data-state')};
            check('home page: opening the section Worker closes Server render and shows the live map', !apart.server && apart.serverSection !== 'open', JSON.stringify(apart));
            await section('Server render');
            await page.waitForTimeout(300);
            check('home page: opening the section Server render closes Worker', await trigger('Worker').getAttribute('data-state') !== 'open');
            // Equal Earth is the whole world in the stage, also at the width of a phone.
            await page.locator('[aria-label="Projection"] [data-choice="equal-earth"]').click();
            const earth = await page.waitForFunction(() => (document.querySelector('[data-home-code]')?.textContent ?? '').includes('equal-earth'), null, {timeout: 5000}).then(() => page.locator('[data-home-code]').textContent(), () => '');
            const earthZoom = Number(earth.match(/zoom: (-?[\d.]+)/)?.[1]);
            const stageWidth = await page.locator('[data-home-map]').evaluate(element => element.getBoundingClientRect().width);
            check('home page: the zoom of Equal Earth shows the whole width of the stage', 512 * 2 ** earthZoom <= stageWidth, `zoom ${earthZoom}, world ${Math.round(512 * 2 ** earthZoom)} px, stage ${Math.round(stageWidth)} px`);
            // The section of the styles: a picture of the style elevation-zero in each scheme.
            await page.locator('[data-home-style-previews]').scrollIntoViewIfNeeded();
            const previews = await page.waitForFunction(() => {
                const images = [...document.querySelectorAll('[data-home-style-previews] img')];
                return images.length === 2 && images.every(image => image.complete && image.naturalWidth > 0) && images.length;
            }, null, {timeout: 15000}).then(handle => handle.jsonValue(), () => 0);
            check('home page: the section of the styles shows 2 pictures of the style', previews === 2, String(previews));
            check('home page: the section of the styles hides the toggle of the scheme at 1440 px', !await page.locator('[data-home-style-toggle]').isVisible());
            check('home page: no failed request and no error', problems.length === 0, problems.join(' | '));
            await close();
        }
        {
            // On a phone the section of the styles shows one picture and a toggle over it that switches it to dark (#3866).
            // The dark picture is fetched only when it is chosen.
            const {page, close} = await open('/', {width: 375, height: 812});
            const previews = page.locator('[data-home-style-previews]');
            await previews.scrollIntoViewIfNeeded();
            const shown = () => previews.locator('img').evaluateAll(images => images.filter(image => image.getClientRects().length > 0 && image.complete && image.naturalWidth > 0).map(image => image.getAttribute('src').replace(/^.*\//, '')));
            const pressed = async scheme => await previews.locator(`[data-home-style-toggle] [data-choice="${scheme}"]`).getAttribute('aria-pressed') === 'true';
            await until(async () => (await shown()).length === 1);
            const light = await shown();
            check('home page at 375 px: the section of the styles shows one picture, the light one', light.length === 1 && light[0].endsWith('-light.svg'), light.join(', '));
            const toggle = previews.locator('[data-home-style-toggle]');
            const toggleBox = await toggle.boundingBox();
            const imageBox = await previews.locator('figure[data-scheme="light"] img').boundingBox();
            check('home page at 375 px: the toggle of the scheme is over the picture', !!toggleBox && !!imageBox && toggleBox.x >= imageBox.x && toggleBox.y >= imageBox.y && toggleBox.x + toggleBox.width <= imageBox.x + imageBox.width && toggleBox.y + toggleBox.height <= imageBox.y + imageBox.height, JSON.stringify({toggleBox, imageBox}));
            check('home page at 375 px: the toggle has a name and "light" is pressed', await toggle.getByRole('group', {name: 'Color scheme of the image'}).count() === 1 && await pressed('light') && !await pressed('dark'));
            const fetched = await page.evaluate(() => performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname).filter(path => path.startsWith('/home/style-')));
            check('home page at 375 px: the dark picture is not fetched before it is chosen', !fetched.some(path => path.endsWith('-dark.svg')), fetched.join(', '));
            await toggle.getByRole('button', {name: 'dark'}).click();
            await until(async () => (await shown()).some(name => name.endsWith('-dark.svg')));
            const dark = await shown();
            check('home page at 375 px: "dark" shows the dark picture in place of the light one', dark.length === 1 && dark[0].endsWith('-dark.svg') && await pressed('dark') && !await pressed('light'), dark.join(', '));
            await toggle.getByRole('button', {name: 'light'}).click();
            await until(async () => (await shown())[0]?.endsWith('-light.svg'));
            const back = await shown();
            check('home page at 375 px: "light" switches back', back.length === 1 && back[0].endsWith('-light.svg') && await pressed('light'), back.join(', '));
            await close();
        }
        // The sections below the map share one scale (#3867), at each width: one size for the titles of the sections, one for
        // the titles of the cards and the points, at most three for the other paragraphs (the lead, the text and the note),
        // and no paragraph wider than 38 em (about 75 characters). The figures (.home-figure-number) and the mono text
        // (.figure-text) are left out.
        for (const width of [375, 768, 1440]) {
            const {page, close} = await open('/', {width, height: 900});
            const scale = await page.evaluate(() => {
                const sections = [...document.querySelectorAll('[data-home-section]')];
                const of = selector => sections.flatMap(section => [...section.querySelectorAll(selector)]).filter(element => element.getClientRects().length > 0);
                const sizes = elements => [...new Set(elements.map(element => getComputedStyle(element).fontSize))];
                const paragraphs = of('p, .home-text').filter(element => !element.matches('.home-figure-number, .figure-text'));
                const wide = paragraphs.filter(element => element.getBoundingClientRect().width > 38 * parseFloat(getComputedStyle(element).fontSize) + 1).map(element => `"${element.textContent.trim().slice(0, 30)}" ${Math.round(element.getBoundingClientRect().width)} px`);
                return {sections: sections.length, titles: sizes(of('h2')), headings: sizes(of('h3, .home-heading')), paragraphs: sizes(paragraphs), wide};
            });
            check(`home page at ${width} px: the titles of the ${scale.sections} sections have one size`, scale.sections >= 6 && scale.titles.length === 1, scale.titles.join(', '));
            check(`home page at ${width} px: the titles of the cards and the points have one size`, scale.headings.length === 1, scale.headings.join(', '));
            check(`home page at ${width} px: the paragraphs of the sections have at most three sizes`, scale.paragraphs.length <= 3, scale.paragraphs.join(', '));
            check(`home page at ${width} px: no paragraph of a section is wider than 38 em`, scale.wide.length === 0, scale.wide.join(' | '));
            await close();
        }
    });
    await runGroup('22 home page at', async () => {
        if (withMap) {
            // The first paint has the scale and the center of the live map at every size of the window (#1393). The labels of places in
            // the SVG (the page without JavaScript) are where the places of the idle map are: every label has the same horizontal
            // distance (within 3 px) to its place, so the scale and the center agree, and most labels have the same vertical
            // distance to their place, which is the offset of the label from the dot. (A label of two lines has another offset.)
            // The first paint is one inline SVG of 2560 by 1600 at every size (#3704): it is centered on the stage at 1:1, and the stage crops it.
            for (const [width, height] of [[390, 844], [768, 1024], [1024, 768], [1440, 900], [2560, 1440]]) {
                const plain = await browser.newContext({viewport: {width, height}, javaScriptEnabled: false});
                const first = await plain.newPage();
                await first.goto(base + '/');
                const painted = await first.evaluate(() => {
                    const stage = document.querySelector('[data-home-map]').getBoundingClientRect();
                    const svg = document.querySelector('[data-home-first] svg[data-map-jr-ssr]')?.getBoundingClientRect();
                    if (!svg) return {wrong: 'no SVG'};
                    // The center of the SVG and the center of the stage agree within half a pixel, and the SVG has its own size.
                    const off = [svg.x + svg.width / 2 - (stage.x + stage.width / 2), svg.y + svg.height / 2 - (stage.y + stage.height / 2)];
                    return {size: [svg.width, svg.height], off, stage: [stage.width, stage.height], left: stage.left, labels: Object.fromEntries([...document.querySelectorAll('svg text')].map(label => {
                        const box = label.getBoundingClientRect();
                        return [label.textContent.trim(), [box.x + box.width / 2, box.y + box.height / 2]];
                    }))};
                });
                check(`home page at ${width} px: the first paint is the inline picture of 2560 by 1600, centered at 1:1 and larger than the stage`, !painted.wrong && painted.size[0] === 2560 && painted.size[1] === 1600 && painted.off.every(value => Math.abs(value) <= 0.5) && 2560 >= painted.stage[0] && 1600 >= painted.stage[1],
                    painted.wrong ?? `SVG ${painted.size.join(' x ')}, center off by ${painted.off.map(value => value.toFixed(1)).join(', ')}, stage ${painted.stage.map(Math.round).join(' x ')}`);
                await plain.close();
                const {page, close} = await open('/', {width, height});
                await page.locator('[data-home-map][data-map-state="idle"]').waitFor({timeout: 90000}).catch(() => {});
                const live = await page.evaluate(async () => {
                    const map = document.querySelector('[data-home-map]').__homeMap;
                    const places = {};
                    for (const feature of await map.queryFeatures()) {
                        const name = feature.properties?.['name:en'] ?? feature.properties?.name;
                        if (name && feature.geometry.type === 'Point' && String(feature.layer?.id ?? feature.layer).startsWith('place_') && !places[name]) places[name] = map.project(feature.geometry.coordinates);
                    }
                    return places;
                });
                const matches = Object.keys(live).filter(name => painted.labels?.[name]).map(name => ({name, dx: painted.labels[name][0] - painted.left - live[name].x, dy: painted.labels[name][1] - live[name].y}));
                const dys = matches.map(match => match.dy).sort((x, y) => x - y);
                const median = dys[Math.floor(dys.length / 2)];
                const wide = matches.filter(match => Math.abs(match.dx) > 3);
                const same = matches.filter(match => Math.abs(match.dy - median) <= 3).length;
                // The labels are places of the window, and the map gives places of the stage, which starts beside the panel from 1024 px (`painted.left`).
                // On a phone the stage is 44% of the height of the window and shows fewer places.
                check(`home page at ${width} px: the places of the first paint are where the idle map has them`, matches.length >= (width < 640 ? 4 : 6) && wide.length === 0 && same >= matches.length * 0.7,
                    `${matches.length} places, ${wide.length} off by more than 3 px across (${wide.map(match => `${match.name} ${match.dx.toFixed(1)}`).join(', ')}), ${same} with the usual offset of ${median?.toFixed(1)} px down`);
                await close();
            }
        }
    });
    await runGroup('23 group', async () => {
        if (withMap) {
            // The swap from the first paint to the map (#1416): a log of every animation frame from the start of the page to idle. The first
            // paint covers the live canvas and the live controls while it shows (it is later in the document and has a higher z-index
            // than the child of the stage that holds them), and when it is gone the map has drawn its first view (`idle`).
            const log = `(() => {
                window.__frames = [];
                const tick = () => {
                    const stage = document.querySelector('[data-home-map]');
                    if (stage) {
                        const child = element => { let node = element; while (node && node.parentElement !== stage) node = node.parentElement; return node; };
                        const first = stage.querySelector('[data-home-first]');
                        const live = [...stage.querySelectorAll('canvas, .map-jr-ctrl, .maplibregl-ctrl')].map(element => child(element)).filter(Boolean);
                        const z = element => Number.parseInt(getComputedStyle(element).zIndex) || 0;
                        const order = (a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING;
                        // The place of each control: in the first paint while it shows, and in the live map after it.
                        const rects = {};
                        for (const name of ['zoom-in', 'zoom-out', 'compass', 'scale', 'attrib']) {
                            const within = first ?? stage;
                            const found = [...within.querySelectorAll('.map-jr-ctrl-' + name)].find(element => element.getClientRects().length > 0 && (first || !element.closest('[data-home-first]')));
                            const box = found?.getBoundingClientRect();
                            if (box) rects[name] = [box.x, box.y, box.width, box.height];
                        }
                        // The scheme of the page and of the first paint: the picture and its controls have both schemes, and the class "dark"
                        // on <html> selects one. A dark background (of the picture) and light text (of a control) is "dark", the reverse is
                        // "light", and the two together in another way is "mixed". The browser can draw a frame while it still parses the
                        // HTML of the first paint, before its controls layer (#1516): that frame is "parsing" and shows only the picture.
                        const light = color => { const [r, g, b] = color.match(/[\\d.]+/g).map(Number); return 0.2126 * r + 0.7152 * g + 0.0722 * b > 128; };
                        const ground = first?.querySelector('svg[data-map-jr-ssr] [data-layer="background"] rect'), control = first?.querySelector('.map-jr-ssr-layer .map-jr-ctrl-zoom-in');
                        const scheme = ground && control ? (light(getComputedStyle(ground).fill) ? (light(getComputedStyle(control).color) ? 'mixed' : 'light') : (light(getComputedStyle(control).color) ? 'dark' : 'mixed')) : '';
                        window.__frames.push({first: !!first, state: stage.dataset.mapState, live: live.length, rects, page: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
                            paint: first ? scheme || (!control && document.readyState === 'loading' ? 'parsing' : 'none') : '',
                            uncovered: first ? live.filter(element => element !== first && !(z(first) > z(element) || (z(first) === z(element) && order(first, element)))).length : 0});
                        if (stage.dataset.mapState === 'idle' && window.__frames.length > 5 && !first) { window.__frames.done = true; return; }
                    }
                    requestAnimationFrame(tick);
                };
                requestAnimationFrame(tick);
            })()`;
            // The first paint has the scheme of the page (#1422): the color mode of the site sets the class `dark` on <html> in the head, from
            // the stored choice or else from `prefers-color-scheme`. `stored` is the choice in localStorage, and `system` the media query.
            const stores = value => `try { localStorage.setItem('nuxt-color-mode', '${value}'); } catch {}`;
            const cases = [
                ...['light', 'dark'].flatMap(scheme => [[390, 844], [1024, 768], [1440, 900], [2560, 1440]].map(([width, height]) => ({scheme, width, height, system: scheme, expect: scheme}))),
                {scheme: 'dark', width: 1024, height: 768, system: 'light', stored: 'dark', expect: 'dark'},
                {scheme: 'light', width: 1024, height: 768, system: 'dark', stored: 'light', expect: 'light'},
            ];
            for (const {width, height, system, stored, expect} of cases) {
                const {page, close} = await open('/', {width, height, scheme: system, init: (stored ? stores(stored) + ';' : '') + log});
                await page.waitForFunction(() => window.__frames?.done, null, {timeout: 90000}).catch(() => {});
                const frames = await page.evaluate(() => window.__frames ?? []);
                const label = `home page at ${width} px in ${expect}${stored ? ` (stored, system ${system})` : ''}`;
                // Every frame with the first paint has the scheme of the page, and the page has the expected scheme from the first frame.
                const wrongScheme = frames.filter(frame => frame.page !== expect || (frame.first && frame.paint !== expect && frame.paint !== 'parsing'));
                check(`${label}: the first paint has the colors of the page in every frame`, frames.length > 5 && wrongScheme.length === 0,
                    `${frames.length} frames, ${wrongScheme.length} wrong (${[...new Set(wrongScheme.map(frame => `page ${frame.page}, paint ${frame.paint}`))].join('; ')})`);
                // The first paint is part of the HTML and has both schemes (#3630, #3704), so the page fetches no picture file for it.
                const fetchedPictures = (await page.evaluate(() => performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname))).filter(path => path.startsWith('/home-first-paint'));
                check(`${label}: it fetches no picture file for the first paint`, fetchedPictures.length === 0, fetchedPictures.join(' ') || 'none');
                const live = frames.filter(frame => frame.live > 0).length;
                const uncovered = frames.filter(frame => frame.first && frame.uncovered > 0).length;
                const bare = frames.filter(frame => !frame.first && frame.state !== 'idle').length;
                const swap = frames.findIndex(frame => !frame.first);
                // The controls are at the same places before and after the swap (the last frame with the first paint, and the first without it).
                const before = frames[swap - 1]?.rects ?? {}, after = frames[swap]?.rects ?? {};
                const names = ['zoom-in', 'zoom-out', 'compass', 'scale', 'attrib'];
                const moved = names.filter(name => !before[name] || !after[name] || before[name].some((value, index) => Math.abs(value - after[name][index]) > 2));
                check(`${label}: the controls of the first paint are where the live controls are after the swap`, swap > 0 && moved.length === 0,
                    moved.length ? moved.map(name => `${name} ${JSON.stringify(before[name]?.map(Math.round))} -> ${JSON.stringify(after[name]?.map(Math.round))}`).join('; ') : `${names.length} controls within 2 px`);
                check(`${label}: the first paint covers the live map and its controls in every frame, and the map is idle when it goes`, frames.length > 5 && live > 0 && swap > 0 && uncovered === 0 && bare === 0,
                    `${frames.length} frames, ${live} with the live map, ${uncovered} where it shows through the first paint, ${bare} without the first paint and not idle, swap in frame ${swap}`);
                await close();
            }
        }
    });
    await runGroup('24 home page', async () => {
        if (withMap) {
            // A reader who prefers reduced motion gets a cut.
            const {page, close} = await open('/', {reducedMotion: 'reduce'});
            await page.locator('[data-home-map][data-map-state="idle"]').waitFor({timeout: 90000}).catch(() => {});
            await page.locator('[data-home-demo] [data-place="Tokyo"]').click();
            const flight = await page.waitForFunction(() => document.querySelector('[data-home-map]').dataset.camera || false, null, {timeout: 15000}).then(handle => handle.jsonValue(), () => '');
            check('home page: reduced motion makes a cut and no flight', flight === 'cut', flight);
            // With reduced motion, "+1,000" of the section Markers adds all the markers at once, not over 2.5 s.
            await page.locator('[data-home-demo] [data-slot="trigger"]', {hasText: 'Markers'}).first().click();
            await page.locator('[data-home-add="1000"]').click();
            const atOnce = await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(document.querySelector('[data-home-added]').textContent)))));
            check('home page: reduced motion adds the markers at once', atOnce.includes('1,000'), atOnce);
            await close();
        }
    });
    await runGroup('25 home page without WebGL 2', async () => {
        {
            // Without WebGL 2 the SVG stays, and the text and the sections of the page work.
            const init = `const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return type === 'webgl2' ? null : get.call(this, type, ...rest); };`;
            const {page, close} = await open('/', {init});
            await page.waitForFunction(() => document.querySelector('[data-home-map]')?.dataset.mapState === 'error' || document.querySelector('.map-jr-unavailable'), null, {timeout: 30000}).catch(() => {});
            check('home page without WebGL 2: the SVG of the first paint stays', await page.locator('svg[data-map-jr-ssr]').count() > 0);
            check('home page without WebGL 2: the page still shows its text', await page.locator('h1').first().isVisible() && await page.getByRole('link', {name: 'Get started'}).first().isVisible());
            await page.evaluate(() => document.querySelector('[data-home-section="features"]').scrollIntoView({block: 'start'}));
            check('home page without WebGL 2: a section still scrolls into view', await page.getByRole('heading', {name: 'What you can build'}).isVisible());
            await close();
        }
    });
    await runGroup('26 home page at 390 px', async () => {
        if (withMap) {
            const {page, problems, close} = await open('/', {width: 390, height: 844});
            const idle = await page.locator('[data-home-map][data-map-state="idle"]').waitFor({timeout: 90000}).then(() => true, () => false);
            check('home page at 390 px: the map reaches idle', idle);
            // On a phone the map stays at the top of the window while the panel scrolls, so a choice and the map show together.
            await page.locator('[data-home-demo] [data-choice="globe"]').scrollIntoViewIfNeeded();
            await page.evaluate(() => document.querySelector('[data-home-demo] [data-choice="globe"]').scrollIntoView({block: 'end'}));
            await page.waitForTimeout(300);
            // The map is 44svh high, so the edges can fall between pixels: each comparison allows 1 px.
            const together = await page.evaluate(() => {
                const map = document.querySelector('[data-home-map]').getBoundingClientRect(), choice = document.querySelector('[data-home-demo] [data-choice="globe"]').getBoundingClientRect();
                const header = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
                const hit = document.elementFromPoint(choice.x + choice.width / 2, choice.y + choice.height / 2);
                return {map: Math.min(map.bottom, innerHeight) - Math.max(map.top, header), choice: choice.top >= map.bottom - 1 && choice.bottom <= innerHeight + 1 && !!hit?.closest('[data-choice="globe"]')};
            });
            check('home page at 390 px: a choice of the panel and at least 200 px of the map are in the window together', together.choice && together.map >= 200, JSON.stringify(together));
            const wide = await overflow(page);
            check('home page at 390 px: no horizontal scroll', wide <= 0, String(wide));
            // The chips of "Fly to" wrap inside the panel.
            const chips = await page.locator('[data-home-demo] [role="group"][aria-label="Places"]').evaluate(list => {
                const box = list.closest('[data-home-demo]').getBoundingClientRect();
                const rects = [...list.querySelectorAll('[data-place]')].map(chip => chip.getBoundingClientRect());
                return {count: rects.length, inside: rects.every(chip => chip.left >= box.left - 0.5 && chip.right <= box.right + 0.5)};
            });
            check('home page at 390 px: the six places of "Fly to" are inside the panel', chips.count === 6 && chips.inside, JSON.stringify(chips));
            check('home page at 390 px: no failed request and no error', problems.length === 0, problems.join(' | '));
            await close();
        }
    });

    // The section /styles, written from the other repositories at build (build/styles.ts, #1129). /styles has a demo:
    // one map with the settings of the chosen style, and the address keeps the choices (#1523, #5039).
    await runGroup('27 The section /styles', async () => {
        {
            const {page, close} = await open('/styles');
            const links = await page.locator('main a[href^="/styles"]').evaluateAll(list => list.map(link => link.getAttribute('href')));
            check('/styles links /styles/editing, /styles/spec and each style on the map', ['/styles?style=elevation', '/styles?style=openfreemap-liberty', '/styles/editing', '/styles/spec'].every(href => links.includes(href)), links.join(' '));
            check('/styles links no page of a style', !links.some(href => /^\/styles\/(?!editing$|spec$)/.test(href)), links.join(' '));
            for (const path of ['/styles/editing', '/styles/spec']) {
                await page.goto(base + path);
                check(`${path} has a heading and text`, await page.locator('h1').count() === 1 && (await page.locator('main').innerText()).length > 400);
            }
            await close();
            check('the build writes no page for a style', !existsSync(new URL('../.output/public/styles/elevation', import.meta.url)));
            const gone = (await fetch(base + '/styles/elevation', {redirect: 'manual'})).status;
            check('/styles/elevation answers 404 (no page and no redirect for a style)', gone === 404, String(gone));

            // The links of the messages of the production files (`E63 https://map-jr.org/e/63`, src/tiles/requests.ts) go to the
            // anchor of the message on /reference/messages (#2476). The redirect is the rule of public/_redirects.
            for (const code of ['63', '1163']) {
                const response = await fetch(`${base}/e/${code}`, {redirect: 'manual'});
                const location = response.headers.get('location');
                check(`/e/${code} redirects to /reference/messages#e${code}`, response.status === 302 && location === `/reference/messages#e${code}`, `${response.status} ${location}`);
            }
            const messages = await (await fetch(base + '/reference/messages')).text();
            check('/reference/messages has the anchor e63 that /e/63 targets', messages.includes('id="e63"'));

            for (const [width, height] of [[1440, 900], [390, 844]]) {
                const at = `/styles at ${width} px`;
                const styles = await open('/styles', {width, height});
                const {page} = styles;
                await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {origin: base});
                const map = page.locator('[data-style-demo] [data-map-state]');
                const maps = await map.count();
                check(`${at}: one map`, maps === 1, String(maps));
                check(`${at}: the address stays as it is until a choice`, new URL(page.url()).search === '', page.url());
                const cards = await page.locator('[data-style-button] img').evaluateAll(images => images.map(image => image.getAttribute('src')));
                const missing = [];
                for (const src of cards) if (!(await fetch(base + src)).ok) missing.push(src);
                check(`${at}: a card with an image for each of the six styles`, cards.length === 6 && !missing.length, `${cards.length} cards, missing: ${missing.join(' ')}`);
                // (A map whose style changes twice before its first `load` can stay without `idle`: #5124.)
                if (withMap) await page.locator('[data-style-demo] [data-map-state="idle"]').waitFor({timeout: 60000}).catch(() => {});
                // Elevation is the first style, which /styles shows without a query. Each setting reaches the map, the
                // code and the address.
                const setting = name => page.locator(`[data-style-settings] [data-setting="${name}"]`);
                await setting('color-scheme').locator('[data-choice="dark"]').click();
                await setting('contours').locator('button').click();
                await setting('elevation-unit').locator('[data-choice="m"]').click();
                await page.waitForURL(/elevation-unit=m/, {waitUntil: 'commit'});
                const query = Object.fromEntries(new URL(page.url()).searchParams);
                check(`${at}: the address keeps the settings`, query.style === 'elevation' && query.scheme === 'dark' && query.contours === 'false' && query['elevation-unit'] === 'm', JSON.stringify(query));
                check(`${at}: the map has the settings`, await map.getAttribute('data-color-scheme') === 'dark' && await map.getAttribute('data-global-state') === '{"elevation-unit":"m","contours":false}',
                    `${await map.getAttribute('data-color-scheme')} ${await map.getAttribute('data-global-state')}`);
                await page.locator('[data-style-code] [data-code-variant="main"]').click();
                const code = page.locator('[data-style-code] pre');
                const main = await code.innerText();
                check(`${at}: the code has the settings`, main.includes("style: 'https://styles.map-jr.org/1/elevation.json'") && main.includes("colorScheme: 'dark'") && main.includes("globalState: {'elevation-unit': 'm', contours: false}"), main);
                await page.locator('[data-style-code] [data-code-variant="vue"]').click();
                const vue = await code.innerText();
                check(`${at}: the variant Vue of the code has the settings`, vue.includes('color-scheme="dark"') && vue.includes(`:global-state="{'elevation-unit': 'm', contours: false}"`), vue);
                await page.locator('[data-copy-code]').click();
                // The copy ends after the click: the page says when.
                const said = await page.locator('[data-style-demo] [role="status"]', {hasText: 'The code was copied.'}).waitFor({state: 'attached', timeout: 5000}).then(() => true, () => false);
                check(`${at}: a live status says that the code was copied`, said);
                const copied = await page.evaluate(() => navigator.clipboard.readText());
                check(`${at}: the copy button copies the code`, copied.includes("import {MapJr} from '@map-jr/map-jr-gl/vue';") && copied.includes('color-scheme="dark"'), copied);
                // The controls are those of the properties that the style reads.
                await page.locator('[data-style-button="elevation-satellite"]').click();
                check(`${at}: Elevation Satellite has the settings of its images and no contour lines`, await setting('imagery').count() === 1 && await setting('overlay').count() === 1 && await setting('contours').count() === 0);
                await page.locator('[data-style-button="openfreemap-liberty"]').click();
                await page.waitForURL(/style=openfreemap-liberty/, {waitUntil: 'commit'});
                check(`${at}: the address has only the style for a style without settings`, new URL(page.url()).search === '?style=openfreemap-liberty', page.url());
                check(`${at}: openfreemap-liberty has no control of the global state`, await page.locator('[data-style-settings] [data-setting]').count() === 0);
                const wide = await overflow(page);
                check(`${at}: no horizontal scroll`, wide <= 0, String(wide));
                if (withMap) {
                    const idle = await page.locator('[data-style-demo] [data-map-state="idle"][data-style="openfreemap-liberty"]').waitFor({timeout: 90000}).then(() => true, () => false);
                    check(`${at}: the map of the chosen style reaches idle`, idle);
                    check(`${at}: no failed request and no error`, styles.problems.length === 0, styles.problems.join(' | '));
                }
                await styles.close();
            }

            // A link opens the view that it names.
            {
                const path = '/styles?style=elevation-satellite&scheme=dark&imagery=night';
                const {page, close} = await open(path);
                const map = page.locator('[data-style-demo] [data-map-state]');
                await page.locator('[data-style-demo] [data-style="elevation-satellite"]').waitFor({timeout: 10000}).catch(() => {});
                const shown = [new URL(page.url()).pathname + new URL(page.url()).search, await map.getAttribute('data-style'), await map.getAttribute('data-color-scheme'), await map.getAttribute('data-global-state')].join(' ');
                check(`${path} opens the demo with these settings`, shown === `${path} elevation-satellite dark {"imagery":"night"}`, shown);
                // A link of the table shows the style on the map, and the page scrolls to the map.
                await page.locator('main table a[href="/styles?style=elevation-atlas"]').click();
                await page.locator('[data-style-demo] [data-style="elevation-atlas"]').waitFor({timeout: 10000}).catch(() => {});
                await page.waitForFunction(() => { const top = document.querySelector('[data-style-demo]').getBoundingClientRect().top; return top >= 0 && top < 200; }, undefined, {timeout: 5000}).catch(() => {});
                const top = await page.locator('[data-style-demo]').evaluate(demo => demo.getBoundingClientRect().top);
                check('/styles: a link of the table shows the style on the map', await map.getAttribute('data-style') === 'elevation-atlas' && top >= 0 && top < 200, `${await map.getAttribute('data-style')}, the demo is at ${top} px`);
                await close();
            }
        }
    });

    // /ssr: after a place is picked, the live map shows the place that the page shows as chosen, also a place that the map
    // showed before the visitor moved it (#3607). The style is a background only, from this check, so that the map needs
    // no other host.
    await runGroup('28 /ssr: the map follows the place', async () => {
        const context = await browser.newContext({viewport: {width: 1440, height: 1000}});
        await context.route('https://styles.map-jr.org/1/elevation-zero.json', route => route.fulfill({contentType: 'application/json',
            body: JSON.stringify({version: 8, sources: {}, layers: [{id: 'background', type: 'background', paint: {'background-color': '#ddd'}}]})}));
        const page = await context.newPage();
        try {
            await page.goto(base + '/ssr', {waitUntil: 'load'});
            // The view of the live map, from the component `MapJr` in the tree of Vue that starts at the vnode of the element of
            // the app (a production build of Vue has no other handle).
            const mapView = () => page.evaluate(() => {
                const find = vnode => {
                    if (!vnode || typeof vnode !== 'object') return undefined;
                    if (vnode.component) return vnode.component.type?.name === 'MapJr' ? vnode.component : find(vnode.component.subTree);
                    if (vnode.suspense) return find(vnode.suspense.activeBranch);
                    if (Array.isArray(vnode.children)) for (const child of vnode.children) { const found = find(child); if (found) return found; }
                    return undefined;
                };
                const view = find(document.querySelector('#__nuxt')?._vnode)?.exposed?.state?.get?.().view;
                return view ? {lng: view.center[0], lat: view.center[1], zoom: view.zoom} : null;
            });
            const pick = label => page.locator(`[role=group][aria-label=Places] button[title^="${label},"]`).click();
            const at = (view, [lng, lat], zoom) => !!view && Math.abs(view.lng - lng) < 1e-4 && Math.abs(view.lat - lat) < 1e-4 && Math.abs(view.zoom - zoom) < 1e-3;
            const paris = [[2.3488, 48.8534], 15], manhattan = [[-74.0065, 40.7085], 14.3];
            await until(async () => at(await mapView(), ...manhattan), 30000);
            check('/ssr: the live map starts at Manhattan', at(await mapView(), ...manhattan), JSON.stringify(await mapView()));
            await pick('Paris');
            await until(async () => at(await mapView(), ...paris));
            check('/ssr: a pick of Paris moves the map', at(await mapView(), ...paris), JSON.stringify(await mapView()));
            const box = await page.locator('canvas').first().boundingBox();
            await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
            await page.mouse.down();
            for (let step = 1; step <= 10; step++) await page.mouse.move(box.x + box.width / 2 - 30 * step, box.y + box.height / 2 + 10 * step);
            await page.mouse.up();
            await until(async () => !at(await mapView(), ...paris));
            // The render follows the map 0.5 s after it stops.
            await page.waitForTimeout(1000);
            for (const [label, place] of [['Paris', paris], ['Manhattan', manhattan]]) {
                await pick(label);
                await until(async () => at(await mapView(), ...place));
                check(`/ssr: after a drag, a pick of ${label} (shown before) moves the map there`, at(await mapView(), ...place), JSON.stringify(await mapView()));
            }
        } finally {
            await context.close();
        }
    });

    // /ssr: the setting `precision` of the render (#3712). With 2, the preview is smaller after gzip, its fills have whole path
    // numbers under a transform of scale 2 (points on a grid of 2 px), each form of the code has `precision: 2`, and a
    // reload of the address keeps it. The style is a grid of GeoJSON blocks at Manhattan, so that the page needs no other host.
    await runGroup('28 /ssr: precision', async () => {
        const features = [];
        for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) {
            const x = -74.03 + i * 0.0025, y = 40.69 + j * 0.002;
            features.push({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[x, y], [x + 0.0013 + i % 3 * 1e-4, y + 3e-4], [x + 0.0011, y + 0.0014 + j % 5 * 1e-4], [x + 2e-4, y + 0.0011], [x, y]]]}});
        }
        const context = await browser.newContext({viewport: {width: 1440, height: 1000}});
        await context.route('https://styles.map-jr.org/1/elevation-zero.json', route => route.fulfill({contentType: 'application/json', body: JSON.stringify({
            version: 8, sources: {blocks: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
            layers: [{id: 'background', type: 'background', paint: {'background-color': '#ddd'}}, {id: 'blocks', type: 'fill', source: 'blocks', paint: {'fill-color': '#c66'}}],
        })}));
        const page = await context.newPage();
        try {
            // The preview of the first view: the bytes of its SVG after gzip, the scales of the transforms of its fills, and
            // whether every number of their paths is whole.
            const preview = () => page.evaluate(async () => {
                const doc = document.querySelector('iframe[title^="The first view"]')?.srcdoc ?? '';
                const svg = doc.match(/<svg[\s\S]*<\/svg>/)?.[0] ?? '';
                const gzip = svg ? (await new Response(new Blob([svg]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()).byteLength : 0;
                const group = doc.match(/<g data-layer="blocks">[\s\S]*?<\/g><\/g>/)?.[0] ?? '';
                const scales = [...new Set([...group.matchAll(/matrix\(([^ ]+) 0 0 ([^ ]+) /g)].map(match => `${match[1]},${match[2]}`))];
                const numbers = [...group.matchAll(/ d="([^"]*)"/g)].flatMap(match => match[1].match(/-?[\d.]+/g) ?? []);
                return {gzip, scales, paths: numbers.length, whole: numbers.every(number => /^-?\d+$/.test(number))};
            });
            const radio = step => page.locator('[role=radiogroup][aria-label^="Precision"] [role=radio]').filter({hasText: `${step} px`});
            await page.goto(base + '/ssr', {waitUntil: 'load'});
            await until(async () => (await preview()).scales.join() === '1,1', 30000);
            const before = await preview();
            check('/ssr: the preview has the fills of the style at precision 1', before.paths > 0 && before.scales.join() === '1,1', JSON.stringify({...before, paths: before.paths}));
            await radio(2).click();
            await until(async () => (await preview()).scales.join() === '2,2', 30000);
            const after = await preview();
            check('/ssr: precision 2 makes the preview smaller after gzip', after.gzip > 0 && after.gzip < before.gzip, `${before.gzip} B → ${after.gzip} B`);
            check('/ssr: precision 2 puts the points of the preview on a grid of 2 px', after.paths > 0 && after.whole && after.scales.join() === '2,2', JSON.stringify(after));
            await page.getByRole('button', {name: 'Get the code'}).click();
            for (const form of ['Vue', 'Server']) {
                await page.getByRole('dialog').getByRole('button', {name: form, exact: true}).click();
                const code = await page.getByRole('dialog').locator('pre').textContent();
                check(`/ssr: the ${form} code has precision: 2`, /\n {2}precision: 2,\n/.test(code), code.slice(0, 300));
            }
            await page.keyboard.press('Escape');
            await until(async () => new URL(page.url()).hash.includes('precision=2'));
            const address = page.url();
            await page.goto('about:blank');
            await page.goto(address, {waitUntil: 'load'});
            await until(async () => await radio(2).getAttribute('aria-checked') === 'true' && (await preview()).scales.join() === '2,2', 30000);
            check('/ssr: a reload of the address keeps precision 2', await radio(2).getAttribute('aria-checked') === 'true' && (await preview()).scales.join() === '2,2', `${address} ${JSON.stringify(await preview())}`);
        } finally {
            await context.close();
        }
    });

    // /ssr: the field "Precision" of a fill layer (#3714). A style has two fill layers, "near" and "far", with the same blocks.
    // With 2 in "near", the paths of that layer are whole under a transform of scale 2, and those of "far" stay whole under
    // a transform of scale 1. The code of the style form has `"precision": 2` for "near" only.
    await runGroup('28 /ssr: precision of a layer', async () => {
        const features = [];
        for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) {
            const x = -74.03 + i * 0.0025, y = 40.69 + j * 0.002;
            features.push({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[x, y], [x + 0.0013 + i % 3 * 1e-4, y + 3e-4], [x + 0.0011, y + 0.0014 + j % 5 * 1e-4], [x + 2e-4, y + 0.0011], [x, y]]]}});
        }
        const context = await browser.newContext({viewport: {width: 1440, height: 1000}});
        await context.route('https://styles.map-jr.org/1/elevation-zero.json', route => route.fulfill({contentType: 'application/json', body: JSON.stringify({
            version: 8, sources: {blocks: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
            layers: [{id: 'background', type: 'background', paint: {'background-color': '#ddd'}}, {id: 'near', type: 'fill', source: 'blocks', paint: {'fill-color': '#c66'}}, {id: 'far', type: 'fill', source: 'blocks', paint: {'fill-color': '#66c', 'fill-translate': [3, 3]}}],
        })}));
        const page = await context.newPage();
        try {
            const scales = id => page.evaluate(layer => {
                const doc = document.querySelector('iframe[title^="The first view"]')?.srcdoc ?? '';
                const group = doc.match(new RegExp(`<g data-layer="${layer}">[\\s\\S]*?</g></g>`))?.[0] ?? '';
                const numbers = [...group.matchAll(/ d="([^"]*)"/g)].flatMap(match => match[1].match(/-?[\d.]+/g) ?? []);
                return {scales: [...new Set([...group.matchAll(/matrix\(([^ ]+) 0 0 ([^ ]+) /g)].map(match => `${match[1]},${match[2]}`))].join(), whole: numbers.length > 0 && numbers.every(number => /^-?\d+$/.test(number))};
            }, id);
            await page.goto(base + '/ssr', {waitUntil: 'load'});
            await until(async () => (await scales('near')).scales === '1,1', 30000);
            const row = page.locator('button[aria-expanded]').filter({hasText: 'near'}).first();
            await until(async () => /\d B|KB/.test(await row.textContent()), 30000);
            await row.click();
            const field = page.locator('label').filter({hasText: 'Precision (px)'}).locator('input');
            // The page measures the sizes of the other precisions after the first render, and its fields draw again then.
            await until(async () => !(await page.locator('[role=radiogroup][aria-label^="Precision"]').textContent()).includes('…'), 60000);
            await field.fill('2');
            await field.press('Enter');
            await until(async () => (await scales('near')).scales === '2,2', 30000);
            const near = await scales('near'), far = await scales('far');
            check('/ssr: precision 2 of one layer gives its paths a grid of 2 px', near.scales === '2,2' && near.whole, JSON.stringify(near));
            check('/ssr: the other layer keeps the step of 1 px', far.scales === '1,1' && far.whole, JSON.stringify(far));
            await page.getByRole('button', {name: 'Get the code'}).click();
            await page.getByRole('dialog').getByRole('button', {name: 'Style', exact: true}).click();
            const code = await page.getByRole('dialog').locator('pre').textContent();
            check('/ssr: the code of the style has precision: 2 for "near" only', /"near"[\s\S]*"precision": 2/.test(code) && !/"far"/.test(code), code.slice(0, 300));
        } finally {
            await context.close();
        }
    });

    // /ssr: a stage of 2560 by 1600 gets the suggestion of precision 2 with the bytes that it saves (#3717); a stage of 800 by
    // 500 gets none. Apply sets precision 2: its radio is checked and the address has it.
    await runGroup('28 /ssr: suggested precision', async () => {
        const features = [];
        for (let i = 0; i < 100; i++) for (let j = 0; j < 62; j++) {
            // A block of 24 points with a pseudo-random outline of about 14 px, so that the numbers of the path do not repeat.
            const x = -74.062 + i * 0.0014, y = 40.676 + j * 0.0013, ring = [];
            for (let k = 0; k < 24; k++) {
                const radius = 0.0006 + ((i * 7 + j * 13 + k * 31) % 17) * 2e-5, angle = k / 24 * 2 * Math.PI;
                ring.push([x + radius * Math.cos(angle) * 1.3, y + radius * Math.sin(angle)]);
            }
            features.push({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[...ring, ring[0]]]}});
        }
        const context = await browser.newContext({viewport: {width: 1440, height: 1000}});
        await context.route('https://styles.map-jr.org/1/elevation-zero.json', route => route.fulfill({contentType: 'application/json', body: JSON.stringify({
            version: 8, sources: {blocks: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
            layers: [{id: 'background', type: 'background', paint: {'background-color': '#ddd'}}, {id: 'blocks', type: 'fill', source: 'blocks', paint: {'fill-color': '#c66'}}],
        })}));
        const page = await context.newPage();
        try {
            const item = page.locator('li').filter({hasText: /^Precision: 2 px/});
            const radio = step => page.locator('[role=radiogroup][aria-label^="Precision"] [role=radio]').filter({hasText: `${step} px`});
            await page.goto(base + '/ssr#size=2560x1600', {waitUntil: 'load'});
            await until(async () => await item.count() > 0, 60000);
            const text = await item.count() ? await item.first().textContent() : '';
            const sizes = text.match(/([\d.]+) (B|KB|MB) instead of ([\d.]+) (B|KB|MB)/);
            check('/ssr: a stage of 2560 by 1600 suggests precision 2 with the bytes that it saves', !!sizes, text);
            check('/ssr: the radio of precision 2 has the mark "Suggested"', await radio(2).getByText('Suggested').count() === 1);
            await item.getByRole('button', {name: 'Apply'}).click();
            await until(async () => await radio(2).getAttribute('aria-checked') === 'true');
            check('/ssr: Apply of the suggestion sets precision 2', await radio(2).getAttribute('aria-checked') === 'true');
            await until(async () => new URL(page.url()).hash.includes('precision=2'));
            check('/ssr: the address has precision=2 after Apply', new URL(page.url()).hash.includes('precision=2'), page.url());
            await page.goto('about:blank');
            await page.goto(base + '/ssr', {waitUntil: 'load'});
            await until(async () => await radio(2).locator('span').nth(1).textContent().then(value => /\d/.test(value)), 60000);
            await new Promise(done => setTimeout(done, 1500));
            check('/ssr: a stage of 800 by 500 suggests no precision', await item.count() === 0);
        } finally {
            await context.close();
        }
    });

    // The home page while its map loads (#4120): the requests to other hosts (the style, the tiles) wait until the check lets
    // them go. The controls of the panel are disabled and the stage has the sign of loading while `data-map-state` is
    // "loading", and the controls work when it is "idle". The panel keeps its place: its box has the same size in both states.
    await runGroup('30 home page: the loading state', async () => {
        if (!withMap) return;
        for (const [width, height] of [[1440, 900], [390, 844]]) {
            for (const scheme of ['light', 'dark']) {
                const name = `home page ${width} ${scheme}`;
                let release;
                const gate = new Promise(resolve => { release = resolve; });
                const {page, close} = await open('/', {width, height, scheme, before: page => page.route(url => !url.href.startsWith(base) && !url.protocol.startsWith('data'), async route => { await gate; await route.continue().catch(() => {}); })});
                try {
                    await page.locator('[data-home-demo]').waitFor();
                    // `data-map-state` is "loading" until the map is idle; wait for the page to be hydrated (the sign shows).
                    await page.locator('[data-home-loading]').waitFor({timeout: 30000}).catch(() => {});
                    const read = () => page.evaluate(() => {
                        const panel = document.querySelector('[data-home-demo]');
                        const controls = [...panel.querySelectorAll('[data-home-fields] button, [data-home-fields] input')].filter(element => element.closest('[data-home-code]') === null && !element.closest('[data-home-tuned-info]'));
                        const box = panel.getBoundingClientRect();
                        return {
                            state: document.querySelector('[data-home-map]').getAttribute('data-map-state'),
                            sign: document.querySelector('[data-home-loading]')?.getBoundingClientRect().width > 0,
                            // The controls that the demo itself disables (a choice that does not apply) are counted as they are, so that this compares
                            // only the buttons of the tabs and of the first demo.
                            enabled: controls.filter(element => !element.matches(':disabled')).length,
                            total: controls.length,
                            height: Math.round(box.height),
                            waiting: document.querySelector('[data-home-waiting]').textContent.trim(),
                            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                        };
                    });
                    const before = await read();
                    check(`${name}: while the map loads, the state is "loading" and the stage has the sign of loading`, before.state === 'loading' && before.sign, JSON.stringify(before));
                    check(`${name}: while the map loads, every control of the panel is disabled and a line says why`, before.total > 10 && before.enabled === 0 && /loading/.test(before.waiting), `${before.enabled} of ${before.total} enabled, "${before.waiting}"`);
                    if (screenshots) await page.screenshot({path: `${screenshots}-loading-${scheme}-${width}.png`});
                    release();
                    const idle = await page.locator('[data-home-map][data-map-state="idle"]').waitFor({timeout: 90000}).then(() => true, () => false);
                    check(`${name}: the map reaches idle after the requests are let go`, idle);
                    await page.waitForTimeout(300);
                    const after = await read();
                    check(`${name}: when the map is idle, the sign has gone and the controls are enabled`, after.state === 'idle' && !after.sign && after.enabled > 10 && after.waiting === '', JSON.stringify(after));
                    check(`${name}: the panel keeps its height when the map has loaded`, after.height === before.height, `${before.height} px while loading, ${after.height} px after`);
                    check(`${name}: the page does not overflow sideways in either state`, before.overflow <= 0 && after.overflow <= 0, `${before.overflow}, ${after.overflow}`);
                    if (screenshots) await page.screenshot({path: `${screenshots}-loaded-${scheme}-${width}.png`});
                } finally {
                    release();
                    await close();
                }
            }
        }
    });

    await runGroup('29 screenshots', async () => {
        if (screenshots) {
            for (const [name, path] of [['home', '/'], ['docs', docsPage]]) {
                for (const scheme of ['light', 'dark']) {
                    for (const width of [1440, 390]) {
                        const {page, close} = await open(path, {width, height: width === 390 ? 844 : 900, scheme});
                        if (path === '/') await page.locator('[data-home-map][data-map-state="idle"]').waitFor({timeout: 90000}).catch(() => {});
                        await page.waitForTimeout(500);
                        const file = `${screenshots}-${name}-${scheme}-${width}.png`;
                        await page.screenshot({path: file, fullPage: path === '/'});
                        console.log('screenshot', file);
                        await close();
                    }
                }
            }
        }
    });
} finally {
    await browser.close();
    server.close();
}
console.log(`${groupsRun} groups of checks ran`);
console.log(failures ? `${failures} failed` : 'all passed');
process.exit(failures ? 1 : 0);
