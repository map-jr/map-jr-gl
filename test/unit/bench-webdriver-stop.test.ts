// test/bench/webdriver.mjs against a WebDriver server that stops answering, or that ends the session, while the
// benchmark page runs. Safari on the macOS runner did both (#3926): the script then waited 16 minutes and named no
// scenario. It must end within its limit, name the status line of the page, and write `<name>-failed.txt`.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer, type ServerResponse} from 'node:http';
import {mkdtempSync, readFileSync, existsSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const STATUS = 'Running 7 of 21, run 1 of 1: Pitch 85 with sky: MapLibre GL JS';

/** A fake WebDriver server: the page answers twice, and then the third question gets `then`. */
function fakeDriver(then: 'hang' | 'end' | 'empty') {
    let polls = 0;
    const hung: ServerResponse[] = [];
    const server = createServer((req, res) => {
        const send = (value: unknown, code = 200) => { res.writeHead(code, {'content-type': 'application/json'}); res.end(JSON.stringify({value})); };
        if (req.method === 'POST' && req.url === '/session') return send({sessionId: 's1', capabilities: {browserName: 'Safari', browserVersion: '27.2'}});
        if (req.url?.endsWith('/execute/async')) return send({page: {}, worker: {}});
        if (req.url?.endsWith('/execute/sync')) {
            // ('empty': the page says that it has finished, and its table has only the header row.)
            if (then === 'empty') {
                let body = '';
                req.on('data', d => { body += d; });
                req.on('end', () => { const {script} = JSON.parse(body); send(/status/.test(script) ? {error: null, done: true, status: 'Done'} : /benchResults/.test(script) ? [] : /#results tr/.test(script) ? [['Scenario', 'Library', 'Measure']] : 'env'); });
                return;
            }
            if (++polls <= 2) return send({error: null, done: false, status: STATUS});
            if (then === 'end') return send({error: 'invalid session id', message: 'invalid session id'}, 404);
            hung.push(res);
            return;
        }
        send(null);
    });
    return {server, end: () => { for (const r of hung) r.destroy(); server.close(); }};
}

async function runBench(then: 'hang' | 'end' | 'empty') {
    const {server, end} = fakeDriver(then);
    await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
    const port = (server.address() as {port: number}).port;
    const out = mkdtempSync(path.join(tmpdir(), 'bench-webdriver-'));
    const t0 = Date.now();
    const child = spawn(process.execPath, ['test/bench/webdriver.mjs', out], {
        env: {...process.env, WD_URL: `http://127.0.0.1:${port}`, WD_NAME: 'fake', WD_TIMEOUT_S: '2', BENCH_URL: 'http://127.0.0.1:1/bench/', GITHUB_ACTIONS: ''},
        stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    child.stdout.on('data', d => { stdout += d; });
    // (Without the limit of a command, the script waits 5 minutes for each answer: the test stops it after 30 s.)
    const kill = setTimeout(() => child.kill('SIGKILL'), 30000);
    const code = await new Promise<number | null>(r => child.on('exit', c => r(c)));
    clearTimeout(kill);
    end();
    const read = (f: string) => existsSync(path.join(out, f)) ? readFileSync(path.join(out, f), 'utf8') : '';
    const r = {code, seconds: (Date.now() - t0) / 1000, md: read('fake.md'), failed: read('fake-failed.txt'), json: read('fake.json'), stdout};
    rmSync(out, {recursive: true, force: true});
    return r;
}

test('a browser that stops answering: the run ends within its limit and names the scenario', async () => {
    const r = await runBench('hang');
    assert.equal(r.code, 1, r.stdout);
    assert.ok(r.seconds < 25, `the run took ${r.seconds} s`);
    assert.match(r.failed, new RegExp(`Safari stopped answering during "${STATUS}"`));
    assert.match(r.md, new RegExp(`The benchmark did not finish: Safari stopped answering during "${STATUS}"`));
    assert.match(r.md, /no answer in 2 s/);
    assert.match(JSON.parse(r.json).stopped, /Pitch 85 with sky: MapLibre GL JS/);
});

test('a browser that ends the session: the run names the scenario', async () => {
    const r = await runBench('end');
    assert.equal(r.code, 1, r.stdout);
    assert.match(r.failed, new RegExp(`Safari ended the session during "${STATUS}"`));
});

test('a page whose table has only the header row is no result: the run fails', async () => {
    const r = await runBench('empty');
    assert.equal(r.code, 1, r.stdout);
    assert.match(r.failed, /no benchmark results/);
    assert.match(r.md, /\(no benchmark results\)/);
    assert.doesNotMatch(r.md, /^\| Scenario/m);
});
