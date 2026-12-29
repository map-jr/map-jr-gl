// Builds a small Next.js application (test/next-fixture/, the React adapter) and a small SvelteKit application
// (test/sveltekit-fixture/, the Svelte attachment), renders the page of each on the server and loads the map in a browser (#701).
// The page of test/vite-fixture/ runs in the development server of Vite, which changes the files that it serves (#5321).
// webpack builds test/webpack-fixture/ (both entries), and a call that it cannot follow in a built file fails that build (#5473).
//   node test/frameworks.mjs [next] [sveltekit] [vite] [webpack]   (after pnpm build; needs the network for npm)
// Like test/nuxt.mjs, it installs the package from the tarball that `pnpm pack` writes, and it builds the application in a
// folder outside the repository, so that the application finds only the packages that it installs.
// The packages of Next.js, Svelte and their tools are installed in that folder only. They are no dependency of the package.
import {execFileSync, spawn} from 'node:child_process';
import {cpSync, mkdtempSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {launch} from './launch.mjs';
import {npmInstall} from './npm-install.mjs';

const root = path.resolve(import.meta.dirname, '..'), work = mkdtempSync(path.join(tmpdir(), 'map-jr-gl-frameworks-'));
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${detail}`); if (!ok) failed++; };
const run = (cmd, args, cwd, env = process.env) => execFileSync(cmd, args, {cwd, env, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', timeout: 480000});
const freePort = () => new Promise(resolve => { const s = createServer().listen(0, '127.0.0.1', () => { const {port} = s.address(); s.close(() => resolve(port)); }); });

const apps = {
    next: {
        packages: ['next@^16', 'react@^19', 'react-dom@^19'],
        build: ['npx', ['next', 'build']],
        start: port => ['npx', ['next', 'start', '--port', String(port), '--hostname', '127.0.0.1']],
        server: {className: 'map-jr-react', name: 'MapJr in Next.js'},
    },
    sveltekit: {
        packages: ['@sveltejs/kit@^2', '@sveltejs/adapter-node@^5', '@sveltejs/vite-plugin-svelte@^6', 'svelte@^5', 'vite@^7'],
        build: ['npx', ['vite', 'build']],
        start: port => ['node', ['build/index.js'], {PORT: String(port), HOST: '127.0.0.1'}],
        // The action runs in the browser only, so the server renders the element and the text "waiting".
        server: {className: 'id="frame"', name: '{@attach mapJr} in SvelteKit'},
    },
    vite: {
        packages: ['vite@^8.4'],
        start: port => ['npx', ['vite', '--port', String(port), '--strictPort', '--host', '127.0.0.1']],
        name: 'addProjection() in the development server of Vite',
    },
    webpack: {
        packages: ['webpack@^5.114', 'webpack-cli@^6'],
        build: ['npx', ['webpack']],
        start: port => ['node', ['serve.mjs', String(port)]],
        name: 'a page built with webpack',
    },
};

run('pnpm', ['pack', '--pack-destination', work], root);
const tarball = path.join(work, readdirSync(work).find(f => f.endsWith('.tgz')));
let browser;
try {
    browser = await launch();
    for (const key of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(apps)) {
        const def = apps[key];
        if (!def) throw new Error(`frameworks.mjs: unknown application "${key}". Use next, sveltekit, vite or webpack.`);
        const app = path.join(work, key);
        cpSync(path.join(root, `test/${key}-fixture`), app, {recursive: true});
        writeFileSync(path.join(app, '.npmrc'), 'fund=false\naudit=false\n');
        await npmInstall([...def.packages, tarball], app);
        if (def.build) run(def.build[0], def.build[1], app);
        const port = await freePort(), [cmd, args, env] = def.start(port);
        const child = spawn(cmd, args, {cwd: app, env: {...process.env, ...env}, stdio: ['ignore', 'pipe', 'pipe']});
        let log = '';
        for (const s of [child.stdout, child.stderr]) s.on('data', d => { log += d; });
        const origin = `http://127.0.0.1:${port}`, name = def.server?.name ?? def.name;
        try {
            let text = '';
            for (let i = 0; i < 120; i++) {
                text = await fetch(origin + '/').then(r => r.ok ? r.text() : '', () => '');
                if (text) break;
                await new Promise(r => setTimeout(r, 500));
            }
            if (def.server) check(`${def.server.name}: the server render has the element and the text "waiting"`, text.includes(def.server.className) && text.includes('waiting'), text.slice(0, 200) || log.slice(-500));
            const page = await browser.newPage(), errors = [];
            page.on('pageerror', e => errors.push(e.message));
            page.on('console', m => { if (/hydrat|mismatch/i.test(m.text()) && /warn|error/.test(m.type())) errors.push(m.text().split('\n')[0]); });
            await page.goto(origin + '/');
            await page.waitForFunction(() => document.getElementById('state')?.textContent === 'loaded', null, {timeout: 60000}).catch(() => {});
            const seen = await page.evaluate(() => ({loaded: document.getElementById('state')?.textContent, canvas: !!document.querySelector('#frame canvas, #map canvas')}));
            check(`${name}: the map loads and draws a canvas`, seen.loaded === 'loaded' && seen.canvas, JSON.stringify(seen));
            const drawn = await page.waitForFunction(() => document.getElementById('dots')?.textContent === '1', null, {timeout: 20000}).then(() => true, () => false);
            check(`${name}: the map draws the point of data (#5089, #5321)`, drawn);
            check(`${name}: no error and no hydration warning`, errors.length === 0, errors.join(' | '));
            await page.close();
        } finally { child.kill(); }
    }
} catch (error) {
    check('frameworks', false, String(error.stack ?? error).slice(-1500));
} finally {
    await browser?.close();
    rmSync(work, {recursive: true, force: true});
}
console.log(failed ? `${failed} FAILED` : 'ALL PASSED');
process.exit(failed ? 1 : 0);
