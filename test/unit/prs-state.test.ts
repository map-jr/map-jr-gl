// The coordinator's script reports a head as green only when the jobs of CI that gate a merge have passed (#2052).
import {test} from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error (a plain module of the agent tools, without types)
import * as prs from '../../scripts/agents/prs.mjs';
// @ts-expect-error (a plain module of the agent tools, without types)
import {prAction} from '../../scripts/agents/dispatch.mjs';

const {headState, outOfQueue} = prs;

type Job = {name: string, status: string, conclusion: string | null};
const done = (name: string, conclusion = 'success'): Job => ({name, status: 'completed', conclusion});
const queued = (name: string): Job => ({name, status: 'queued', conclusion: null});
const parts = ['browser-interact-main', 'browser-interact-main-slow', 'browser-interact-worker', 'browser-host-main', 'browser-host-worker'];

/** Fixed REST answers: the CI runs of the head (newest first) and the jobs of the newest one. */
function api(runs: {id: number, status: string}[], jobs: Job[]) {
    return (path: string) => {
        if (path.startsWith('actions/workflows/ci.yml/runs?event=pull_request&head_sha=abc&')) return {workflow_runs: runs};
        if (path.startsWith('actions/runs?head_sha=abc&')) return {workflow_runs: []};
        if (runs.length && path.startsWith(`actions/runs/${runs[0].id}/jobs?`)) return {jobs};
        throw new Error(`unexpected path ${path}`);
    };
}

test('prs: a head without a CI run is pending, and only the CI run counts (#2052)', () => {
    // The fault: the check `site` of the workflow Docs site had passed, and CI had not started.
    assert.deepEqual(headState('abc', api([], [])), {done: false, empty: true, text: 'CI pending (no run yet)'});
});

test('prs: a queued or running CI run is pending, also when it lists no jobs yet or only some', () => {
    assert.equal(headState('abc', api([{id: 1, status: 'queued'}], [])).text, 'CI pending (0 of 2 jobs done)');
    assert.equal(headState('abc', api([{id: 1, status: 'queued'}], [done('changes'), queued('checks'), queued('nuxt'), queued('render'), ...parts.map(queued)])).text, 'CI pending (1 of 9 jobs done)');
    assert.equal(headState('abc', api([{id: 1, status: 'in_progress'}], [done('changes'), done('checks')])).text, 'CI pending (2 of 3 jobs done)', 'nuxt is not listed yet');
    assert.equal(headState('abc', api([{id: 1, status: 'in_progress'}], [done('changes'), done('checks'), done('nuxt'), done('render'), ...parts.slice(1).map(p => done(p)), queued(parts[0])])).done, false);
});

test('prs: a head is green when the gating jobs passed, while the summary job browser still waits', () => {
    const s = headState('abc', api([{id: 1, status: 'in_progress'}], [done('changes'), done('checks'), done('nuxt'), done('render', 'skipped'), ...parts.map(p => done(p, 'skipped')), queued('browser')]));
    assert.deepEqual(s, {done: true, empty: false, text: 'green'});
    // A pull request skips the browser jobs and render (#3558): the matrix job is listed once, unexpanded.
    assert.equal(headState('abc', api([{id: 1, status: 'completed'}], [done('changes'), done('checks'), done('nuxt'), done('render', 'skipped'), done('browser-${{ matrix.part }}', 'skipped'), done('browser', 'success')])).text, 'green');
});

test('prs: a failed or cancelled job, or a finished run without a gating job, is a failure', () => {
    assert.equal(headState('abc', api([{id: 1, status: 'completed'}], [done('changes'), done('checks', 'failure'), done('nuxt'), done('render', 'skipped')])).text,
        'failed: checks');
    assert.equal(headState('abc', api([{id: 1, status: 'completed'}], [])).text, 'failed: checks, nuxt');
});

type Run = {id: number, status?: string, conclusion?: string | null, at: string, jobs: Job[]};

/** REST answers for a head with a green CI run and the given runs of the workflow Docs site, newest first. */
function withSite(site: Run[], ci: Job[] = [done('changes'), done('checks'), done('nuxt')]) {
    const green = api([{id: 1, status: 'completed'}], ci);
    return (path: string) => {
        const id = /^actions\/runs\/(\d+)\/jobs\?/.exec(path)?.[1];
        if (path.startsWith('actions/runs?head_sha=abc&')) return {workflow_runs: [
            {id: 1, workflow_id: 10, path: '.github/workflows/ci.yml', status: 'completed', conclusion: 'success', run_started_at: '00:01'},
            ...site.map(r => ({id: r.id, workflow_id: 20, path: '.github/workflows/site.yml', name: 'Docs site', status: r.status ?? 'completed', conclusion: r.conclusion === undefined ? 'success' : r.conclusion, run_started_at: r.at})),
        ]};
        if (id && +id !== 1) return {jobs: site.find(r => r.id === +id)!.jobs};
        return green(path);
    };
}

const failedSite: Run = {id: 2, conclusion: 'failure', at: '00:01', jobs: [done('changes'), done('site', 'failure')]};

test('prs: a failed job of another workflow is named and stops the auto-merge action (#5028)', () => {
    // The fault: #5027 read "green" while the job `site` of Docs site had failed.
    const s = headState('abc', withSite([failedSite]));
    assert.deepEqual(s, {done: true, empty: false, text: 'green, but site failed'});
    assert.equal(prAction({ci: s.text, mergeable_state: 'clean', auto_merge: false}), 'send the failure to its author');
    assert.equal(headState('abc', withSite([failedSite], [done('checks', 'failure'), done('nuxt')])).text, 'failed: checks, site');
});

test('prs: of two jobs of one workflow with the same name, the newest one that was not skipped counts (#5028)', () => {
    const newer = (conclusion: string, status = 'completed'): Run => ({id: 3, status, conclusion: status === 'completed' ? 'success' : null, at: '00:30', jobs: [done('changes'), done('site', conclusion)]});
    assert.equal(headState('abc', withSite([newer('success'), failedSite])).text, 'green', 'a newer run passed');
    // A label that builds nothing starts a run that skips `site`.
    assert.equal(headState('abc', withSite([newer('skipped'), failedSite])).text, 'green, but site failed');
    const cancelled: Run = {id: 2, conclusion: 'cancelled', at: '00:01', jobs: [done('site', 'cancelled')]};
    assert.equal(headState('abc', withSite([newer('success'), cancelled])).text, 'green', 'cancelled and replaced');
    assert.equal(headState('abc', withSite([{id: 3, status: 'queued', conclusion: null, at: '00:30', jobs: []}, cancelled])).text, 'green', 'replaced by a run with no job yet');
    assert.equal(headState('abc', withSite([cancelled])).text, 'green, but site failed', 'cancelled and not replaced');
    assert.equal(headState('abc', withSite([{id: 2, conclusion: 'startup_failure', at: '00:01', jobs: []}])).text, 'green, but Docs site failed');
});

test('prs: of two runs of the same second, the one with the higher id is the newer (#5081)', () => {
    // The fault: two labels added at once, and the cancelled run was read as the newest, so its jobs were named as failed.
    const replaced: Run = {id: 3, conclusion: 'cancelled', at: '00:20', jobs: [done('site', 'cancelled')]};
    const replacing: Run = {id: 4, status: 'queued', conclusion: null, at: '00:20', jobs: [queued('site')]};
    assert.equal(headState('abc', withSite([replaced, replacing])).text, 'green');
    assert.equal(headState('abc', withSite([replacing, replaced])).text, 'green');
});

test('prs: a cancelled job of a replaced run does not count when the newer run skips it (#5050)', () => {
    const skips: Run = {id: 4, at: '00:30', jobs: [done('site', 'skipped')]};
    const replaced: Run = {id: 3, conclusion: 'cancelled', at: '00:20', jobs: [done('changes'), done('site', 'cancelled')]};
    // The fault: #5037 named the jobs of runs that the runs of the same labels had cancelled.
    assert.equal(headState('abc', withSite([skips, replaced])).text, 'green');
    assert.equal(headState('abc', withSite([skips, replaced, failedSite])).text, 'green, but site failed', 'an older failure stays');
    assert.equal(headState('abc', withSite([skips, {...replaced, jobs: [done('changes', 'failure'), done('site', 'cancelled')]}])).text,
        'green, but changes failed', 'a job that failed before the run was cancelled');
    // A job at its limit of time is cancelled, and its run fails when other jobs failed. A newer run can be for
    // another label, so it does not replace that run.
    const timedOut: Run = {id: 3, conclusion: 'failure', at: '00:20', jobs: [done('tests', 'failure'), done('site', 'cancelled')]};
    assert.equal(headState('abc', withSite([skips, timedOut])).text, 'green, but tests, site failed');
    assert.equal(headState('abc', withSite([{id: 4, status: 'queued', conclusion: null, at: '00:30', jobs: []}, timedOut])).text,
        'green, but tests, site failed');
    assert.equal(headState('abc', withSite([{...replaced, at: '00:40'}, skips])).text, 'green, but site failed', 'the newest run');
});

test('prs: --watch prints a line when a job of another workflow fails after CI finished (#5028)', () => {
    const state = (text: string, finished = true) => ({done: finished, text});
    assert.equal(prs.isNews(state('green'), state('green, but site failed')), true);
    assert.equal(prs.isNews(state('green, but site failed'), state('green, but site failed')), false);
    assert.equal(prs.isNews(state('green, but site failed'), state('green')), true, 'the job passed when run again');
    assert.equal(prs.isNews(state('CI pending (1 of 3 jobs done)', false), state('CI pending (2 of 3 jobs done), but site failed', false)), true);
    assert.equal(prs.isNews(state('CI pending (2 of 3 jobs done), but site failed', false), state('CI pending (3 of 4 jobs done), but site failed', false)), false);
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

test('prs: a pull request is not out of the queue while its CI run waits for the job browser (#5911)', () => {
    const now = Date.parse('2026-12-30T10:00:00Z'), head = '#5903 b abc';
    const answers = (status: string, updated: string) => (path: string) => {
        if (path.startsWith('actions/workflows/ci.yml/runs?event=pull_request&head_sha=abc&')) return {workflow_runs: [{id: 1, status, updated_at: `2026-12-30T${updated}:00Z`}]};
        if (path.startsWith('issues/5903/timeline?')) return [{event: 'auto_merge_enabled', created_at: '2026-12-30T08:00:00Z'}];
        throw new Error(`unexpected path ${path}`);
    };
    const pr = {number: 5903, head: {sha: 'abc'}, auto_merge: {}};
    // The fault: `updated_at` does not change while the run waits for a runner.
    assert.equal(prs.stuckLine(pr, head, answers('queued', '09:00'), now), null);
    assert.equal(prs.stuckLine(pr, head, answers('in_progress', '09:00'), now), null);
    assert.equal(prs.stuckLine(pr, head, answers('completed', '09:30'), now), `${head} green with auto-merge on, out of the queue for 30 min: turn auto-merge off and on again`);
});
