// Runs the benchmark page on each device of a list through test/bench/webdriver.mjs, and writes one table of the key
// measures of all the devices.
//   WD_URL=https://hub-cloud.browserstack.com/wd/hub BENCH_URL=https://map-jr.org/bench BENCH_BUDGET_MIN=10 \
//   node test/bench/farm.mjs test/bench/farm-devices.json .cache/farm
//   node test/bench/farm.mjs --table .cache/farm      (writes the table again from the result files of a run)
//
// The list is JSON: {"capabilities": {…}, "devices": [{"name": "iphone14-ios18", "capabilities": {…}}, …]}. The
// capabilities of a device are merged into the shared ones (an object such as "bstack:options" is merged key by key).
// Each device runs as its own process of webdriver.mjs with WD_NAME and WD_CAPS set; every other variable (WD_URL,
// WD_USER, WD_KEY, BENCH_URL, BENCH_BUDGET_MIN, …) reaches it as it is. FARM_PARALLEL (5) is the most devices at once,
// and FARM_TIMEOUT_MIN (40) stops a device that takes longer.
// The output folder gets <name>.json and <name>.md of webdriver.mjs, <name>.log with its output, and farm.md with the
// table. This script prints only the names of the devices and how each ended: it does not print the environment or the
// capabilities, and webdriver.mjs cuts the access key out of what it writes.
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, openSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

/** The key measures: [scenario, measure, the head of the column]. */
const MEASURES = [['Load to idle', 'Load to idle', 'Load to idle'], ['Load to idle', 'First frame', 'Load: first frame'],
    ['Cold start', 'Idle', 'Cold start: idle'], ['Cold start', 'First frame', 'Cold start: first frame'],
    ['Camera', 'Static repaint: frames per second', 'Camera: static repaint fps'], ['Camera', 'Pan: frames per second', 'Camera: pan fps'],
    ['3D terrain', 'Pan: frames per second', '3D terrain: pan fps']];
const LIBRARIES = ['MapLibre GL JS', 'This library, main thread', 'This library, worker'];

/** One line of the table for the result files of one device in `dir`. */
export function row(dir, name) {
    const file = path.join(dir, `${name}.json`);
    const result = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
    const value = {};
    for (const r of result?.table ?? []) if (r.length > 3) value[`${r[0]}|${r[1]}|${r[2]}`] = r[3].match(/^[\d.]+/)?.[0];
    const gpu = (result?.env ?? '').match(/^GPU: (.*?)( · |$)/)?.[1].replace(/^ANGLE \((.*?)(, OpenGL ES [\d.]+)?\)$/, '$1') || '-';
    const cells = MEASURES.map(([s, m]) => LIBRARIES.map(l => value[`${s}|${l}|${m}`] ?? '-').join(' / '));
    const failed = !cells.some(c => /\d/.test(c));
    let error = '';
    if (failed) {
        // (The reason: the errors of the result file, the line of a browser that did not start, or the end of the log.)
        const md = existsSync(path.join(dir, `${name}.md`)) ? readFileSync(path.join(dir, `${name}.md`), 'utf8') : '';
        const log = existsSync(path.join(dir, `${name}.log`)) ? readFileSync(path.join(dir, `${name}.log`), 'utf8').trim().split('\n').at(-1) : '';
        error = result?.errors?.join('; ') || md.match(/The browser did not start: .*/)?.[0] || log || 'no result file';
    }
    return {name, device: result ? [result.device, result.os].filter(Boolean).join(', ') : '', gpu, cells, error};
}

/** The table of the devices of `names` (or of every result file in `dir`), as markdown. */
export function table(dir, names = readdirSync(dir).filter(f => f.endsWith('.md') && f !== 'farm.md').map(f => f.slice(0, -3)).sort()) {
    const rows = names.map(n => row(dir, n));
    const cut = s => s.replace(/\|/g, '\\|').replace(/\s+/g, ' ').slice(0, 300);
    return [`Each cell is MapLibre GL JS / main / worker: times in ms, frame rates in frames per second. A device with no result has its error.`, '',
        `| Device | GPU | ${MEASURES.map(m => m[2]).join(' | ')} |`, `|---|---|${MEASURES.map(() => '---|').join('')}`,
        ...rows.map(r => r.error ? `| ${r.name} | ${r.gpu} | ${cut(r.error)} |${MEASURES.slice(1).map(() => ' |').join('')}`
            : `| ${r.name} | ${r.gpu} | ${r.cells.join(' | ')} |`), ''].join('\n');
}

/** The capabilities of a device: `own` merged into `shared`, objects key by key. */
const merge = (shared, own) => Object.fromEntries([...new Set([...Object.keys(shared), ...Object.keys(own)])].map(k =>
    [k, shared[k] && own[k] && typeof shared[k] === 'object' && typeof own[k] === 'object' ? merge(shared[k], own[k]) : own[k] ?? shared[k]]));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const [first, second] = process.argv.slice(2);
    if (first === '--table') {
        if (!second) { console.error('[farm] usage: node test/bench/farm.mjs --table <folder of a run>'); process.exit(1); }
        writeFileSync(path.join(second, 'farm.md'), table(second));
        console.log(table(second));
        process.exit(0);
    }
    if (!first || !second) { console.error('[farm] usage: node test/bench/farm.mjs <list of devices.json> <output folder>'); process.exit(1); }
    const list = JSON.parse(readFileSync(first, 'utf8'));
    const names = list.devices.map(d => d.name);
    const twice = names.find((n, i) => names.indexOf(n) !== i);
    if (twice || names.some(n => !/^[\w.-]+$/.test(n ?? ''))) { console.error(`[farm] ${first}: each device needs a name of its own of letters, digits, "-", "_" and "." ("${twice ?? names.find(n => !/^[\w.-]+$/.test(n ?? ''))}").`); process.exit(1); }
    mkdirSync(second, {recursive: true});
    const parallel = Math.max(1, +(process.env.FARM_PARALLEL ?? 5)), limit = +(process.env.FARM_TIMEOUT_MIN ?? 40) * 60000, t0 = Date.now();
    const script = fileURLToPath(new URL('./webdriver.mjs', import.meta.url));
    const minutes = () => ((Date.now() - t0) / 60000).toFixed(1);
    const one = device => new Promise(resolve => {
        const log = openSync(path.join(second, `${device.name}.log`), 'w');
        const child = spawn(process.execPath, [script, second], {stdio: ['ignore', log, log],
            env: {...process.env, WD_NAME: device.name, WD_CAPS: JSON.stringify(merge(list.capabilities ?? {}, device.capabilities ?? {}))}});
        const timer = setTimeout(() => child.kill(), limit);
        console.log(`[farm] ${minutes()} min: ${device.name} started`);
        child.on('exit', code => { clearTimeout(timer); console.log(`[farm] ${minutes()} min: ${device.name} ${code === 0 ? 'done' : code === null ? `stopped after ${limit / 60000} min` : 'gave no result (see its .log and .md)'}`); resolve(); });
    });
    const queue = [...list.devices];
    await Promise.all(Array.from({length: Math.min(parallel, queue.length)}, async () => { while (queue.length) await one(queue.shift()); }));
    writeFileSync(path.join(second, 'farm.md'), table(second, names));
    console.log(table(second, names));
    console.log(`[farm] ${names.length} devices in ${minutes()} min; the table is ${path.join(second, 'farm.md')}`);
}
