// The section "Styles" of the site (/styles, #1129). Its text stays in the repositories that own it, and the site
// reads it when it builds:
//
//   map-jr/map-jr-styles (main)                 README.md and dist/styles/*.json: /styles, with a demo of each style
//   map-jr/maputnik (map-jr-main)               README.md, the note on the fork: /styles/editing
//   map-jr/maplibre-style-spec (map-jr-main)    docs/map-jr.md, the additions of the fork:     /styles/spec
//
// `writeStylePages` clones each repository into website/.data/sources/ (or fetches it again when the clone is there),
// and writes the markdown of the pages to website/.data/generated/styles/. The collection `docs` reads that folder as
// it reads a folder of docs/. MAP_JR_SOURCES names a folder that has the three checkouts by their names, for work on
// the text of another repository: the build reads them as they are and fetches nothing.
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

export const generatedDir = resolve(import.meta.dirname, '../.data/generated');
export const stylesFolder = 'styles';
const sourcesDir = process.env.MAP_JR_SOURCES ? resolve(process.env.MAP_JR_SOURCES) : resolve(import.meta.dirname, '../.data/sources');

interface Source {
    name: string;
    branch: string;
}
const sources = {
    styles: {name: 'map-jr-styles', branch: 'main'},
    maputnik: {name: 'maputnik', branch: 'map-jr-main'},
    spec: {name: 'maplibre-style-spec', branch: 'map-jr-main'},
} satisfies Record<string, Source>;

const githubUrl = (source: Source, path = '') => `https://github.com/map-jr/${source.name}${path ? `/blob/${source.branch}/${path}` : ''}`;
const stylesBase = 'https://styles.map-jr.org/1/';

function fail(message: string): never {
    throw new Error('[map-jr-gl site] Styles: ' + message);
}

// The checkout of a repository, cloned or brought up to date. A fetch that fails keeps the clone that is there.
function checkout(source: Source): string {
    const dir = resolve(sourcesDir, source.name);
    if (process.env.MAP_JR_SOURCES) {
        if (!existsSync(dir)) fail(`MAP_JR_SOURCES has no folder "${source.name}". Clone https://github.com/map-jr/${source.name} (branch ${source.branch}) there.`);
        return dir;
    }
    const git = (...args: string[]) => execFileSync('git', args, {stdio: ['ignore', 'ignore', 'pipe']});
    try {
        if (existsSync(resolve(dir, '.git'))) {
            git('-C', dir, 'fetch', '--depth', '1', 'origin', source.branch);
            git('-C', dir, 'reset', '--hard', 'FETCH_HEAD');
        } else {
            mkdirSync(sourcesDir, {recursive: true});
            git('clone', '--depth', '1', '--branch', source.branch, `https://github.com/map-jr/${source.name}.git`, dir);
        }
    } catch (error) {
        if (!existsSync(resolve(dir, '.git'))) fail(`git could not clone https://github.com/map-jr/${source.name} (branch ${source.branch}): ${String((error as any).stderr ?? error).trim()}`);
        console.warn(`[map-jr-gl site] Styles: git could not fetch ${source.name}, so the site uses the clone in ${dir}.`);
    }
    return dir;
}

// The part of the markdown from the heading `heading` to the next heading of the same level or higher, without the
// heading line itself.
export function sectionOf(markdown: string, heading: string, file = 'README.md of map-jr/map-jr-styles'): string {
    const lines = markdown.split('\n');
    const start = lines.findIndex(line => line === heading);
    if (start < 0) fail(`${file} has no heading "${heading}", which the site reads. Restore the heading there, or change website/build/styles.ts.`);
    const level = heading.indexOf(' ');
    let fence = false;
    let end = start + 1;
    for (; end < lines.length; end++) {
        if (lines[end]!.startsWith('```')) fence = !fence;
        const match = !fence && /^(#+) /.exec(lines[end]!);
        if (match && match[1]!.length <= level) break;
    }
    return lines.slice(start + 1, end).join('\n').trim();
}

// The text of another repository is untrusted input (CLAUDE.md, "Definition of done" 8). Code (fences, indented code and
// code spans) stays as it is. Outside code:
// - `<`, `>` and `&` become entities, so that raw HTML shows as text; an autolink `<https://…>` becomes the bare URL;
// - every `{` becomes `\{`, so that no attributes of MDC (`**x**{style=…}`) attach to markup, and a `:` before a letter,
//   `:` or `[` becomes `\:`, so that no component of Nuxt Content (`::block`, `:inline[x]`) starts there;
// - a bare URL (`https://…`) stays as it is;
// - an image from a host other than those of `imageHosts` becomes a link.
// The marks of a quote at the start of a line stay. A fence opens and closes as in CommonMark, also after the marks of a
// quote or of a list item. Code spans pair backtick runs of equal length, over the lines of one paragraph.
const imageHosts = new Set(['github.com', 'raw.githubusercontent.com', 'styles.map-jr.org', 'map-jr.org']);
const imageAllowed = (url: string) => {
    if (!/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) return true;
    try { const u = new URL(url); return u.protocol === 'https:' && imageHosts.has(u.hostname); } catch { return false; }
};
function escapeText(text: string): string {
    return text.replace(/<(https?:\/\/[^>\s]+)>/g, '$1')
        .replace(/!\[([^\]]*)\]\(\s*<?([^)\s>]*)/g, (all, _alt: string, url: string) => imageAllowed(url) ? all : all.slice(1))
        .replace(/!\[/g, (all, offset: number, whole: string) => /^!\[[^\]]*\]\(/.test(whole.slice(offset)) ? all : '\\![')
        .split(/(https?:\/\/[^\s<>{}()[\]"'`]+)/).map((part, index) => index % 2 ? part
            : part.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\{/g, '\\{').replace(/:(?=[A-Za-z:[])/g, '\\:')).join('');
}
const codeSpan = /((?<![`\\])(`+)(?!`)[\s\S]*?(?<!`)\2(?!`))/;
export function safeMarkdown(markdown: string): string {
    const out: string[] = [];
    let fence: {char: string; length: number} | undefined;
    let paragraph: {quote: string; text: string}[] = [];
    let previous: 'blank' | 'code' | 'text' = 'blank';
    let list = false;
    const flush = () => {
        if (!paragraph.length) return;
        const texts = paragraph.map(line => line.text).join('\n').split(codeSpan)
            .filter((_, index) => index % 3 !== 2).map((part, index) => index % 2 ? part : escapeText(part)).join('').split('\n');
        paragraph.forEach((line, index) => out.push(line.quote + texts[index]));
        paragraph = [];
    };
    for (const line of markdown.split('\n')) {
        const quote = /^(\s*>\s?)*/.exec(line)![0];
        const inner = line.slice(quote.length).replace(/^(\s*([-*+]|\d{1,9}[.)])\s+)*/, '');
        const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(inner);
        if (fence) {
            if (marker && marker[1]![0] === fence.char && marker[1]!.length >= fence.length && !marker[2]!.trim()) fence = undefined;
            out.push(line);
            continue;
        }
        if (marker && !(marker[1]![0] === '`' && marker[2]!.includes('`'))) {
            flush();
            fence = {char: marker[1]![0]!, length: marker[1]!.length};
            out.push(line);
            previous = 'code';
            continue;
        }
        if (!line.slice(quote.length).trim()) { flush(); out.push(line); if (previous !== 'code') previous = 'blank'; continue; }
        // Indented code: four spaces or a tab after a blank line or after code, outside a list (where it continues an item).
        if (!quote && !list && /^( {4}|\t)/.test(line) && previous !== 'text') { flush(); out.push(line); previous = 'code'; continue; }
        if (/^\s*([-*+]|\d{1,9}[.)])\s/.test(line.slice(quote.length))) list = true;
        else if (!/^\s/.test(line)) list = false;
        paragraph.push({quote, text: line.slice(quote.length)});
        previous = 'text';
    }
    flush();
    return out.join('\n');
}

// A relative link of a file of another repository leads to the file on GitHub.
export function absoluteLinks(markdown: string, source: Source): string {
    return markdown.replace(/\]\((?![a-z][a-z0-9+.-]*:|\/|#)([^)\s]+)\)/gi, (_, path: string) => `](${githubUrl(source, path)})`);
}

// The cells of a row of a markdown table.
const cells = (row: string) => row.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim());
const table = (rows: string[][]) => rows.map(row => `| ${row.join(' | ')} |`).join('\n');

export interface StyleRow {
    // The file name without ".json", such as "elevation-zero".
    name: string;
    title: string;
    // The cell of MapLibre GL JS: a link to a style of map-jr-styles or of OpenFreeMap.
    maplibre: string;
    text: string;
}

// The rows of the table under "## The styles" of the README. "〃" repeats the text of the row above.
export function styleRows(readme: string): StyleRow[] {
    const rows = sectionOf(readme, '## The styles').split('\n').filter(line => line.startsWith('|')).slice(2).map(cells);
    let previous = '';
    return rows.map(([title = '', link = '', maplibre = '', text = '']) => {
        const name = /\/1\/([\w-]+)\.json\)/.exec(link)?.[1] ?? fail(`the row "${title}" of the table of the styles has no link to ${stylesBase}<name>.json.`);
        if (text !== '〃') previous = text;
        return {name, title, maplibre, text: previous};
    });
}

const frontmatter = (fields: Record<string, string>) => `---\n${Object.entries(fields).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n')}\n---\n\n`;

// A style of map-jr-styles itself has its own version for MapLibre GL JS; a copy of a style of OpenFreeMap has not.
const isOwn = (row: StyleRow) => row.maplibre.includes(`${stylesBase}maplibre/`);
// A style as the demo of /styles shows it (website/app/components/StyleDemo.vue). Every field is plain text, which the
// component shows as text.
export interface StyleChoice {
    name: string;
    title: string;
    // The text of the style in the table of the README.
    text: string;
    url: string;
    // A style of map-jr-styles itself, and not a copy of a style of OpenFreeMap.
    own: boolean;
    // The properties of the global state that the style reads.
    reads: string[];
    // Whether the style turns 3D terrain on. Absent for a style with no source `terrarium`, which has no elevation data.
    terrain?: boolean;
    // The style shows the globe.
    globe: boolean;
}

// A cell of the README after `safeMarkdown`, as plain text: a markdown link keeps its text.
export const plainText = (cell: string) => cell.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*_]/g, '').replace(/\\(.)/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();

export function styleChoice(row: StyleRow, style: any): StyleChoice {
    return {
        name: row.name, title: plainText(row.title), text: plainText(row.text), url: stylesBase + row.name + '.json', own: isOwn(row),
        reads: Object.keys(style?.state ?? {}),
        ...(style?.sources?.terrarium ? {terrain: !!style.terrain} : {}),
        globe: style?.projection?.type === 'globe',
    };
}

// The address of a style on /styles.
export const styleAddress = (name: string) => `/styles?style=${encodeURIComponent(name)}`;

// The section `heading` of the README, or an empty text when the README does not have it.
const optionalSection = (readme: string, heading: string) => readme.includes(`\n${heading}\n`) ? sectionOf(readme, heading) : '';

// The page /styles: the introduction, the demo of the styles, and the use of the styles, without the parts for those
// who release and build them. The README is after `safeMarkdown`.
export function indexPage(readme: string, rows: StyleRow[]): string {
    // The demo takes the place of the image of the README and of its link to this page. A comment of the README is for
    // those who edit it.
    readme = readme.replace(/&lt;!--[\s\S]*?--&gt;\n*/g, '');
    const intro = readme.slice(readme.indexOf('\n') + 1, readme.indexOf('\n## ')).trim().split(/\n{2,}/)
        .filter(paragraph => !paragraph.startsWith('![')).map(paragraph => paragraph.replace(/ To compare the styles on a live map, see\s+\[Styles\]\([^)]*\)[^.]*\.[^.]*\./, '')).join('\n\n');
    // The styles of map-jr-styles come first, in a table. The copies of the styles of OpenFreeMap follow as a short list
    // (the owner's decision in #1129): they are the styles of OpenFreeMap with the sprite inside.
    const own = rows.filter(row => isOwn(row));
    const copies = rows.filter(row => !isOwn(row));
    const styles = [
        table([['Style', 'Description'], ['---', '---'], ...own.map(row => [`[${row.title}](${styleAddress(row.name)})`, `${row.text} [${row.name}.json](${stylesBase}${row.name}.json)`])]),
        ...(copies.length ? ['', `Map Jr. also serves copies of the styles of [OpenFreeMap](https://openfreemap.org), with the icons inside the style: ${copies.map(row => `[${row.title.replace(/^OpenFreeMap /, '')}](${styleAddress(row.name)})`).join(', ')}.`] : [])].join('\n');
    const settings = optionalSection(readme, '## Change what a style shows');
    const additions = optionalSection(readme, '## Features beyond MapLibre styles');
    const body = ['# Styles', '', intro, '',
        '::style-demo', '::', '',
        '## Styles and their URLs', '', styles, '', '## Use a style', '', sectionOf(readme, '## Use'), '',
        ...settings ? ['## Change what a style shows', '', settings, ''] : [],
        ...additions ? ['## Features beyond MapLibre styles', '', additions, ''] : [],
        '## Make your own version of a style', '', 'You can open a style in Maputnik, a visual editor, and change its colors and layers. See [Editing a style](/styles/editing) to open a style in the Maputnik of Map Jr. GL, and [Style spec additions](/styles/spec) for everything that Map Jr. GL reads beyond the MapLibre style specification.', '',
        '## Attribution and licenses', '', sectionOf(readme, '## Sources and licences'), ''].join('\n')
        .replaceAll('[Map Jr. GL](https://map-jr.org)', 'Map Jr. GL').replace(/\]\(https:\/\/map-jr\.org(\/[^)\s]*)\)/g, ']($1)');
    return frontmatter({editUrl: githubUrl(sources.styles, 'README.md')}) + absoluteLinks(body, sources.styles);
}

// The page /styles/editing: the note on the fork of Maputnik, and the steps of map-jr-styles.
export function editingPage(maputnik: string, readme: string): string {
    const note = /^> \*\*This is the Map Jr\. GL fork of Maputnik\.\*\*[\s\S]*?(?=\n\n|\n[^>])/m.exec(maputnik)?.[0] ?? fail('README.md of map-jr/maputnik (branch map-jr-main) has no note "This is the Map Jr. GL fork of Maputnik."');
    const body = ['# Editing a style', '', '## The Maputnik of Map Jr. GL', '', absoluteLinks(note.replace(/^> ?/gm, ''), sources.maputnik), '',
        '## Editing a style of map-jr-styles', '', absoluteLinks(sectionOf(readme, '## Editing a style with Maputnik'), sources.styles), ''].join('\n');
    return frontmatter({editUrl: githubUrl(sources.maputnik, 'README.md')}) + body;
}

// The page /styles/spec, from docs/map-jr.md of the fork of the style specification: the additions of the fork. The
// heading of that file gives way to the heading of the page, and the rest is escaped.
export const specFile = 'docs/map-jr.md';
export function specPage(markdown: string): string {
    const lines = markdown.split('\n');
    let fence = false;
    const start = lines.findIndex(line => {
        if (/^\s*(```|~~~)/.test(line)) fence = !fence;
        return !fence && line.startsWith('# ');
    });
    if (start > 0 && lines.slice(0, start).some(line => line.trim())) fail(`${specFile} of map-jr/maplibre-style-spec (branch ${sources.spec.branch}) has text before its heading "# ...", which the site would leave out. Start the file with the heading.`);
    if (start < 0) fail(`${specFile} of map-jr/maplibre-style-spec (branch ${sources.spec.branch}) has no heading "# ...", which the site reads. Restore the heading there, or change website/build/styles.ts.`);
    const body = ['# Style spec additions', '',
        `The [Maputnik of Map Jr. GL](/styles/editing) validates styles with a fork of the MapLibre style specification, [map-jr/maplibre-style-spec](${githubUrl(sources.spec)}) (branch \`${sources.spec.branch}\`). This page is \`${specFile}\` of the fork.`, '',
        safeMarkdown(lines.slice(start + 1).join('\n').trim()), ''].join('\n');
    return frontmatter({editUrl: githubUrl(sources.spec, specFile)}) + body;
}

// Fetches the three repositories and writes the pages. It runs once for each start of Nuxt,
// and returns the styles for the demo of /styles.
let written: StyleChoice[] | undefined;
export function writeStylePages(): StyleChoice[] {
    if (written) return written;
    const stylesDir = checkout(sources.styles);
    const readme = safeMarkdown(readFileSync(resolve(stylesDir, 'README.md'), 'utf8'));
    const maputnik = safeMarkdown(readFileSync(resolve(checkout(sources.maputnik), 'README.md'), 'utf8'));
    const specPath = resolve(checkout(sources.spec), specFile);
    if (!existsSync(specPath)) fail(`map-jr/maplibre-style-spec (branch ${sources.spec.branch}) has no ${specFile}, which the site reads for /styles/spec. Restore the file there, or change website/build/styles.ts.`);
    const spec = readFileSync(specPath, 'utf8');
    const rows = styleRows(readme);
    const built = new Set(readdirSync(resolve(stylesDir, 'dist/styles')));
    const choices = rows.map(row => {
        if (!built.has(row.name + '.json')) fail(`the table of the styles names "${row.name}", and dist/styles/ has no ${row.name}.json.`);
        const style = JSON.parse(readFileSync(resolve(stylesDir, 'dist/styles', row.name + '.json'), 'utf8'));
        return styleChoice(row, style);
    });

    const out = resolve(generatedDir, stylesFolder);
    rmSync(out, {recursive: true, force: true});
    mkdirSync(out, {recursive: true});
    const pages: Record<string, string> = {'index.md': indexPage(readme, rows), 'editing.md': editingPage(maputnik, readme), 'spec.md': specPage(spec)};
    for (const [file, text] of Object.entries(pages)) writeFileSync(resolve(out, file), text);
    return written = choices;
}
