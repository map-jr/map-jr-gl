// For a coordinator ("Taking issues" in docs/agents/coordinating.md): one plan of the open pull requests and of the
// issues that are ready for a worker.
//   node scripts/agents/dispatch.mjs          the plan in plain text
//   node scripts/agents/dispatch.mjs --json   the same plan as JSON
//   --repo owner/name selects another repository; --help prints this text.
// The plan has three parts:
// 1. Each open pull request: its head, the state of CI (from `headState` of prs.mjs), auto-merge on or off,
//    `mergeable_state`, its changed files and the action: "read the diff and turn on auto-merge" (green, auto-merge
//    off), "send the failure to its author" (red, with the session id of the line `Session: <id>` of its body), "merge main" (`dirty`).
// 2. The cluster issues (an open issue whose body has a field `**Symptoms:**`) with the files of their `**Where:**`.
//    A cluster is ready when no open pull request names it, no open pull request changes one of its files and it has
//    no label `in progress`. The ready ones are listed oldest first, with the count that may start now: the share of
//    CI (the number of pull requests in CI that #2255 gives, else 8) minus the open pull requests.
// 3. The single issues that are ready, after the clusters: an issue with a priority label and a field `**Fault:**`
//    that is not a cluster, not named in the Symptoms of an open cluster, has none of the labels of HOLD, names no device in its
//    title (a worker cannot check those), is not named by an open pull request, and shares no file of `**Where:**`
//    with an open pull request, a ready cluster, a cluster or an issue with the label `in progress`, or a ready issue before it. They are ranked by priority, then oldest
//    first, each with a branch name and the model of its worker.
// 4. The claims: an issue with the label `in progress` (CLAIM) that no open pull request names, labeled more than
//    3 hours ago. Its worker has ended, so the coordinator removes the label.
// 5. The "Found" lines of the pull requests merged in the last day (the section or the line "Found" of the body)
//    that have no issue yet by a search of their title: candidates that the session files.
// It needs `gh` with access to the repository and uses only REST (`gh api`): GraphQL is blocked in cloud sessions.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {hasFailure, headState} from './prs.mjs';

const HELP = `Usage: node scripts/agents/dispatch.mjs [--json] [--repo owner/name] [--help]
Prints the plan of the coordinator: the open pull requests with their action, the cluster issues
and the single issues that are ready to start and how many may start now, the labels "in progress" to remove, and the
"Found" lines of the last day that have no issue yet.`;

/** The paths of files in the field `**Where:**` of an issue body: each backticked word that looks like a path. */
export function whereFiles(body) {
    const m = /\*\*Where:\*\*([^\n]*(?:\n(?!\s*\*\*[A-Z][^*]*:\*\*)[^\n]*)*)/.exec(body ?? '');
    if (!m) return [];
    const files = new Set();
    for (const [, code] of m[1].matchAll(/`([^`\s]+)`/g)) {
        const path = code.replace(/:[\d,\-:]+$/, '');
        if (/^[\w.\-]+(\/[\w.\-]+)*\.[a-z]{1,5}$/i.test(path) && path.includes('/') && !path.startsWith('maplibre-gl')) files.add(path);
    }
    return [...files];
}

/** The cluster of an issue body: null when it has no field `**Symptoms:**`, else the numbers of its symptoms and its files. */
export function parseCluster(body) {
    const m = /\*\*Symptoms:\*\*([\s\S]*?)(?=\n\s*\*\*[A-Z][^*]*:\*\*|\n#+ |$)/.exec(body ?? '');
    if (!m) return null;
    const symptoms = [...m[1].matchAll(/^\s*[-*]\s*(?:\[.\]\s*)?#(\d+)/gm)].map(x => +x[1]);
    // Every issue that the field names, also on a line such as "Possibly a part of #661", waits for the cluster.
    const related = [...new Set([...m[1].matchAll(/#(\d+)/g)].map(x => +x[1]))];
    return {symptoms, related, files: whereFiles(body)};
}

/** The "Found" lines of a pull request body: the items under a heading "Found", or the line "- Found: a; b". */
export function foundLines(body) {
    const text = (body ?? '').replace(/\r/g, '');
    const lines = [];
    const section = /^#+\s*Found\s*\n([\s\S]*?)(?=^#+\s|(?![\s\S]))/m.exec(text);
    if (section) for (const l of section[1].split('\n')) { const t = l.replace(/^\s*[-*]\s*/, '').trim(); if (t && !/^<!--/.test(t)) lines.push(t); }
    const line = /^\s*[-*]?\s*\**Found\**:\**\s*(.*)$/m.exec(text);
    if (!section && line) {
        const items = [];
        // The line can go on with indented items on the next lines.
        const rest = text.slice(line.index + line[0].length).split('\n').slice(1);
        if (line[1].trim()) items.push(...line[1].split(/;\s+(?=[A-Z#])/));
        for (const l of rest) { if (!/^\s{2,}[-*]\s/.test(l)) break; items.push(l.replace(/^\s*[-*]\s*/, '')); }
        for (const t of items.map(s => s.trim())) if (t && !/^(none|nothing|no)\.?$/i.test(t)) lines.push(t);
    }
    return lines;
}

/** The title of a Found line: the text before the first `|`. */
export const foundTitle = line => line.split('|')[0].replace(/^Symptom of #\d+:\s*/, '').trim();

/** The label that the coordinator puts on an issue when it starts its worker, and removes when the worker ends with no pull request. */
export const CLAIM = 'in progress';
/** Labels that keep an issue from a worker of the coordinator. */
export const HOLD = new Set(['parked', 'needs: owner', 'unverified', CLAIM, 'wontfix', 'duplicate', 'invalid', 'question']);
/** Words of a title that name a device, a system or a browser that a worker cannot check on the cloud machine (it has Chromium only). */
const DEVICE = /\b(iPhone|iPad|iOS|Safari|WebKit|Firefox|macOS|Windows|Android|Mac|M4|Galaxy|Pixel(?= ?\d)|phones?|tablets?)\b/i;
/** Files whose change is drawing, placement or a shader: their worker runs on Opus (the table of "The prompt of a worker"). */
const DRAWING = /^src\/(?:[\w-]+\/)*(placement|shader|draw|terrain|layers|symbol|text|glyph|render|globe|sky|fill|line|raster|hillshade|heatmap)/;

/** Whether a pull request is the draft of a parked proposal (branch `draft/…`). */
const isDraft = p => !!p.branch?.startsWith('draft/');

/** Whether a text names issue n (`#n` not followed by a digit). */
const names = (text, n) => new RegExp(`#${n}(?!\\d)`).test(text ?? '');

/**
 * The ready rule: a cluster is ready when no open pull request names it (title or body) and no open pull request
 * changes one of its files, and no older ready cluster has one of its files. `prs` are `{title, body, files}`; the result is the clusters with `ready` and `why`.
 */
export function readyClusters(clusters, prs) {
    return clusters.map(c => {
        const naming = prs.filter(p => names(p.title, c.number) || names(p.body, c.number)).map(p => p.number);
        const touching = prs.filter(p => !isDraft(p) && c.files.some(f => p.files.includes(f))).map(p => p.number);
        const why = naming.length ? `named by #${naming.join(', #')}` : touching.length ? `files changed by #${touching.join(', #')}`
            : (c.labels ?? []).includes(CLAIM) ? `a worker has it (label "${CLAIM}")` : '';
        return {...c, ready: !why, why};
    }).sort((a, b) => a.created.localeCompare(b.created)).map((c, i, all) => {
        // Clusters that change the same file go one after the other: the older ready one goes first.
        const before = c.ready && all.slice(0, i).find(o => o.ready && o.files.some(f => c.files.includes(f)));
        return before ? {...c, ready: false, why: `shares files with #${before.number}`} : c;
    });
}

const PRIORITY = ['P0', 'P1', 'P2', 'P3'];
/** The priority of an issue from its labels: 0 for P0 to 3 for P3, or -1 when it has none. */
export const priority = labels => PRIORITY.findIndex(p => labels.includes(p));

/** A branch name for the worker of an issue: `fix/<n>-<the first words of the title>`. */
export function branchName(n, title) {
    const words = title.toLowerCase().replace(/`[^`]*`/g, m => m.slice(1, -1)).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(w => w.length > 2).slice(0, 5);
    return `fix/${n}-${words.join('-') || 'issue'}`;
}

/** The model of the worker of a cluster or an issue: Opus for a cluster and for drawing, placement or shaders, else Sonnet. */
export const workerModel = item => item.symptoms || item.files.some(f => DRAWING.test(f)) ? 'opus' : 'sonnet';

/**
 * The single issues that are ready, best first (see part 3 of the header). `issues` are `{number, title, body, labels,
 * created}`; `clusters` are the result of readyClusters; `prs` are `{number, title, body, files}`.
 */
export function readyIssues(issues, clusters, prs) {
    const symptoms = new Set(clusters.flatMap(c => c.related ?? c.symptoms));
    // The files of a ready cluster, and of a cluster or an issue that a worker has (label CLAIM), are taken.
    const taken = new Set(clusters.filter(c => c.ready || (c.labels ?? []).includes(CLAIM)).flatMap(c => c.files));
    for (const i of issues) if (i.labels.includes(CLAIM)) for (const f of whereFiles(i.body)) taken.add(f);
    // A parked draft (branch `draft/…`) takes no file (#4811).
    for (const p of prs) if (!isDraft(p)) for (const f of p.files) taken.add(f);
    const ready = [];
    const ranked = issues.filter(i => priority(i.labels) >= 0 && /\*\*Fault:\*\*/.test(i.body ?? '') && !parseCluster(i.body)
        && !symptoms.has(i.number) && !i.labels.some(l => HOLD.has(l)) && !DEVICE.test(i.title)
        && !prs.some(p => names(p.title, i.number) || names(p.body, i.number)))
        .sort((a, b) => priority(a.labels) - priority(b.labels) || a.created.localeCompare(b.created));
    for (const i of ranked) {
        const files = whereFiles(i.body);
        if (files.some(f => taken.has(f))) continue;
        for (const f of files) taken.add(f);
        ready.push({number: i.number, title: i.title, priority: PRIORITY[priority(i.labels)], created: i.created, files, branch: branchName(i.number, i.title), model: workerModel({files})});
    }
    return ready;
}

/**
 * The claims to remove: issues with the label CLAIM that no open pull request names, labeled more than `hours` ago.
 * `claimed` are `{number, title, labeledAt}` (an ISO time).
 */
export function staleClaims(claimed, prs, now = Date.now(), hours = 3) {
    return claimed.filter(c => !prs.some(p => names(p.title, c.number) || names(p.body, c.number)) && now - Date.parse(c.labeledAt) > hours * 3600_000);
}

/** The share of CI over all coordinators from the body of the coordination issue, else 8. */
export function ciShare(body) {
    const words = {six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12};
    const m = /(\d+|six|seven|eight|nine|ten|twelve) pull requests in CI/i.exec(body ?? '');
    return m ? (words[m[1].toLowerCase()] ?? +m[1]) : 8;
}

/** The session id of the worker of a pull request: the line `Session: <id>` of its body, else null. */
export function sessionId(body) {
    return /^\s*[-*]?\s*\**Session\**:\**\s*`?([\w-]+)`?\s*$/m.exec(body ?? '')?.[1] ?? null;
}

/** The action of an open pull request. */
export function prAction(pr) {
    if (pr.branch?.startsWith('draft/')) return 'parked draft: do not merge';
    if (pr.mergeable_state === 'dirty') return 'merge main';
    if (hasFailure(pr.ci)) return 'send the failure to its author';
    if (pr.queued) return 'in the merge queue';
    if (pr.ci === 'green' && !pr.auto_merge) return 'read the diff and turn on auto-merge';
    if (pr.ci === 'green') return 'in the queue (auto-merge on)';
    return 'wait for CI';
}

// A draft pull request of a parked proposal (branch `draft/…`) does not count against the share of CI (#4708).
export const freeSlots = (share, prs) => Math.max(0, share - prs.filter(p => !p.branch.startsWith('draft/')).length);

function plan(repo) {
    const gh = path => JSON.parse(execFileSync('gh', ['api', path], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20}));
    const api = path => gh(`repos/${repo}/${path}`);
    // A pull request in the merge queue has `auto_merge: null` again, but the queue has a branch for it (#2630).
    const queued = new Set(api('git/matching-refs/heads/gh-readonly-queue/main').map(r => +/\/pr-(\d+)-/.exec(r.ref)?.[1]));
    const prs = api('pulls?state=open&per_page=100').map(p => {
        const one = api(`pulls/${p.number}`);
        const files = api(`pulls/${p.number}/files?per_page=100`).map(f => f.filename);
        const ci = headState(p.head.sha, api).text;
        const pr = {number: p.number, title: p.title, branch: p.head.ref, sha: p.head.sha, ci, auto_merge: !!p.auto_merge, queued: queued.has(p.number), mergeable_state: one.mergeable_state, session: sessionId(p.body), files, body: p.body ?? ''};
        return {...pr, action: prAction(pr)};
    });
    const issues = [];
    for (let page = 1; page < 20; page++) {
        const batch = api(`issues?state=open&per_page=100&page=${page}`);
        issues.push(...batch.filter(i => !i.pull_request));
        if (batch.length < 100) break;
    }
    const labels = i => i.labels.map(l => typeof l === 'string' ? l : l.name);
    const clusters = issues.flatMap(i => { const c = parseCluster(i.body); return c ? [{number: i.number, title: i.title, created: i.created_at, labels: labels(i), ...c}] : []; });
    const ranked = readyClusters(clusters, prs);
    const singles = readyIssues(issues.map(i => ({number: i.number, title: i.title, body: i.body ?? '', labels: labels(i), created: i.created_at})), ranked, prs);
    const share = ciShare(issues.find(i => i.number === 2255)?.body);
    const free = freeSlots(share, prs);
    const claimed = issues.filter(i => labels(i).includes(CLAIM)).map(i => {
        const events = api(`issues/${i.number}/events?per_page=100`).filter(e => e.event === 'labeled' && e.label?.name === CLAIM);
        return {number: i.number, title: i.title, labeledAt: events.at(-1)?.created_at ?? i.updated_at};
    });
    const stale = staleClaims(claimed, prs);
    const since = new Date(Date.now() - 86400_000).toISOString();
    const merged = api('pulls?state=closed&sort=updated&direction=desc&per_page=100').filter(p => p.merged_at && p.merged_at >= since);
    const found = [];
    for (const p of merged) for (const line of foundLines(p.body)) {
        const title = foundTitle(line);
        if (!title) continue;
        const q = `repo:${repo} is:issue in:title "${title.replace(/["`]/g, '').slice(0, 120)}"`;
        const hits = gh(`search/issues?q=${encodeURIComponent(q)}&per_page=1`).total_count;
        if (!hits) found.push({pr: p.number, line});
    }
    return {prs: prs.map(({body, ...p}) => p), share, free, clusters: ranked.map(c => ({...c, model: workerModel(c)})), issues: singles, stale, found};
}

function text(p) {
    const out = [`Open pull requests (${p.prs.length}):`];
    for (const r of p.prs) out.push(`  #${r.number} ${r.branch} ${r.sha.slice(0, 8)} ${r.ci.startsWith("CI") ? r.ci : `CI ${r.ci}`}; ${r.queued ? 'in the merge queue' : `auto-merge ${r.auto_merge ? 'on' : 'off'}`}; ${r.mergeable_state}; ${r.files.length} files; session ${r.session ?? 'unknown'} -> ${r.action}`);
    const ready = p.clusters.filter(c => c.ready);
    out.push('', `Cluster issues (${p.clusters.length}, ${ready.length} ready); share of CI ${p.share}, ${p.free} may start now:`);
    for (const c of ready) out.push(`  ready #${c.number} ${c.title} (${c.created.slice(0, 10)}; model ${c.model}; ${c.files.join(', ') || 'no files'})`);
    for (const c of p.clusters.filter(c => !c.ready)) out.push(`  held  #${c.number} ${c.title} (${c.why})`);
    const left = Math.max(0, p.free - ready.length);
    out.push('', `Single issues (${p.issues.length} ready; after the clusters, ${Math.min(left, p.issues.length)} may start now):`);
    for (const i of p.issues.slice(0, Math.max(left, 3))) out.push(`  ready #${i.number} ${i.priority} ${i.title} (branch ${i.branch}; model ${i.model}; ${i.files.join(', ') || 'no files'})`);
    if (p.issues.length > Math.max(left, 3)) out.push(`  and ${p.issues.length - Math.max(left, 3)} more (--json lists them all)`);
    out.push('', `Claims to remove (label "${CLAIM}", no open pull request, more than 3 hours old) (${p.stale.length}):`);
    for (const c of p.stale) out.push(`  #${c.number} ${c.title} (labeled ${c.labeledAt})`);
    out.push('', `Found lines of the last day with no issue (${p.found.length}):`);
    for (const f of p.found) out.push(`  #${f.pr}: ${f.line}`);
    return out.join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const argv = process.argv.slice(2);
    if (argv.includes('--help') || argv.includes('-h')) { console.log(HELP); process.exit(0); }
    const known = new Set(['--json', '--repo']);
    const bad = argv.filter((a, i) => a.startsWith('-') && !known.has(a) && argv[i - 1] !== '--repo');
    if (bad.length) { console.error(`dispatch.mjs: unknown option ${bad.join(' ')}\n${HELP}`); process.exit(2); }
    const i = argv.indexOf('--repo'), p = plan(i >= 0 ? argv[i + 1] : 'map-jr/map-jr-gl');
    console.log(argv.includes('--json') ? JSON.stringify(p, null, 2) : text(p));
}
