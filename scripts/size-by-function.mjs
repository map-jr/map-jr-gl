// Says which source files and which functions of src/ the bytes of a built file belong to, from the source map beside
// the file. `pnpm test:size` says how large a built file is; this says where its bytes are, and with --base where they
// grew. Run after `pnpm build`.
//
//   node scripts/size-by-function.mjs [file...] [options]
//
//   file               a file of dist/, or a group of files: `worker` (map-jr-gl-worker.js, the default), `page` (the
//                      files that map-jr-gl.js loads up front) or `compat` (those of map-jr-gl-maplibre-compat.js)
//   --by=file          one line for each source file, in place of one line for each function
//   --top=<n>          the number of lines (40)
//   --filter=<regex>   only the lines whose name matches, for example --filter='placement\.ts'
//   --base=<folder>    another folder of built files (dist/ of the commit to compare with): each line then has the bytes
//                      of both builds, and the lines with the largest growth come first
//   --without=<regex>  prints the gzip bytes that each file loses when the code of the matching lines is taken out, for
//                      example --without='geo\.ts :: Transform\.(cover|farZ)$'
//   --json=<file>      writes every line as JSON
//
// A line is named `<source file> :: <unit>`. A unit is a function or a constant at the top of a file, a member of a
// class (`Engine.frame`), or a property of a large object literal (`BUILTIN.line`). The source file has its path below
// src/. "min" is the count of characters of minified code. "gzip alone" is the gzip size of that code on its own: it
// says how well the code compresses, and the values of several lines do not add up to the gzip size of the file. The
// result of --without is exact for the file as it is built.
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createRequire} from 'node:module';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

// (On Windows, a module can be imported by a file URL only, not by a path with a drive letter.)
const {parseAst} = await import(pathToFileURL(createRequire(createRequire(import.meta.url).resolve('vite')).resolve('rolldown/parseAst')).href);

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const DIGIT = Object.fromEntries([...BASE64].map((c, i) => [c, i]));

/** The segments of one line of the `mappings` of a source map: each is the list of its numbers (VLQ, base 64). */
export function decodeLine(line) {
    const out = [];
    let segment = [], value = 0, shift = 0;
    for (const ch of line) {
        if (ch === ',') { out.push(segment); segment = []; continue; }
        const digit = DIGIT[ch];
        value += (digit & 31) << shift;
        if (digit & 32) shift += 5;
        else { segment.push(value & 1 ? -(value >> 1) : value >> 1); value = 0; shift = 0; }
    }
    if (segment.length) out.push(segment);
    return out;
}

/** The units of a source file: `[start, end, name]` for each, with the members of a class before the class. */
export function unitsOf(text, file) {
    let ast;
    try { ast = parseAst(text, {lang: /\.[cm]?ts$/.test(file) ? 'ts' : 'js'}, file); } catch { return []; }
    const list = [], keyName = k => k?.name ?? k?.value ?? '?';
    for (let n of ast.body) {
        if (n.type === 'ExportNamedDeclaration' || n.type === 'ExportDefaultDeclaration') n = n.declaration ?? n;
        if (n.type === 'ClassDeclaration') {
            for (const m of n.body.body) list.push([m.start, m.end, `${n.id.name}.${m.type === 'StaticBlock' ? 'static' : keyName(m.key)}`]);
            list.push([n.start, n.end, `${n.id.name} (the rest of the class)`]);
        } else if (n.type === 'FunctionDeclaration') list.push([n.start, n.end, `${n.id.name}()`]);
        else if (n.type === 'VariableDeclaration') for (const d of n.declarations) {
            const name = d.id.name ?? '{…}';
            // (A large table, such as the shaders of the renderer, has a line for each of its properties.)
            if (d.init?.type === 'ObjectExpression' && d.end - d.start > 3000) for (const p of d.init.properties) list.push([p.start, p.end, `${name}.${keyName(p.key)}`]);
            list.push([d.start, d.end, name]);
        } else list.push([n.start, n.end, '(top of the file)']);
    }
    return list;
}

/** The name of a source of a source map as the lines print it: below src/, or the package of node_modules. */
const sourceName = s => s.replace(/^(\.\.\/)+/, '').replace(/^src\//, '').replace(/^.*node_modules\//, '');

/**
 * The pieces of a built file, in the order of the file: `{start, end, key}` with the offsets in `code` and the name of
 * the line that the piece belongs to. A piece that the source map does not map (the wrapper of the bundler) has the
 * key `(no source)`. `map` is the parsed source map of the file, with `sourcesContent`.
 */
export function piecesOf(code, map) {
    const units = map.sources.map((s, i) => {
        const text = map.sourcesContent?.[i];
        if (text == null) return null;
        const lineStart = [0];
        for (let k = 0; k < text.length; k++) if (text[k] === '\n') lineStart.push(k + 1);
        return {lineStart, list: unitsOf(text, s)};
    });
    const pieces = [], lines = code.split('\n'), mappings = map.mappings.split(';');
    let source = 0, sourceLine = 0, sourceColumn = 0, base = 0;
    for (let i = 0; i < lines.length; i++) {
        const text = lines[i], marks = [];
        let column = 0;
        for (const s of decodeLine(mappings[i] ?? '')) {
            column += s[0];
            if (s.length >= 4) { source += s[1]; sourceLine += s[2]; sourceColumn += s[3]; marks.push([column, source, sourceLine, sourceColumn]); } else marks.push([column, -1]);
        }
        const first = marks[0]?.[0] ?? text.length;
        if (first > 0) pieces.push({start: base, end: base + first, key: '(no source)'});
        for (let k = 0; k < marks.length; k++) {
            const [at, src, line, col] = marks[k], end = k + 1 < marks.length ? marks[k + 1][0] : text.length;
            if (end <= at) continue;
            let key = '(no source)';
            if (src >= 0) {
                const u = units[src], offset = u ? u.lineStart[line] + col : -1, hit = u?.list.find(x => offset >= x[0] && offset < x[1]);
                key = `${sourceName(map.sources[src])} :: ${hit ? hit[2] : '(top of the file)'}`;
            }
            pieces.push({start: base + at, end: base + end, key});
        }
        base += text.length + 1;
    }
    return pieces;
}

/** The code of each line of the report: a map from the key to the text of its pieces, joined. */
export function codeByKey(code, pieces, by = 'function') {
    const out = new Map();
    for (const p of pieces) {
        const key = by === 'file' ? p.key.split(' :: ')[0] : p.key;
        out.set(key, (out.get(key) ?? '') + code.slice(p.start, p.end));
    }
    return out;
}

/** A file of `dir` and the files that it imports when it loads (not the ones that it imports on demand). */
export function withStaticImports(dir, file, seen = new Set()) {
    if (seen.has(file)) return seen;
    seen.add(file);
    const code = readFileSync(path.join(dir, file), 'utf8');
    for (const m of code.matchAll(/(?:import|export)\s*(?:[^'"()]*?from\s*)?["']\.\/([^"']+)["']/g)) withStaticImports(dir, m[1], seen);
    return seen;
}

/** The files of `dir` that an argument names: a group, or a file whose name can have another hash in another build. */
export function filesOf(dir, arg) {
    if (arg === 'worker') return ['map-jr-gl-worker.js'];
    if (arg === 'page') return [...withStaticImports(dir, 'map-jr-gl.js')];
    if (arg === 'compat') return [...withStaticImports(dir, 'map-jr-gl-maplibre-compat.js')];
    const name = path.basename(arg), plain = f => f.replace(/-[\w-]{8}\.js$/, '.js');
    const found = readdirSync(dir).filter(f => f.endsWith('.js') && (f === name || plain(f) === plain(name)));
    if (!found.length) throw new Error(`size-by-function.mjs: ${dir} has no file ${name}. Run \`pnpm build\`, or name a file of dist/, worker, page or compat.`);
    return found.includes(name) ? [name] : found;
}

/** The lines of a group of files of one build: a map from the key to `{min, gzip}`, and the totals. */
export function report(dir, files, by) {
    const text = new Map();
    let min = 0, gzip = 0;
    for (const f of files) {
        const code = readFileSync(path.join(dir, f), 'utf8');
        let map;
        try { map = JSON.parse(readFileSync(path.join(dir, f + '.map'), 'utf8')); } catch { continue; } // (a file that only passes exports on has no map)
        for (const [key, t] of codeByKey(code, piecesOf(code, map), by)) text.set(key, (text.get(key) ?? '') + t);
        min += code.length; gzip += gzipSync(code).length;
    }
    return {min, gzip, lines: new Map([...text].map(([key, t]) => [key, {min: t.length, gzip: gzipSync(t).length}]))};
}

/** The gzip bytes that a built file loses without the pieces whose key matches. */
export function without(code, pieces, pattern) {
    let kept = '', taken = 0, at = 0;
    for (const p of pieces) {
        kept += code.slice(at, p.start); at = p.end;
        if (pattern.test(p.key)) taken += p.end - p.start; else kept += code.slice(p.start, p.end);
    }
    kept += code.slice(at);
    return {min: taken, gzip: gzipSync(code).length - gzipSync(kept).length};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const args = process.argv.slice(2), option = (name, fallback) => args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
    const known = ['by', 'top', 'filter', 'base', 'without', 'json', 'help'], unknown = args.find(a => a.startsWith('--') && !known.includes(a.slice(2).split('=')[0]));
    if (unknown || args.includes('--help')) {
        console.error(`${unknown ? `size-by-function.mjs: the option ${unknown} is not known.\n` : ''}Use: node scripts/size-by-function.mjs [worker|page|compat|<file of dist/>...] [--by=file] [--top=<n>] [--filter=<regex>] [--base=<folder>] [--without=<regex>] [--json=<file>]`);
        process.exit(unknown ? 1 : 0);
    }
    const by = option('by', 'function'), top = +option('top', 40), filter = new RegExp(option('filter', '')), base = option('base'), json = [];
    const stop = message => { console.error(`size-by-function.mjs: ${message}`); process.exit(1); };
    if (!(top >= 0)) stop(`--top=${option('top')} is not a number. Write a count of lines, for example --top=40.`);
    if (by !== 'function' && by !== 'file') stop(`--by=${by} is not known. Write --by=file, or leave it out for one line for each function.`);
    if (!existsSync('dist')) stop('there is no folder dist/ here. Run `pnpm build` first, in the folder of the repository.');
    if (base && !existsSync(base)) stop(`--base=${base} is not a folder. Give a folder of built files (dist/ of the commit to compare with).`);
    const names = args.filter(a => !a.startsWith('--'));
    const pad = (v, n = 8) => String(v).padStart(n);
    for (const arg of names.length ? names : ['worker']) {
        const files = filesOf('dist', arg), now = report('dist', files, by);
        console.log(`\n${arg} (${files.join(', ')}): ${now.min} min, ${now.gzip} gzip`);
        if (option('without')) {
            for (const f of files) {
                const code = readFileSync(path.join('dist', f), 'utf8'), w = without(code, piecesOf(code, JSON.parse(readFileSync(path.join('dist', f + '.map'), 'utf8'))), new RegExp(option('without')));
                console.log(`${f}: ${w.min} min and ${w.gzip} gzip bytes less without the lines that match /${option('without')}/`);
            }
            continue;
        }
        if (base) {
            const then = report(base, filesOf(base, arg), by);
            console.log(`${base}: ${then.min} min, ${then.gzip} gzip. Growth: ${now.min - then.min} min, ${now.gzip - then.gzip} gzip.`);
            const rows = [...new Set([...now.lines.keys(), ...then.lines.keys()])].filter(k => filter.test(k)).map(k => ({name: k, base: then.lines.get(k)?.min ?? 0, min: now.lines.get(k)?.min ?? 0})).map(r => ({...r, growth: r.min - r.base})).sort((a, b) => b.growth - a.growth);
            console.log(`${pad('base')} ${pad('now')} ${pad('growth')}  (min)`);
            for (const r of rows.slice(0, top)) console.log(`${pad(r.base)} ${pad(r.min)} ${pad(r.growth)}  ${r.name}`);
            const grown = rows.filter(r => r.growth > 0), fresh = grown.filter(r => !r.base), less = rows.filter(r => r.growth < 0);
            console.log(`${fresh.length} new lines have ${fresh.reduce((s, r) => s + r.min, 0)} min, ${grown.length - fresh.length} lines grew by ${grown.filter(r => r.base).reduce((s, r) => s + r.growth, 0)} min, and ${less.length} lines lost ${-less.reduce((s, r) => s + r.growth, 0)} min.`);
            json.push({group: arg, rows});
            continue;
        }
        const rows = [...now.lines].filter(([k]) => filter.test(k)).map(([name, v]) => ({name, ...v})).sort((a, b) => b.min - a.min);
        console.log(`${pad('min')} ${pad('share', 6)} ${pad('gzip alone', 10)}`);
        for (const r of rows.slice(0, top)) console.log(`${pad(r.min)} ${pad((100 * r.min / now.min).toFixed(1) + '%', 6)} ${pad(r.gzip, 10)}  ${r.name}`);
        json.push({group: arg, rows});
    }
    if (option('json')) writeFileSync(option('json'), JSON.stringify(json, null, 1));
}
