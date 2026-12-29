// DIAGNOSTIC of #5797, not for a merge: repeats the area on a CI runner and prints the timeline of the watch.
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const say = s => console.log('TIME  ' + s), until = Date.now() + 13 * 60000;
say('cpu ' + readFileSync('/proc/cpuinfo', 'utf8').match(/model name.*/)?.[0] + ' x' + readFileSync('/proc/cpuinfo', 'utf8').match(/^processor/gm).length);
let shown = 0;
for (let i = 0; Date.now() < until ; i++) {
    const probe = i % 3 !== 2, t = Date.now();
    const r = spawnSync(process.execPath, ['test/interact.mjs', '.cache/shots', '--area=elevation-and-hash', '--floor=0'], {encoding: 'utf8', maxBuffer: 1e9, env: {...process.env, RENDERER: 'worker', DIAG_CHILD: '1', ...probe && {DIAG: '1'}}});
    const calls = [...r.stdout.matchAll(/ done convertToBlob (\d+)/g)].map(m => +m[1]);
    const lines = r.stdout.split('\n'), bad = lines.some(l => l.includes('E10022') || /NOTE.*E798|^FAIL.*E798/.test(l));
    say(`run ${i} probe ${probe} ${bad ? 'MOVED' : 'ok'} ${((Date.now() - t) / 1000).toFixed(1)} s convertToBlob [${calls}] load ${readFileSync('/proc/loadavg', 'utf8').slice(0, 14)}`);
    for (const l of lines) if (/^FAIL/.test(l)) say(`run ${i} ${l.slice(0, 260)}`);
    if (shown < 4 && probe && (bad || i === 0 || Math.max(0, ...calls) > 4000)) {
        if (i) shown++;
        const from = lines.findIndex(l => /check .*hash option that is removed/.test(l));
        for (const l of lines.slice(Math.max(0, from)).filter(l => l.startsWith('NOTE') || l.startsWith('    at')).slice(0, 700)) say(l);
    }
}
process.exit(0);
