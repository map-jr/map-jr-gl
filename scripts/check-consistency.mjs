// Checks that the parts of the project that must agree do agree. A feature often needs the same change in several
// places (the description, each adapter, the documents, the examples), and one of them is easily forgotten.
// Run by `pnpm test`. Each failure says which file to change.
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CDN_URL, cdnFiles} from './cdn-urls.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = f => readFileSync(path.join(root, f), 'utf8');
const failures = [];
const fail = (where, what) => failures.push(`${where}: ${what}`);

/** The field names of an interface in a source file. */
function fields(source, name) {
    const start = source.indexOf(`export interface ${name}`);
    if (start < 0) throw new Error(`interface ${name} not found`);
    const body = source.slice(source.indexOf('{', start) + 1, source.indexOf('\n}', start));
    // Comments can hold words with a colon after them: take them out first.
    let text = body.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    // (Only the fields of the interface itself: the fields of an object type inside it are taken out.)
    for (let before = ''; before !== text;) { before = text; text = text.replace(/\{[^{}]*\}/g, ''); }
    return [...text.matchAll(/(?:^|;)\s*([a-zA-Z]\w*)\??[:(]/gm)].map(m => m[1]);
}
const kebab = s => s.replace(/[A-Z]/g, c => '-' + c.toLowerCase());

// 1. Each field of the description is in the reference of the description.
const host = read('src/page/host.ts'), spec = [...new Set([...fields(host, 'MapSetup'), ...fields(host, 'MapDescription')])];
const descriptionDoc = read('docs/reference/description.md'), mapDoc = read('docs/reference/map.md'), exportsDoc = read('docs/reference/exports.md'), eventsDoc = read('docs/reference/events.md');
for (const f of spec) if (!descriptionDoc.includes('`' + f + '`')) fail('docs/reference/description.md', `the field \`${f}\` of the description (src/page/host.ts) is not mentioned`);

// 2. Each field of the description is a prop (or an event) of the Vue component, and is in its document.
//    A field that Vue gives in another way is named here with the reason.
const vueOther = {style: 'the prop mapStyle', onViewChange: 'v-model:view', onColorSchemeChange: 'v-model:color-scheme', onClick: 'the event click', onFeatureDrag: 'the event featuredrag', onFollowEnd: 'the event followend', onError: 'the event error'};
const vue = read('src/vue.ts'), vueDoc = read('docs/reference/vue.md');
// The props of MapJr: other components of the file have props too, so the slice starts at the name (#716).
const mapJr = vue.indexOf("name: 'MapJr'");
if (mapJr < 0) throw new Error("src/vue.ts: the component name: 'MapJr' is not found");
const props = vue.slice(vue.indexOf('    props: {', mapJr), vue.indexOf('    emits: {', mapJr));
for (const f of spec) {
    if (vueOther[f]) continue;
    if (!new RegExp(`(^|[\\s,{])${f}:`, 'm').test(props)) fail('src/vue.ts', `the component MapJr has no prop for the field \`${f}\` of the description`);
    if (!vueDoc.includes('`' + kebab(f) + '`') && !vueDoc.includes('`' + f + '`') && !vueDoc.includes(':' + kebab(f)) && !vueDoc.includes(kebab(f) + '=')) fail('docs/reference/vue.md', `the prop \`${kebab(f)}\` is not mentioned`);
}

// 2b. Each field of the description is a property or an attribute of the element <map-jr> (src/element.ts, and the
//     table of attributes in src/page/element-attributes.ts), and is in docs/reference/element.md. A field that the element gives in
//     another way is named here with the word that the document must have.
const elementOther = {nonce: 'nonce', onViewChange: 'map-viewchange', onColorSchemeChange: 'map-colorschemechange', onClick: 'map-click', onFeatureDrag: 'map-featuredrag', onFollowEnd: 'map-followend', onError: 'map-error'};
{
    const element = read('src/element.ts'), elementDoc = read('docs/reference/element.md');
    const properties = element.match(/const PROPERTIES = \[([^\]]*)\]/)?.[1] ?? '', attributes = read('src/page/element-attributes.ts').match(/export const ATTRIBUTES = \{([^}]*)\}/)?.[1] ?? '';
    for (const f of spec) {
        const prop = f === 'style' ? 'mapStyle' : f, attr = f === 'style' ? 'map-style' : kebab(f);
        if (elementOther[f]) { if (!elementDoc.includes('`' + elementOther[f] + '`')) fail('docs/reference/element.md', `\`${elementOther[f]}\` (the field \`${f}\` of the description) is not mentioned`); continue; }
        if (!properties.includes(`'${prop}'`) && !new RegExp(`(^|[\\s,{])${f}:`).test(attributes)) fail('src/element.ts', `the element <map-jr> has no property (PROPERTIES) and no attribute (ATTRIBUTES in src/page/element-attributes.ts) for the field \`${f}\` of the description`);
        if (!elementDoc.includes('`' + prop + '`') && !elementDoc.includes('`' + attr + '`')) fail('docs/reference/element.md', `the property \`${prop}\` (the field \`${f}\` of the description) is not mentioned`);
    }
}

// 3. Each member of the map object of the main API is in the reference of the map.
for (const m of fields(host, 'MapInstance')) if (!mapDoc.includes(m)) fail('docs/reference/map.md', `the member \`${m}\` of the map (MapInstance in src/page/host.ts) is not mentioned`);

// 3b. Each value that the main entry exports (not the types) is in the reference of the exports.
for (const [, list] of read('src/index.ts').matchAll(/^export \{([^}]*)\}/gm)) {
    for (const name of list.split(',').map(s => s.trim()).filter(s => s && !s.startsWith('type '))) if (!exportsDoc.includes('`' + name + '`') && !exportsDoc.includes(name + '(')) fail('docs/reference/exports.md', `the export \`${name}\` of src/index.ts is not mentioned`);
}

// 4. Each example has its seven forms (#1115). (run.html is the harness page, not an example.)
const examples = readdirSync(path.join(root, 'examples')).filter(f => /\.(js|vue|jsx|svelte|html)$/.test(f) && f !== 'run.html');
for (const row of new Set(examples.map(f => f.split('.')[0]))) {
    // The one exception: an example of <MapJrImage>, a component that only the module for Nuxt has, is only its Nuxt form (#3395).
    if (examples.filter(f => f.split('.')[0] === row).join() === row + '.nuxt.vue' && read(`examples/${row}.nuxt.vue`).includes('<MapJrImage')) continue;
    for (const ext of ['.js', '.compat.js', '.vue', '.nuxt.vue', '.jsx', '.svelte', '.html']) if (!examples.includes(row + ext)) fail('examples', `the example "${row}" has no ${ext} form`);
}

// 5. Each entry of the package has its source file, and a document names it.
const pkg = JSON.parse(read('package.json')), docs = ['README.md', ...readdirSync(path.join(root, 'docs'), {recursive: true}).filter(f => f.endsWith('.md')).map(f => 'docs/' + f.split(path.sep).join('/')).sort()];
const allDocs = docs.map(read).join('\n');
for (const entry of Object.keys(pkg.exports ?? {})) {
    if (entry === '.' || entry === './package.json') continue;
    const name = '@map-jr/map-jr-gl' + entry.slice(1);
    if (!allDocs.includes(name)) fail('docs', `no document mentions the entry \`${name}\` (package.json "exports")`);
}

// 5b. Each event of the map (MapEvents in src/page/host.ts) is in the reference of the events, and the documents
//     of the adapters say how an event is passed on.
{
    const start = host.indexOf('export interface MapEvents'), block = host.slice(start, host.indexOf('\n}', start));
    const names = new Set([...block.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/'([a-z.]+)'|^\s+([a-z.]+):/gm)].map(m => m[1] ?? m[2]));
    for (const drop of ['boxzoomstart', 'boxzoomcancel', 'boxzoomend', 'click', 'wheel', 'stats', 'styleimagemissing', 'terrain', 'geolocate', 'error']) names.add(drop);
    for (const name of names) if (!eventsDoc.includes('`' + name + '`')) fail('docs/reference/events.md', `the event \`${name}\` of the map (MapEvents in src/page/host.ts) is not in the table of events`);
    for (const [file, word] of [['docs/reference/vue.md', '@moveend'], ['docs/reference/react.md', 'onMoveend'], ['docs/reference/svelte.md', 'listen('], ['docs/reference/element.md', 'map-moveend']]) if (!read(file).includes(word)) fail(file, `the document does not say how an event of the map reaches the application (expected "${word}")`);
}

// 6. Links between the documents, in every folder of docs/, lead to files that exist.
for (const doc of [...docs, 'CLAUDE.md', 'CONTRIBUTING.md'].filter(f => existsSync(path.join(root, f)))) {
    for (const [, target] of read(doc).matchAll(/\]\((?!https?:|#|mailto:)([^)#\s]+)(?:#[^)]*)?\)/g)) {
        if (!existsSync(path.join(root, path.dirname(doc), target))) fail(doc, `the link to ${target} leads to no file`);
    }
}

// 7. Each number of a text and each kind of a check in src/page/mistakes.ts is taken once. Two branches that take the
//    same number merge with no conflict when they add different lines, and the later text would replace the other.
//    A new text or kind takes the number of its issue (see the comment in src/page/mistakes.ts), so branches do not meet.
{
    const m = read('src/page/mistakes.ts'), once = (what, numbers) => {
        const seen = new Set();
        for (const n of numbers) { if (seen.has(n)) fail('src/page/mistakes.ts', `the ${what} ${n} is taken twice. Give the newer one the number of its issue.`); seen.add(n); }
    };
    once('text', [...m.matchAll(/\/\* (\d+) \*\/ (?:\(|\w+ =>)|^texts\[(\d+)\] =/gm)].map(x => x[1] ?? x[2]));
    // The list of the fields of the description, which warns for any other field (#524), agrees with src/page/host.ts.
    const list = new Set(JSON.parse('[' + (m.match(/const descriptionFields = new Set\(\[([^\]]*)\]/)?.[1] ?? '').replaceAll("'", '"') + ']'));
    for (const f of spec) if (!list.has(f)) fail('src/page/mistakes.ts', `the field \`${f}\` of the description is not in descriptionFields, so it would warn as unknown`);
    for (const f of list) if (!spec.includes(f)) fail('src/page/mistakes.ts', `descriptionFields has \`${f}\`, which is not a field of the description in src/page/host.ts`);
    // The list of the options of overlay(), which warns for any other option (#1647), agrees with src/page/host.ts.
    const overlay = JSON.parse('[' + (m.match(/const overlayOptions = \[([^\]]*)\]/)?.[1] ?? '').replaceAll("'", '"') + ']'), given = fields(host, 'OverlayOptions');
    if (overlay.join() !== given.join()) fail('src/page/mistakes.ts', `overlayOptions is [${overlay.join(', ')}], but OverlayOptions in src/page/host.ts has ${given.join(', ')}`);
    once('check kind', [...m.matchAll(/kind === (\d+)\)/g)].map(x => x[1]));
}

// 8. A CDN URL (unpkg, jsdelivr) of the package in the documents, the examples and the site names the version of package.json.
for (const file of cdnFiles(root)) {
    read(file).split('\n').forEach((line, i) => {
        for (const [url, , version] of line.matchAll(CDN_URL)) {
            if (version !== pkg.version) fail(`${file}:${i + 1}`, `the URL ${url} names version ${version}. Run "node scripts/cdn-urls.mjs", which writes ${pkg.version}, the version of package.json.`);
        }
    });
}

// 9. Each path src/….ts that a document, a script or a file of src/ names is a file that exists, so that a file that
// moves to another folder or gets another name leaves no stale path (#104). A path written from a script (`../src/x.ts`)
// counts from the root. A path of another project, which can have a folder src/ too, is in OTHER_PROJECTS with the
// name of the file that names it. (This file is not read: its own examples are not paths.)
const OTHER_PROJECTS = new Set([
    'similarity-scan.md src/types.ts', // of maplibre-contour
    'maplibre-behavior.md src/ui/default_locale.ts', // of MapLibre GL JS
    'map.ts src/ui/handler/mouse.ts', // of MapLibre GL JS
]);
const filesOf = dir => readdirSync(path.join(root, dir), {recursive: true}).map(f => dir + '/' + f.split(path.sep).join('/'));
const naming = [...docs, 'CLAUDE.md', 'CONTRIBUTING.md', 'build.mjs', ...filesOf('scripts').filter(f => /\.(mjs|js|ts)$/.test(f) && f !== 'scripts/check-consistency.mjs'), ...filesOf('src').filter(f => f.endsWith('.ts'))];
let srcPaths = 0;
for (const file of naming.filter(f => existsSync(path.join(root, f)))) {
    read(file).split('\n').forEach((line, i) => {
        for (const [written] of line.matchAll(/(?<![\w./@-])(?:\.\.\/)*src\/(?:[\w-]+\/)*[\w.-]+\.ts\b/g)) {
            const at = written.replace(/^(\.\.\/)+/, '');
            srcPaths++;
            if (!existsSync(path.join(root, at)) && !OTHER_PROJECTS.has(`${path.basename(file)} ${at}`))
                fail(`${file}:${i + 1}`, `names ${written}, and ${at} does not exist. Write the path that the file has now, or add the path to OTHER_PROJECTS in scripts/check-consistency.mjs when it is a file of another project.`);
        }
    });
}

// 9b. Each file of docs/ that AGENTS.md (which ships in the package), a message (docs/reference/messages.md has the texts) or a
// file of src/ names is a file that exists (#5327).
for (const file of ['AGENTS.md', 'docs/reference/messages.md', ...filesOf('src').filter(f => f.endsWith('.ts'))]) {
    read(file).split('\n').forEach((line, i) => {
        for (const [at] of line.matchAll(/(?<![\w-])docs\/(?:[\w-]+\/)*[\w.-]+\.(?:md|json|yml)\b/g))
            if (!existsSync(path.join(root, at))) fail(`${file}:${i + 1}`, `names ${at}, which does not exist. Write the path that the file has now.`);
    });
}

// 10. The folders of src/ keep their meaning (#104, #3048): a file of engine/, tiles/, style/, labels/ or geo/ imports no
// value (a type is allowed) from page/, controls/ or compat/, so that the engine and the tile workers do not depend on the
// page or on the compat entry; and only src/maplibre-compat.ts (and the files of compat/) import a value from compat/.
// The scan reads `import` and `export … from` statements and `import()` calls with regular expressions; the fixture at the
// end of the block proves that it finds a bad import.
const LOW = ['engine', 'tiles', 'style', 'labels', 'geo'], HIGH = ['page', 'controls', 'compat'];
/** The specifiers of the value imports of a source text: `import type` and a list of only `type` names are not values. */
function valueImports(source) {
    const text = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''), found = [];
    const typesOnly = list => !list.split(',').map(x => x.trim()).filter(Boolean).some(x => !x.startsWith('type '));
    for (const m of text.matchAll(/^\s*(import|export)\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]/gm)) {
        if (m[2]) continue;
        const clause = m[3].trim(), braces = clause.match(/^\{([^}]*)\}$/);
        if (braces && typesOnly(braces[1])) continue;
        found.push(m[4]);
    }
    for (const m of text.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)) found.push(m[1]);
    for (const m of text.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)) found.push(m[1]);
    return found;
}
/** The rules above for the file `file` (a path from the root) with the text `source`: a list of what is wrong. */
function crossings(file, source) {
    const out = [], own = file.split('/')[1], bad = [];
    for (const spec of valueImports(source)) {
        if (!spec.startsWith('.')) continue;
        const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), spec)), folder = target.split('/')[1];
        if (LOW.includes(own) && HIGH.includes(folder)) bad.push([spec, `a file of src/${own}/ must not import a value from src/${folder}/`]);
        else if (folder === 'compat' && own !== 'compat' && file !== 'src/maplibre-compat.ts') bad.push([spec, 'only src/maplibre-compat.ts imports a value from src/compat/']);
    }
    for (const [spec, why] of bad) out.push(`${file}: imports a value from "${spec}", but ${why}. Import a type with \`import type\`, or move the code.`);
    return out;
}
{
    const fixture = [
        crossings('src/engine/x.ts', "import {a} from '../page/map.ts';"), crossings('src/tiles/x.ts', "import {type A, b} from '../controls/controls.ts';"),
        crossings('src/geo/x.ts', "export * from '../compat/clock.ts';"), crossings('src/page/x.ts', "const m = await import('../compat/clock.ts');"),
        crossings('src/engine/x.ts', "import type {A} from '../page/map.ts';\nimport {type B} from '../page/map.ts';\n// import {c} from '../page/map.ts';"),
    ].map(l => l.length);
    if (fixture.join() !== '1,1,1,1,0') fail('scripts/check-consistency.mjs', `the scan of imports across folders gave ${fixture.join()} for its fixture, not 1,1,1,1,0`);
}
let imports = 0;
for (const file of filesOf('src').filter(f => f.endsWith('.ts'))) { imports += valueImports(read(file)).length; for (const line of crossings(file, read(file))) fail(file, line.slice(file.length + 2)); }

if (failures.length) { console.error('FAIL  the parts of the project do not agree:\n' + failures.map(f => '  - ' + f).join('\n')); process.exit(1); }
console.log(`ok    consistency: ${spec.length} fields of the description, ${fields(host, 'MapInstance').length} members of the map, ${docs.length} documents, ${srcPaths} paths of src/, ${imports} value imports checked`);
