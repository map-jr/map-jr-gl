// For the coordinator: the state of the checks of each open pull request, and of the last CI run on main.
//   node scripts/agents/prs.mjs           one line for each open pull request and one for main, then exits
//   node scripts/agents/prs.mjs --watch   the same lines once, and then one line each time the CI run of a head (or
//                                          the CI run of a push to main) finishes; it runs until it is stopped
// A head is green only when the latest run of the workflow `CI` for it has the jobs that a pull request runs (`checks`
// and `nuxt`; the `browser-*` jobs and `render` run in the merge queue, #3558) and each of its jobs has passed or was skipped. The summary job
// `browser` does not count (#1602), and other workflows (`Docs site`) never make a head green (#2052). A failed job of
// another workflow is named: "green, but site failed" (#5028). Of two jobs of one workflow with the same name, the newest
// one that was not skipped counts. A job of another workflow that still runs does not hold the line back.
// A line reads "#525 ci/519-browser-jobs 1a2b3c4d green", "... failed: browser-host-main", "... CI pending (3 of 6
// jobs done)" or "... CI pending (no run yet)". In --watch, a line also comes when a job of another workflow fails, and
// again when it passes after that. In --watch, a head that still has no CI run after 5 minutes gets one
// line "... CI missing": GitHub can skip the event of a pull request, and closing and opening the pull request again
// starts CI.
// A pull request that is green, has auto-merge on and has not been in the merge queue for 30 minutes since its CI run
// completed (it cannot enter the queue while the job `browser` still waits for a runner, #5911; or since auto-merge or its last drop from the queue, whichever is later) gets a line "... green with
// auto-merge on, out of the queue for 42 min: turn auto-merge off and on again": GitHub sometimes never adds such a
// pull request to the queue (#3287 waited 7 hours on 2026-12-05), and turning auto-merge off and on adds it. The line
// comes in both modes, and --watch prints it once for each head.
// --repo owner/name selects another repository; --every <seconds> sets the interval of --watch (default 60).
// It needs `gh` with access to the repository, and uses only its REST calls, so it also runs in a cloud session.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const repo = opt('--repo', 'map-jr/map-jr-gl'), every = +opt('--every', 60) * 1000, watch = argv.includes('--watch');
// Only REST (`gh api`): GraphQL, which `gh pr list` and `gh run list` use, is blocked in cloud sessions (#1404).
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
// A call that fails on the network or with a 5xx (an HTTP 502 for one call, #2870) is tried again twice, after 2 s and
// after 4 s. A 4xx (no access, not found) is not tried again. After the last try the error goes to the caller.
const transient = m => !/HTTP 4\d\d/.test(m) && /HTTP 5\d\d|timeout|timed out|connection|network|EOF|reset|unreachable|no such host|TLS/i.test(m);
const api = path => {
    for (let n = 0; ; n++) {
        try { return JSON.parse(execFileSync('gh', ['api', `repos/${repo}/${path}`], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20})); }
        catch (e) { if (n >= 2 || !transient(String(e.stderr || e.message))) throw e; sleep(2000 * (n + 1)); }
    }
};
const ok = new Set(['success', 'skipped', 'neutral']), summary = 'browser';
// The jobs that a pull request runs (#3558). The browser jobs and `render` run in the merge queue, where a pull
// request that is green here is tested again with every job.
const gates = ['checks', 'nuxt'];

/**
 * The names of the failed jobs of the workflows other than CI for a head. For each name in a workflow, the newest job
 * that was not skipped counts: a run that a label starts skips `site` and must not hide its failure. A cancelled job
 * does not count when a newer run of its workflow replaced its run: that run is not the newest one, and it was
 * cancelled or has not finished. A newer run does not hide a job that reached its limit of time in a run that failed.
 */
function failedElsewhere(sha, api) {
    const workflows = new Map(), failed = new Set();
    for (const run of api(`actions/runs?head_sha=${sha}&per_page=100`).workflow_runs ?? []) {
        if (run.path === '.github/workflows/ci.yml') continue;
        if (!workflows.has(run.workflow_id)) workflows.set(run.workflow_id, []);
        workflows.get(run.workflow_id).push(run);
    }
    for (const runs of workflows.values()) {
        // A run that was started again keeps its id and its creation time, and gets a new start time. Two runs of the same
        // second (two labels added at once) are told apart by the id: the higher one is the newer (#5081).
        runs.sort((a, b) => b.run_started_at.localeCompare(a.run_started_at) || b.id - a.id);
        // The oldest run that can have a failed job; the runs before it need no request.
        const last = runs.findLastIndex(r => r.status !== 'completed' || !ok.has(r.conclusion));
        const seen = new Set();
        for (const [i, run] of runs.slice(0, last + 1).entries()) {
            const jobs = api(`actions/runs/${run.id}/jobs?per_page=100`).jobs;
            // A workflow file with a fault gives a failed run with no job.
            if (!i && !jobs.length && ['failure', 'startup_failure'].includes(run.conclusion)) failed.add(run.name);
            const replaced = i > 0 && (run.status !== 'completed' || run.conclusion === 'cancelled');
            for (const j of jobs) {
                // A cancelled job of a replaced run did not run to its end, so it hides no older job of the same name.
                if (j.conclusion === 'skipped' || seen.has(j.name) || (replaced && j.conclusion === 'cancelled')) continue;
                seen.add(j.name);
                if (j.status === 'completed' && !ok.has(j.conclusion)) failed.add(j.name);
            }
        }
    }
    return [...failed];
}

/**
 * The state of a pull request head: the CI run is pending, green or failed (with the names of the jobs), and the failed
 * jobs of other workflows are named. `done` tells whether the CI run has finished. `api(path)` answers a REST path of
 * the repository; the unit test passes fixed answers.
 */
export function headState(sha, api) {
    const state = ciState(sha, api), other = failedElsewhere(sha, api);
    if (!other.length) return state;
    const names = other.join(', ');
    return {...state, text: state.text.startsWith('failed: ') ? `${state.text}, ${names}` : `${state.text}, but ${names} failed`};
}

/** Whether the text of a head state names a failed job. */
export const hasFailure = text => text.startsWith('failed') || text.endsWith(' failed');

const otherFailure = text => / but (.*) failed$/.exec(text ?? '')?.[1] ?? '';

/** Whether --watch prints a line: CI finished, a finished result changed, or a job of another workflow failed. */
export const isNews = (before, now) => now.done ? !before?.done || before.text !== now.text
    : !!otherFailure(now.text) && otherFailure(now.text) !== otherFailure(before?.text);

function ciState(sha, api) {
    // The newest run first; a run started again keeps its id, and the jobs of its latest attempt are listed.
    const [run] = api(`actions/workflows/ci.yml/runs?event=pull_request&head_sha=${sha}&per_page=5`).workflow_runs ?? [];
    if (!run) return {done: false, empty: true, text: 'CI pending (no run yet)'};
    // The summary job `browser` waits minutes for a runner after its parts; the owner merges on the parts (#1602).
    const jobs = api(`actions/runs/${run.id}/jobs?per_page=100`).jobs.filter(j => j.name !== summary);
    const missing = gates.filter(g => !jobs.some(j => g.endsWith('-') ? j.name.startsWith(g) : j.name === g)).map(g => g.endsWith('-') ? `${g}*` : g);
    const finished = jobs.filter(j => j.status === 'completed').length;
    // A queued run can list no jobs yet, or only some: it is pending until each job that gates a merge has finished.
    if (run.status !== 'completed' && (missing.length || finished < jobs.length))
        return {done: false, empty: false, text: `CI pending (${finished} of ${Math.max(jobs.length, finished + missing.length)} jobs done)`};
    const bad = [...missing, ...new Set(jobs.filter(j => !ok.has(j.conclusion)).map(j => j.name))];
    return {done: true, empty: false, text: bad.length ? `failed: ${bad.join(', ')}` : 'green'};
}

const queueEvents = new Set(['added_to_merge_queue', 'removed_from_merge_queue', 'auto_merge_enabled', 'auto_squash_enabled']);

/**
 * The minutes that a green pull request has waited outside the merge queue, or 0 when it is in the queue or has not
 * waited 30 minutes. `events` are its timeline events of the queue and of auto-merge, oldest first ({event,
 * created_at}); `greenAt` is when its CI run finished (an ISO time); `now` is in milliseconds. With `autoMerge` false
 * (the queue turns auto-merge off when it removes a pull request, #3377) only a last event of
 * `removed_from_merge_queue` counts: a pull request that never entered the queue is a draft or waits for the owner.
 */
export function outOfQueue(events, greenAt, now, autoMerge = true) {
    const last = events.filter(e => queueEvents.has(e.event)).at(-1);
    if (last?.event === 'added_to_merge_queue') return 0;
    if (!autoMerge && last?.event !== 'removed_from_merge_queue') return 0;
    const since = Math.max(Date.parse(greenAt), last ? Date.parse(last.created_at) : 0);
    const minutes = Math.floor((now - since) / 60_000);
    return minutes >= 30 ? minutes : 0;
}

function timeline(number, api) {
    const all = [];
    for (let page = 1; ; page++) {
        const part = api(`issues/${number}/timeline?per_page=100&page=${page}`);
        all.push(...part);
        if (part.length < 100) return all;
    }
}

/**
 * The line for a green pull request that is stuck outside the merge queue, or null. `pr` is the REST answer for the
 * pull request and `head` the start of its lines. A pull request cannot enter the queue before its CI run has completed,
 * with the summary job `browser`, so the 30 minutes start there (#5911).
 */
export function stuckLine(pr, head, api, now) {
    const [run] = api(`actions/workflows/ci.yml/runs?event=pull_request&head_sha=${pr.head.sha}&per_page=1`).workflow_runs;
    if (run.status !== 'completed') return null;
    const minutes = outOfQueue(timeline(pr.number, api), run.updated_at, now, !!pr.auto_merge);
    if (!minutes) return null;
    return pr.auto_merge
        ? `${head} green with auto-merge on, out of the queue for ${minutes} min: turn auto-merge off and on again`
        : `${head} green and removed from the queue ${minutes} min ago, auto-merge is off: turn auto-merge on again`;
}

function read() {
    const lines = new Map();
    for (const pr of api('pulls?state=open&per_page=100')) {
        const sha = pr.head.sha, head = `#${pr.number} ${pr.head.ref} ${sha.slice(0, 8)}`, s = headState(sha, api);
        lines.set(`#${pr.number} ${sha}`, {...s, head, line: `${head} ${s.text}`});
        if (s.text === 'green' && !pr.draft) {
            const line = stuckLine(pr, head, api, Date.now());
            if (line) lines.set(`#${pr.number} ${sha} stuck`, {done: true, stuck: true, empty: false, head, line});
        }
    }
    const [run] = api('actions/workflows/ci.yml/runs?branch=main&event=push&per_page=1').workflow_runs;
    if (run) {
        const done = run.status === 'completed';
        let text = done ? (run.conclusion === 'success' ? 'green' : run.conclusion) : 'running';
        if (done && run.conclusion !== 'success') {
            const jobs = api(`actions/runs/${run.id}/jobs?per_page=100`).jobs.filter(j => !['success', 'skipped'].includes(j.conclusion)).map(j => j.name);
            text = `failed: ${jobs.join(', ') || run.conclusion}`;
        }
        lines.set(`main ${run.head_sha}`, {done, text, head: `main ${run.head_sha.slice(0, 8)}`, line: `main ${run.head_sha.slice(0, 8)} CI ${text}`, empty: false});
    }
    return lines;
}

async function main() {
    const stamp = () => new Date().toTimeString().slice(0, 5);
    let seen = read();
    for (const {line} of seen.values()) console.log(watch ? `${stamp()} ${line}` : line);
    if (watch) {
        const first = new Map([...seen.keys()].map(k => [k, Date.now()])), warned = new Set();
        for (;;) {
            await new Promise(r => setTimeout(r, every));
            let now;
            try { now = read(); } catch (e) { console.log(`${stamp()} gh failed after 3 tries, trying again in ${every / 1000} s: ${String(e.stderr || e.message).trim().split('\n')[0]}`); continue; }
            for (const [key, s] of now) {
                const before = seen.get(key);
                if (!first.has(key)) first.set(key, Date.now());
                if (s.stuck) { if (!before) console.log(`${stamp()} ${s.line}`); continue; }
                if (isNews(before, s)) console.log(`${stamp()} ${s.line}`);
                else if (!before) console.log(`${stamp()} ${s.line} (new head)`);
                if (s.empty && !warned.has(key) && Date.now() - first.get(key) > 5 * 60_000) {
                    warned.add(key);
                    console.log(`${stamp()} ${s.head} CI missing after 5 minutes: close and open the pull request again to start CI`);
                }
            }
            seen = now;
        }
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
