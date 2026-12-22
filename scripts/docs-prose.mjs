// Keeps the user docs short and free of the habits that docs/style-guide.md excludes.
//
//   node scripts/docs-prose.mjs [page.md ...]   checks all pages, or only these
//   node scripts/docs-prose.mjs --strict [...]  checks the pages of docs/prose-debt.json against the full rules too
//   node scripts/docs-prose.mjs --write         lowers the caps of docs/prose-debt.json to what the pages have now
//   node scripts/docs-prose.mjs --self-test     proves that each Vale rule fires on test/fixtures/prose/
//   node scripts/docs-prose.mjs --hook          a Claude Code hook: checks the page that was just edited
//
// Two checks: Vale with the rules of .vale/styles/MapJr, and the word limits below. A page that was written before
// these rules is in docs/prose-debt.json with its words and its findings. It can only get better: a new sentence
// on such a page needs a cut of the same size. A page that meets the limits leaves the file and cannot come back.
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const debtFile = path.join(root, 'docs/prose-debt.json');

/** The most words of prose, by folder: on the page, before the first code, table or heading, in one section, and in the comments of one fence. */
export const limits = {
    guide: {page: 1000, opening: 80, section: 220, comments: 40},
    examples: {page: 400, opening: 80, section: 150, comments: 40},
    migrate: {page: 1000, opening: 80, section: 150, comments: 40},
    reference: {page: Infinity, opening: 80, section: 150, comments: 40},
};
const skipped = ['docs/reference/messages.md']; // generated from the comments of src/
const VALE = '3.32.0';
/** The archives of the release and their SHA-256 (vale_3.32.0_checksums.txt). */
const archives = {
    'linux-x64': ['Linux_64-bit', '2ef171fe912ba94b3d0c41460920140484704c78d5fcb21207b7279938124252'],
    'linux-arm64': ['Linux_arm64', '5c51964e2cdac552a960603a66f08a9bc117843761dbafc579aa701390bfe7f3'],
    'darwin-x64': ['macOS_64-bit', '5d4532d2b4c8afa52631c51b4609683a64f4eef6d5890db809cc0d3dc8d650f5'],
    'darwin-arm64': ['macOS_arm64', '890a9d03d22e3552f5086f456f6f9e87dd4d50ffb77619a113fe3410c32be260'],
};

/** What a fence leaves in the text, so that the opening ends there. */
const CODE = '\0\n';

const count = text => text.replace(/\]\([^)]*\)/g, ']').split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;

/** The text of the comments of a fence, also of those at the end of a line of code. */
const commentsOf = code => (code.match(/(?<=^|\s)\/\/.*|^\s*#(?!\w).*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/gm) ?? []).join(' ');

/** Splits a page into its prose and the comments of each fence. A fence ends as in CommonMark: at least as long as it began, with any indent. */
function split(text) {
    const prose = [], comments = [];
    let fence, code = [];
    for (const line of text.split(/\r?\n/)) {
        const mark = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
        if (!fence && mark && !(mark[1][0] === '`' && mark[2].includes('`'))) { fence = mark[1]; code = []; prose.push(CODE.trimEnd()); }
        else if (fence && mark && !mark[2].trim() && mark[1].startsWith(fence)) { comments.push(count(commentsOf(code.join('\n')))); fence = undefined; }
        else (fence ? code : prose).push(line);
    }
    if (fence) comments.push(count(commentsOf(code.join('\n'))));
    return {prose: prose.join('\n'), comments};
}

/** The words of a page by part. Code, HTML comments and generated reference tables do not count. */
export function measure(text) {
    const {prose: all, comments} = split(text.replace(/<!-- ref:([\w.]+):start -->[\s\S]*?<!-- ref:\1:end -->/g, ''));
    const prose = all.replace(/<!--[\s\S]*?-->/g, '');
    const [top, ...rest] = prose.split(/^(?=###? )/m), start = top.replace(/^# .*$/m, '');
    const opening = start.split(/^(?=\||\0)/m, 1)[0];
    return {
        page: count(prose), opening: count(opening), comments,
        sections: [`## (before the first heading)\n${start.slice(opening.length)}`, ...rest].map(s => ({title: s.match(/^#+ (.*)/)[1], words: count(s.replace(/^.*\n?/, ''))})),
    };
}

/** What is over the limits of the folder of the page. */
export function overLimits(page, text) {
    const limit = limits[page.split('/')[1]], m = measure(text), found = [];
    const over = (what, n, max) => { if (n > max) found.push(`${page}: ${what} has ${n} words, and the limit is ${max}. Cut it or move a part to the page that owns it.`); };
    over('the page', m.page, limit.page);
    over('the opening (before the first code, table or heading)', m.opening, limit.opening);
    for (const s of m.sections) over(`the section "${s.title}"`, s.words, limit.section);
    m.comments.forEach((n, i) => over(`the comments of code block ${i + 1}`, n, limit.comments));
    return found;
}

/** The pinned Vale in .cache/, downloaded once and checked against its hash. */
async function vale() {
    const file = path.join(root, `.cache/vale-${VALE}/vale`), archive = archives[`${process.platform}-${process.arch}`];
    if (existsSync(file)) return file;
    if (!archive) throw new Error(`there is no pinned Vale for ${process.platform}-${process.arch}`);
    const url = `https://github.com/vale-cli/vale/releases/download/v${VALE}/vale_${VALE}_${archive[0]}.tar.gz`;
    // curl and not fetch(): it uses the proxy of a cloud session.
    const data = execFileSync('curl', ['-sSfL', '--retry', '3', url], {maxBuffer: 1 << 28});
    if (createHash('sha256').update(data).digest('hex') !== archive[1]) throw new Error(`the SHA-256 of ${url} is wrong`);
    mkdirSync(path.dirname(file), {recursive: true});
    execFileSync('tar', ['xzf', '-', '-C', path.dirname(file), 'vale'], {input: data});
    return file;
}

/** The findings of Vale as {page: [{Line, Check, Message}]}. */
async function lint(files) {
    const run = spawnSync(await vale(), ['--output=JSON', '--no-exit', ...files], {cwd: root, encoding: 'utf8', maxBuffer: 1 << 28});
    if (run.status !== 0) throw new Error(run.stderr || run.stdout);
    return JSON.parse(run.stdout || '{}');
}

async function selfTest() {
    const bad = 'test/fixtures/prose/bad.md', good = 'test/fixtures/prose/good.md';
    const found = await lint([bad, good]), rules = readdirSync(path.join(root, '.vale/styles/MapJr')).map(f => `MapJr.${path.parse(f).name}`);
    const missing = rules.filter(r => !found[bad]?.some(f => f.Check === r));
    for (const r of missing) console.log(`${bad}: no line makes ${r} fire. Add one, or fix the rule.`);
    for (const f of found[good] ?? []) console.log(`${good}:${f.Line}: ${f.Check} fires on a good sentence: ${f.Message}`);
    return missing.length + (found[good]?.length ?? 0);
}

/** CI must have Vale. A machine with no network still gets the word limits. */
function noVale(e) {
    if (process.env.CI) throw e;
    console.error(`docs-prose: Vale did not run, so only the word limits are checked: ${e.message}`);
}

async function main(args) {
    if (args.includes('--self-test')) {
        try { return await selfTest() ? 1 : 0; } catch (e) { return noVale(e) ?? 0; }
    }
    let pages = Object.keys(limits).flatMap(d => readdirSync(path.join(root, 'docs', d), {recursive: true})
        .filter(f => f.endsWith('.md')).map(f => `docs/${d}/${f.split(path.sep).join('/')}`)).filter(p => !skipped.includes(p));
    const hook = args.includes('--hook');
    let asked = args.filter(a => !a.startsWith('--'));
    if (hook) {
        const input = readFileSync(0, 'utf8');
        let file;
        try { file = JSON.parse(input)?.tool_input?.file_path; } catch { /* no input: nothing to check */ }
        if (typeof file !== 'string') return 0;
        // A page of another worktree is checked by the script and the caps of that worktree.
        const [, other] = path.resolve(file).match(/^(.*)[\\/]docs[\\/](?:guide|examples|migrate|reference)[\\/]/) ?? [], script = other && path.join(other, 'scripts/docs-prose.mjs');
        if (other && other !== root && existsSync(script)) {
            const run = spawnSync(process.execPath, [script, '--hook'], {input, stdio: ['pipe', 'inherit', 'inherit']});
            return run.status ?? 0;
        }
        asked = [file];
    }
    if (hook || asked.length) {
        const wanted = asked.map(f => path.relative(root, path.resolve(f))), unknown = wanted.filter(p => !pages.includes(p));
        if (!hook && unknown.length) { console.error(`docs-prose: ${unknown.join(', ')} is not a page of docs/guide, examples, migrate or reference.`); return 1; }
        pages = pages.filter(p => wanted.includes(p));
        if (!pages.length) return 0;
    }
    const debt = existsSync(debtFile) ? JSON.parse(readFileSync(debtFile, 'utf8')) : {}, problems = [];
    let found;
    try { found = await lint(pages); } catch (e) { noVale(e); }
    for (const page of pages) {
        const text = readFileSync(path.join(root, page), 'utf8'), over = overLimits(page, text);
        const lines = (found?.[page] ?? []).map(f => `${page}:${f.Line}: ${f.Message} (${f.Check})`), old = args.includes('--strict') ? undefined : debt[page];
        if (!old) { problems.push(...over, ...lines); continue; }
        const m = measure(text), now = {words: m.page, comments: m.comments.reduce((a, b) => a + b, 0), findings: lines.length};
        if (args.includes('--write') && found) {
            if (!over.length && !lines.length) delete debt[page];
            else debt[page] = Object.fromEntries(Object.entries(now).map(([k, n]) => [k, Math.min(old[k] ?? n, n)]));
            continue;
        }
        // (Without this, a page that was cut could grow back to its old size.)
        if (now.words < old.words * 0.9 || !over.length && !lines.length && found) problems.push(`${page}: the page is better than its cap. Run \`node scripts/docs-prose.mjs --write\` to keep it so.`);
        if (now.words > old.words) problems.push(`${page}: the page has ${now.words} words and its cap is ${old.words}. This page is too long already: cut ${now.words - old.words} words from it.`);
        if (now.comments > old.comments) problems.push(`${page}: the comments of its code have ${now.comments} words and the cap is ${old.comments}. Cut ${now.comments - old.comments} words from them.`);
        if (now.findings > old.findings) problems.push(`${page}: ${now.findings} findings and the cap is ${old.findings}. Fix the ones in your lines:`, ...lines.map(l => `  ${l}`));
    }
    if (args.includes('--write')) writeFileSync(debtFile, `${JSON.stringify(debt, null, 2)}\n`);
    for (const p of problems) (hook ? console.error : console.log)(p);
    if (!hook) console.log(`docs-prose: ${pages.length} pages, ${pages.filter(p => debt[p]).length} of them older than the rules, ${problems.length} problems`);
    // A hook tells Claude what is wrong with exit code 2.
    return problems.length ? hook ? 2 : 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main(process.argv.slice(2));
