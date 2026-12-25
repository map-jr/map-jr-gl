// Finds code of src/ that is written more than once: pieces that are the same when the names of their local variables
// are ignored. It answers whether a built file is large because code repeats (on 2026-12-12 it was not: the longest
// repeated piece of runtime code had about 480 characters, #2861).
//
//   node scripts/repeated-code.mjs [options]
//
//   --min=<n>          the shortest piece that counts, in characters of source (160)
//   --top=<n>          the number of pieces to print (30)
//   --filter=<regex>   only the files of src/ whose path matches; without it, every file that a page or a worker loads
//                      (not the server renderer, the module for Nuxt, or the tables that a script writes)
//
// A piece is a function, a statement, an expression, or a run of 2 to 8 statements that follow each other. Two pieces
// are the same when they have the same shape, the same property names, numbers and strings, and their local names
// appear in the same order. Types do not count: a declaration of a type is not runtime code. A piece inside a larger
// repeated piece is not printed again. gzip removes a repeat that is within 32 KB of its first copy, so a repeat costs
// the most in two files, or far apart in one.
import {readFileSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

// (On Windows, a module can be imported by a file URL only, not by a path with a drive letter.)
const {parseAst} = await import(pathToFileURL(createRequire(createRequire(import.meta.url).resolve('vite')).resolve('rolldown/parseAst')).href);

/** The fields of a node that say nothing about what the code does. */
const SKIP = new Set(['start', 'end', 'loc', 'range', 'typeAnnotation', 'returnType', 'typeParameters', 'typeArguments', 'accessibility', 'decorators', 'optional', 'definite', 'declare', 'raw']);

/** The shape of a piece as text. `names` gives each local name the number of its first use in the piece. */
export function shape(n, names = new Map()) {
    if (n === null || typeof n !== 'object') return typeof n === 'bigint' ? `${n}n` : JSON.stringify(n);
    if (Array.isArray(n)) return `[${n.map(c => shape(c, names)).join(',')}]`;
    if (typeof n.type === 'string') {
        if (n.type === 'Identifier') { if (!names.has(n.name)) names.set(n.name, names.size); return `$${names.get(n.name)}`; }
        if (n.type === 'MemberExpression' && !n.computed) return `(${shape(n.object, names)}.${n.property.name})`;
        if (n.type === 'Property' && !n.computed && n.key.type === 'Identifier') return `{${n.key.name}:${n.shorthand ? '' : shape(n.value, names)}}`;
        // (A cast is the expression inside it, and any other node of a type is nothing.)
        if (/^TS(As|NonNull|Satisfies)Expression$/.test(n.type)) return shape(n.expression, names);
        if (n.type.startsWith('TS')) return '';
    }
    let text = `${n.type ?? ''}{`;
    for (const key in n) if (key !== 'type' && !SKIP.has(key)) text += `${key}:${shape(n[key], names)};`;
    return text + '}';
}

/** The repeated pieces of some files: `files` is a list of `[name, text]`. Each result is `{places, repeated}`, the largest first. */
export function repeats(files, min = 160) {
    const found = new Map();
    const add = (text, file, source, start, end) => {
        // (A piece whose shape is short is mostly types, such as `new Map<…>()`: it is not a repeat of runtime code.)
        if (text.length < end - start) return;
        const key = createHash('sha1').update(text).digest('hex'), places = found.get(key) ?? [];
        found.set(key, places);
        if (!places.some(p => p.file === file && p.start < end && start < p.end)) places.push({file, start, end, line: source.slice(0, start).split('\n').length});
    };
    const isType = n => /^TS|^ImportDeclaration$/.test(n.type) || (n.type === 'ExportNamedDeclaration' && (!n.declaration || /^TS/.test(n.declaration.type)));
    const visit = (n, file, source) => {
        if (!n || typeof n !== 'object') return;
        if (Array.isArray(n)) {
            const statements = n.filter(c => c && typeof c.type === 'string' && /Statement$|Declaration$/.test(c.type) && !isType(c));
            if (statements.length === n.length) for (let length = Math.min(8, n.length); length >= 2; length--) for (let i = 0; i + length <= n.length; i++) {
                const start = n[i].start, end = n[i + length - 1].end;
                if (end - start >= min) add(shape(n.slice(i, i + length)), file, source, start, end);
            }
            for (const c of n) visit(c, file, source);
            return;
        }
        if (typeof n.type === 'string') {
            if (isType(n)) return;
            if (n.end - n.start >= min && /Function|Statement$|Declaration$|Expression$/.test(n.type)) add(shape(n), file, source, n.start, n.end);
        }
        for (const key in n) if (!SKIP.has(key)) visit(n[key], file, source);
    };
    for (const [file, source] of files) {
        let ast;
        try { ast = parseAst(source, {lang: 'ts'}, file); } catch { continue; }
        visit(ast.body, file, source);
    }
    const groups = [...found.values()].filter(places => places.length > 1)
        .map(places => ({places, repeated: (places.length - 1) * Math.min(...places.map(p => p.end - p.start))})).sort((a, b) => b.repeated - a.repeated);
    const kept = [];
    for (const g of groups) if (!g.places.every(p => kept.some(k => k.places.some(q => q.file === p.file && q.start <= p.start && q.end >= p.end)))) kept.push(g);
    return kept;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const args = process.argv.slice(2), option = (name, fallback) => args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
    const known = ['min', 'top', 'filter', 'help'], unknown = args.find(a => !a.startsWith('--') || !known.includes(a.slice(2).split('=')[0]));
    if (unknown || args.includes('--help')) {
        console.error(`${unknown ? `repeated-code.mjs: the argument ${unknown} is not known.\n` : ''}Use: node scripts/repeated-code.mjs [--min=<characters>] [--top=<n>] [--filter=<regex>]`);
        process.exit(unknown ? 1 : 0);
    }
    const src = path.resolve(import.meta.dirname, '../src'), min = +option('min', 160), top = +option('top', 30);
    for (const [name, value] of [['min', min], ['top', top]]) if (!(value >= 0)) { console.error(`repeated-code.mjs: --${name}=${option(name)} is not a number. Write a count, for example --${name}=${name === 'min' ? 160 : 30}.`); process.exit(1); }
    const walk = dir => readdirSync(dir, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith('.ts') ? [path.join(dir, e.name)] : []);
    const filter = option('filter') ? new RegExp(option('filter')) : {test: f => !/^(server|nuxt)|\/(server|compat-types|mistakes|maplibre-members|style-spec-values|style-types|bright-stars|color-names)/.test(f)};
    const files = walk(src).map(f => [path.relative(src, f).split(path.sep).join('/'), f]).filter(([name]) => filter.test(name)).map(([name, f]) => [name, readFileSync(f, 'utf8')]);
    const text = new Map(files), groups = repeats(files, min);
    console.log(`${files.length} files of src/: ${groups.length} repeated pieces of at least ${min} characters, and ${groups.reduce((s, g) => s + g.repeated, 0)} characters of source are a second or a later copy.`);
    for (const g of groups.slice(0, top)) {
        const p = g.places[0];
        console.log(`${String(g.repeated).padStart(6)} characters repeat, ${g.places.length} places: ${g.places.map(q => `src/${q.file}:${q.line}`).join(' ')}\n         ${text.get(p.file).slice(p.start, p.start + 140).replace(/\s+/g, ' ')}`);
    }
}
