// Runs the deopt cases in JavaScriptCore, the engine of Safari (#3481): `pnpm test:jsc`.
//   node test/unit/jsc/run.mjs [<case> ...]   runs the cases of this folder (or those named, such as `build-tile`)
// Each case is a copy of a `test/unit/*-deopt.test.ts` for the `jsc` shell of macOS. esbuild bundles it with the web
// APIs of `shim.js`, and the shell runs it. A case prints a line `JSC {name, compiles, reoptimizations}` for each
// function that it checks, and `JSC-FAIL <text>` for a failed assertion. A function fails when JavaScriptCore did not
// compile it with an optimizing tier (the case is too short to test it) or threw that code away after speculation
// failures (`reoptimizationRetryCount` above 0). `--verbose` also prints each speculation failure of the run
// (`--printEachOSRExit`). On a machine without the shell (Linux, Windows) the command says so and exits with 0.
import {existsSync, mkdtempSync, readdirSync, rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const JSC = process.env.JSC ?? '/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc';
// The checks that fail on `main` today, each with its issue. A check that passes while it is listed here fails the run,
// so that the fix of the issue removes its line. A closed issue marks a failure that stays because its cost is within
// the spread of the timing.
const KNOWN = {
    'build-tile buildTile': '#3480',
    'svg-parts svgParts': '#3490, closed: the cost is within the spread',
};

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..');
const args = process.argv.slice(2), verbose = args.includes('--verbose');
const named = args.filter(a => !a.startsWith('--')), unknown = args.filter(a => a.startsWith('--') && a !== '--verbose');
if (unknown.length) { console.error(`[jsc] unknown option ${unknown.join(', ')}. Usage: node test/unit/jsc/run.mjs [<case> ...] [--verbose]`); process.exit(1); }
const cases = readdirSync(here).filter(f => f.endsWith('.ts') && f !== 'hooks.ts').map(f => f.slice(0, -3)).filter(c => !named.length || named.includes(c));
if (named.some(c => !cases.includes(c))) { console.error(`[jsc] no case ${named.filter(c => !cases.includes(c)).join(', ')} in ${path.relative(root, here)}.`); process.exit(1); }
if (!existsSync(JSC)) {
    console.log(`[jsc] skipped: this machine has no jsc shell at ${JSC} (it is part of macOS; the variable JSC names another).`);
    process.exit(0);
}

// Prints the speculation failures of a run, one line for each place and reason, with the count: the function whose
// optimized code failed and the bytecode offset of the failure, which can be in a function inlined into it.
function printExits(lines) {
    const counts = new Map();
    for (const l of lines) {
        const m = /^Speculation failure in ([^#\s]+)#\w+:\[.*?\] @ exit #\d+ \((.*), (\w+)\) with/.exec(l);
        if (m) counts.set(`${m[1]} ${m[2]} ${m[3]}`, (counts.get(`${m[1]} ${m[2]} ${m[3]}`) ?? 0) + 1);
    }
    for (const [k, n] of [...counts].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(5)}  ${k}`);
}

const out = mkdtempSync(path.join(tmpdir(), 'map-jr-jsc-'));
let failed = 0, knownFailures = 0;
try {
    for (const name of cases) {
        const file = path.join(out, name + '.mjs');
        await build({entryPoints: [path.join(here, name + '.ts')], bundle: true, format: 'esm', platform: 'neutral', target: 'es2022', inject: [path.join(here, 'shim.js')], outfile: file, logLevel: 'warning'});
        const run = spawnSync(JSC, [...verbose ? ['--printEachOSRExit=true'] : [], '-m', file], {cwd: root, encoding: 'utf8', timeout: 300_000, maxBuffer: 1 << 28});
        const lines = `${run.stdout ?? ''}\n${run.stderr ?? ''}`.split('\n');
        if (verbose) printExits(lines);
        const results = lines.filter(l => l.startsWith('JSC ')).map(l => JSON.parse(l.slice(4)));
        const fails = lines.filter(l => l.startsWith('JSC-FAIL ')).map(l => l.slice(9));
        if (run.status !== 0 || run.error || !lines.includes('JSC-DONE')) {
            fails.push(`the case stopped early (${run.error?.message ?? `status ${run.status}`}): ${lines.filter(l => l && !l.startsWith('JSC') && !/^\s|^Speculation failure/.test(l)).slice(-5).join(' / ')}`);
        }
        for (const text of fails) { failed++; console.log(`FAIL ${name}: ${text}`); }
        if (!fails.length && !results.length) console.log(`ok   ${name}: every check passed`);
        for (const r of results) {
            const key = `${name} ${r.name}`, known = KNOWN[key];
            const ok = r.compiles >= 1 && r.reoptimizations === 0;
            const what = `${r.name}: ${r.compiles} optimized compiles, ${r.reoptimizations} thrown away`;
            if (ok && known) { failed++; console.log(`FAIL ${name}: ${what}, and ${known} lists it as a known failure: remove the line "${key}" from KNOWN in ${path.relative(root, fileURLToPath(import.meta.url))}.`); }
            else if (ok) console.log(`ok   ${name}: ${what}`);
            else if (known) { knownFailures++; console.log(`known ${name}: ${what} (${known})`); }
            else {
                failed++;
                console.log(`FAIL ${name}: ${what}. ${r.compiles < 1 ? 'The case is too short for JavaScriptCore to optimize it.' : `Run \`node ${path.relative(root, fileURLToPath(import.meta.url))} ${name} --verbose\` to see each speculation failure.`}`);
            }
        }
    }
} finally { rmSync(out, {recursive: true, force: true}); }
console.log(failed ? `[jsc] ${failed} failed` : `[jsc] ${cases.length} cases passed${knownFailures ? `, with ${knownFailures} known failures` : ''}`);
process.exit(failed ? 1 : 0);
