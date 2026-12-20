// The hourly dispatcher reads cluster issues, the "Found" lines of reports and the ready rule from fixed texts (#2580).
import {test} from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error (a plain module of the agent tools, without types)
import {parseCluster, foundLines, foundTitle, readyClusters, ciShare, prAction, sessionId, readyIssues, staleClaims, branchName, workerModel, freeSlots, CLAIM} from '../../scripts/agents/dispatch.mjs';

const cluster = `**Fault:** queries test symbols on rebuilt boxes.
**Where:** \`src/engine/engine-query.ts:159-265\` (\`textBoxes\`); \`src/engine/engine.ts:2070-2078\`; MapLibre GL JS: \`maplibre-gl-dev.mjs:40719\`.
**Evidence:** read.
**Done when:** the checks agree.
**From:** #2581
**Symptoms:**
- #2070 Queries of icons with icon-text-fit test the image size
- #2098 A query tells labels apart by their text

**Moved (2026-11-28):** #2330 stays an issue of its own.`;

test('a cluster body gives its symptoms and the files of its Where', () => {
    assert.deepEqual(parseCluster(cluster), {symptoms: [2070, 2098], related: [2070, 2098], files: ['src/engine/engine-query.ts', 'src/engine/engine.ts']});
});

test('an issue without Symptoms is not a cluster', () => {
    assert.equal(parseCluster('**Fault:** x\n**Where:** `src/a.ts:1`'), null);
    assert.equal(parseCluster(null), null);
});

test('Found lines come from the report line, with "none" left out', () => {
    const body = '## Report\n- PR: x\n- Found: Engine drops a tile on resize | `src/engine/engine.ts:12` | ran; Symptom of #2586: Query misses icons | `src/q.ts:3` | read\n- Needs owner: no';
    assert.deepEqual(foundLines(body), ['Engine drops a tile on resize | `src/engine/engine.ts:12` | ran', 'Symptom of #2586: Query misses icons | `src/q.ts:3` | read']);
    assert.deepEqual(foundLines('- Found: none'), []);
    assert.equal(foundTitle('Symptom of #2586: Query misses icons | `src/q.ts:3` | read'), 'Query misses icons');
});

test('Found lines come from a section, until the next heading', () => {
    const body = '## What\ntext\n## Found\n- Hash drops the bearing | `src/page/hash.ts:4` | ran\n- Popup leaks | `src/popup.ts:9` | read\n## Needs the owner?\nno';
    assert.deepEqual(foundLines(body), ['Hash drops the bearing | `src/page/hash.ts:4` | ran', 'Popup leaks | `src/popup.ts:9` | read']);
});

test('a sentence that only mentions "Found" is not a Found line', () => {
    assert.deepEqual(foundLines('- `docs/x.md`: a "Found" line can start with "Symptom of #N:".\nFound the cause in the engine.'), []);
});

test('the ready rule holds a cluster that a pull request names or whose files it changes, oldest first', () => {
    const clusters = [
        {number: 30, created: '2026-11-28T03:00:00Z', files: ['src/c.ts']},
        {number: 10, created: '2026-11-28T01:00:00Z', files: ['src/a.ts']},
        {number: 20, created: '2026-11-28T02:00:00Z', files: ['src/b.ts']},
        {number: 40, created: '2026-11-28T00:00:00Z', files: ['src/d.ts']},
    ];
    const prs = [
        {number: 1, title: 'Fix it', body: 'Fixes #10', files: ['src/x.ts']},
        {number: 2, title: 'Other', body: 'Fixes #200', files: ['src/b.ts']},
    ];
    const r = readyClusters(clusters, prs);
    assert.deepEqual(r.map((c: {number: number}) => c.number), [40, 10, 20, 30]);
    assert.deepEqual(r.map((c: {ready: boolean}) => c.ready), [true, false, false, true]);
    assert.equal(r[1].why, 'named by #1');
    assert.equal(r[2].why, 'files changed by #2');
});

test('of two ready clusters that change the same file, only the older one is ready', () => {
    const r = readyClusters([
        {number: 2, created: '2026-11-28T02:00:00Z', files: ['src/engine/terrain.ts', 'src/b.ts']},
        {number: 1, created: '2026-11-28T01:00:00Z', files: ['src/a.ts', 'src/engine/terrain.ts']},
    ], []);
    assert.deepEqual(r.map((c: {ready: boolean}) => c.ready), [true, false]);
    assert.equal(r[1].why, 'shares files with #1');
});

test('the share of CI is read from the coordination issue, else 8', () => {
    assert.equal(ciShare('Keep about six pull requests in CI at once.'), 6);
    assert.equal(ciShare('no number here'), 8);
});

test('the action of a pull request', () => {
    assert.equal(prAction({mergeable_state: 'dirty', ci: 'green', auto_merge: false}), 'merge main');
    assert.equal(prAction({mergeable_state: 'blocked', ci: 'failed: render', auto_merge: true}), 'send the failure to its author');
    assert.equal(prAction({mergeable_state: 'clean', ci: 'green', auto_merge: false}), 'read the diff and turn on auto-merge');
    // A pull request in the merge queue has no auto_merge field, and it gets no action (#2630).
    assert.equal(prAction({mergeable_state: 'clean', ci: 'green', auto_merge: false, queued: true}), 'in the merge queue');
    for (const ci of ['green', 'failed: render', 'pending']) assert.equal(prAction({branch: 'draft/x', mergeable_state: 'clean', ci, auto_merge: false}), 'parked draft: do not merge');
});

test('the session id of the worker comes from the line "Session:" of the pull request body', () => {
    assert.equal(sessionId('## What\ntext\nSession: session_013dg4LGjCYxHp27GK9RMvpq\n## How'), 'session_013dg4LGjCYxHp27GK9RMvpq');
    assert.equal(sessionId('- Session: `abc-123`'), 'abc-123');
    assert.equal(sessionId('The session of the owner ended.'), null);
});

const issue = (number, title, where, labels = ['P3'], created = '2026-11-01') => ({number, title, body: `**Fault:** x.\n**Where:** ${where}\n**Evidence:** ran.`, labels, created});

test('a cluster with the label "in progress" is held: a worker has it', () => {
    const [c] = readyClusters([{number: 7, title: 'a', created: '2026-11-01', files: ['src/a.ts'], symptoms: [], labels: [CLAIM]}], []);
    assert.equal(c.ready, false);
    assert.match(c.why, /a worker has it/);
});

test('every issue that the Symptoms of a cluster name waits for it, also on a line "Possibly a part of"', () => {
    assert.deepEqual(parseCluster('**Fault:** x\n**Symptoms:**\n- #5 y\n- Possibly a part of #661 and #1771').related, [5, 661, 1771]);
});

test('single issues: priority first, then oldest; held labels, devices, clusters and their symptoms are left out', () => {
    const clusters = readyClusters([{number: 90, title: 'c', created: '2026-11-01', files: ['src/c.ts'], symptoms: [10], related: [10, 11]}], []);
    const issues = [
        issue(1, 'P3 old', '`src/one.ts:1`', ['P3'], '2026-10-01'),
        issue(2, 'P2 new', '`src/two.ts:1`', ['P2'], '2026-11-20'),
        issue(3, 'parked', '`src/three.ts:1`', ['P2', 'parked']),
        issue(4, 'iPhone pans slowly', '`src/four.ts:1`', ['P2']),
        issue(5, 'claimed', '`src/five.ts:1`', ['P2', CLAIM]),
        issue(10, 'a symptom', '`src/ten.ts:1`', ['P2']),
        issue(11, 'possibly a symptom', '`src/eleven.ts:1`', ['P2']),
        issue(12, 'same file as the cluster', '`src/c.ts:4`', ['P2']),
        {number: 13, title: 'a proposal', body: '**Proposal:** y', labels: ['P2'], created: '2026-11-01'},
        {number: 14, title: 'no priority', body: '**Fault:** y', labels: [], created: '2026-11-01'},
    ];
    assert.deepEqual(readyIssues(issues, clusters, []).map(i => i.number), [2, 1]);
});

test('single issues: a title with a device name (Galaxy, Pixel 8, phone, tablet) waits, the plain word "device" does not', () => {
    const issues = [
        issue(1, 'Galaxy S21: slow frames', '`src/a.ts:1`', ['P2']),
        issue(2, 'Pixel 8 shows no labels', '`src/b.ts:1`', ['P2']),
        issue(3, 'Frames drop on a phone', '`src/c.ts:1`', ['P2']),
        issue(4, 'Tablet layout breaks', '`src/d.ts:1`', ['P2']),
        issue(5, 'A fractional device size fails', '`src/e.ts:1`', ['P2']),
        issue(6, 'Icon is 0.3 device px off at a pixel ratio of 1.1', '`src/f.ts:1`', ['P2']),
    ];
    assert.deepEqual(readyIssues(issues, [], []).map(i => i.number), [5, 6]);
});

test('single issues: one named by an open pull request, or sharing a file with one or with a better issue, waits', () => {
    const issues = [issue(1, 'a', '`src/a.ts:1`', ['P2']), issue(2, 'b', '`src/a.ts:9`'), issue(3, 'c', '`src/b.ts:1`'), issue(4, 'd', '`src/d.ts:1`')];
    const prs = [{number: 50, title: 'fix', body: 'Fixes #4', files: []}, {number: 51, title: 'x', body: '', files: ['src/b.ts']}];
    assert.deepEqual(readyIssues(issues, [], prs).map(i => i.number), [1]);
});

test('a branch name and a model for each worker', () => {
    assert.equal(branchName(1868, 'Parcel 2 build: the worker parts do not run (E31846)'), 'fix/1868-parcel-build-the-worker-parts');
    assert.equal(workerModel({files: ['src/labels/placement.ts']}), 'opus');
    assert.equal(workerModel({files: ['src/tiles/tiles.ts']}), 'sonnet');
    assert.equal(workerModel({files: [], symptoms: [1]}), 'opus');
});

test('a claim is stale when no open pull request names it and it is older than 3 hours', () => {
    const now = Date.parse('2026-11-28T22:00:00Z');
    const claimed = [{number: 1, labeledAt: '2026-11-28T18:00:00Z'}, {number: 2, labeledAt: '2026-11-28T21:00:00Z'}, {number: 3, labeledAt: '2026-11-28T17:00:00Z'}];
    assert.deepEqual(staleClaims(claimed, [{number: 9, title: 'x', body: 'Fixes #3', files: []}], now).map(c => c.number), [1]);
});

test('single issues: the files of a cluster or an issue that a worker has are taken', () => {
    const clusters = readyClusters([{number: 90, title: 'c', created: '2026-11-01', files: ['src/engine/terrain.ts'], symptoms: [], labels: [CLAIM]}], []);
    const issues = [issue(1, 'terrain jump', '`src/engine/terrain.ts:5`', ['P2']), issue(2, 'claimed', '`src/tiles/tiles.ts:1`', ['P2', CLAIM]), issue(3, 'tiles', '`src/tiles/tiles.ts:9`'), issue(4, 'free', '`src/free.ts:1`')];
    assert.deepEqual(readyIssues(issues, clusters, []).map(i => i.number), [4]);
});

test('the draft pull requests of parked proposals do not count against the share of CI (#4708)', () => {
    const prs = [{branch: 'fix/1-a'}, {branch: 'draft/2-b'}, {branch: 'draft/3-c'}, {branch: 'feat/4-d'}];
    assert.equal(freeSlots(8, prs), 6);
    assert.equal(freeSlots(1, prs), 0);
});

test('the files of a parked draft pull request are not taken (#4811)', () => {
    const issues = [issue(1, 'a', '`src/a.ts:1`', ['P2']), issue(2, 'b', '`src/b.ts:1`', ['P2'])];
    const prs = [{number: 60, title: 'draft', body: '', branch: 'draft/9-x', files: ['src/a.ts']}, {number: 61, title: 'fix', body: '', branch: 'fix/9-y', files: ['src/b.ts']}];
    assert.deepEqual(readyIssues(issues, [], prs).map(i => i.number), [1]);
    const c = {number: 90, title: 'c', created: '2026-11-01', files: ['src/a.ts'], symptoms: [], labels: []};
    assert.equal(readyClusters([c], prs)[0].ready, true);
});
