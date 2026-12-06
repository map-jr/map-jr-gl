// The coordinator's script reports a head as green only when the jobs of CI that gate a merge have passed (#2052).
import {test} from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error (a plain module of the agent tools, without types)
import {headState, outOfQueue} from '../../scripts/agents/prs.mjs';

type Job = {name: string, status: string, conclusion: string | null};
const done = (name: string, conclusion = 'success'): Job => ({name, status: 'completed', conclusion});
const queued = (name: string): Job => ({name, status: 'queued', conclusion: null});
const parts = ['browser-interact-main', 'browser-interact-worker', 'browser-host-main', 'browser-host-worker'];

/** Fixed REST answers: the CI runs of the head (newest first) and the jobs of the newest one. */
function api(runs: {id: number, status: string}[], jobs: Job[]) {
    return (path: string) => {
        if (path.startsWith('actions/workflows/ci.yml/runs?event=pull_request&head_sha=abc&')) return {workflow_runs: runs};
        if (runs.length && path.startsWith(`actions/runs/${runs[0].id}/jobs?`)) return {jobs};
        throw new Error(`unexpected path ${path}`);
    };
}

test('prs: a head without a CI run is pending, and only the CI run counts (#2052)', () => {
    // The fault: the check `site` of the workflow Docs site had passed, and CI had not started.
    assert.deepEqual(headState('abc', api([], [])), {done: false, empty: true, text: 'CI pending (no run yet)'});
});

test('prs: a queued or running CI run is pending, also when it lists no jobs yet or only some', () => {
    assert.equal(headState('abc', api([{id: 1, status: 'queued'}], [])).text, 'CI pending (0 of 3 jobs done)');
    assert.equal(headState('abc', api([{id: 1, status: 'queued'}], [done('changes'), queued('checks'), queued('render'), ...parts.map(queued)])).text, 'CI pending (1 of 7 jobs done)');
    assert.equal(headState('abc', api([{id: 1, status: 'in_progress'}], [done('changes'), done('checks')])).text, 'CI pending (2 of 4 jobs done)', 'render and browser-* are not listed yet');
    assert.equal(headState('abc', api([{id: 1, status: 'in_progress'}], [done('changes'), done('checks'), done('render'), ...parts.slice(1).map(p => done(p)), queued(parts[0])])).done, false);
});

test('prs: a head is green when the gating jobs passed, while the summary job browser still waits', () => {
    const s = headState('abc', api([{id: 1, status: 'in_progress'}], [done('changes'), done('checks'), done('render'), ...parts.map(p => done(p)), queued('browser')]));
    assert.deepEqual(s, {done: true, empty: false, text: 'green'});
    // A pull request that skips the browser jobs and render: the matrix job is listed once, unexpanded.
    assert.equal(headState('abc', api([{id: 1, status: 'completed'}], [done('changes'), done('checks'), done('render', 'skipped'), done('browser-${{ matrix.part }}', 'skipped'), done('browser', 'success')])).text, 'green');
});

test('prs: a failed or cancelled job, or a finished run without a gating job, is a failure', () => {
    assert.equal(headState('abc', api([{id: 1, status: 'completed'}], [done('changes'), done('checks', 'failure'), done('render'), ...parts.map(p => done(p, p.endsWith('worker') ? 'cancelled' : 'success'))])).text,
        'failed: checks, browser-interact-worker, browser-host-worker');
    assert.equal(headState('abc', api([{id: 1, status: 'completed'}], [])).text, 'failed: checks, browser-*, render');
});

test('prs: a green pull request with auto-merge on that stays out of the queue for 30 minutes is reported (#3287)', () => {
    const now = Date.parse('2026-12-05T18:00:00Z'), at = (t: string, event: string) => ({event, created_at: `2026-12-05T${t}:00Z`});
    // The fault: #3287 was green with auto-merge on and never entered the queue for 7 hours.
    assert.equal(outOfQueue([at('10:00', 'auto_merge_enabled')], '2026-12-05T11:00:00Z', now), 420);
    assert.equal(outOfQueue([at('10:00', 'auto_merge_enabled'), at('11:05', 'added_to_merge_queue')], '2026-12-05T11:00:00Z', now), 0, 'in the queue');
    assert.equal(outOfQueue([at('10:00', 'auto_merge_enabled')], '2026-12-05T17:40:00Z', now), 0, 'green for 20 minutes');
    assert.equal(outOfQueue([at('10:00', 'added_to_merge_queue'), at('17:45', 'removed_from_merge_queue')], '2026-12-05T11:00:00Z', now), 0, 'dropped 15 minutes ago');
    assert.equal(outOfQueue([at('10:00', 'added_to_merge_queue'), at('17:20', 'removed_from_merge_queue'), at('17:21', 'commented')], '2026-12-05T11:00:00Z', now), 40, 'other events do not count');
});

test('prs: a green pull request that the queue removed, with auto-merge off, is reported (#3377)', () => {
    const now = Date.parse('2026-12-06T02:00:00Z'), at = (t: string, event: string) => ({event, created_at: `2026-12-06T${t}:00Z`});
    const removed = [at('00:00', 'added_to_merge_queue'), at('00:31', 'removed_from_merge_queue')];
    assert.equal(outOfQueue(removed, '2026-12-06T00:00:00Z', now, false), 89);
    assert.equal(outOfQueue(removed, '2026-12-06T01:50:00Z', now, false), 0, 'green for 10 minutes');
    assert.equal(outOfQueue([], '2026-12-06T00:00:00Z', now, false), 0, 'never entered the queue');
    assert.equal(outOfQueue([at('00:00', 'auto_merge_enabled')], '2026-12-06T00:00:00Z', now, false), 0, 'auto-merge was never removed by the queue');
});
