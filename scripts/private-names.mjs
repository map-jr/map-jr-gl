// A build step that gives short names to private class members. The minifier does not shorten property names,
// and the engine has some hundreds of private members with long names.
//
// The build renames these places of a name, in every file:
//   - the declaration of a `private` or `protected` member of a class
//   - `this.name`, `super.name` and `const {name} = this`. A function of another file that runs with the object as `this`
//     (`this: any`) reads the same short name.
// The other places keep the long name, because TypeScript lets no code outside a class read its private members: a field
// of a message, an option or a property of the browser can have the name of a private member.
// A name is kept everywhere when a class has a member with that name that is not private, or when code can read it from an
// object of a class in another way (the list at `uses`, and the reads that only the types show: `readByType`).
//
// The names in INTERNAL are members that are not private, of classes that an application never gets (the transform,
// the renderer). They are used across files (`tr.worldSize`), so each `.name` and each class member with that name is
// renamed. The build fails if such a name is also a key of an object literal, a field of a type, or a string.
// Add a name here only when no browser object has a property with that name.
//
//   node scripts/private-names.mjs      prints the names that the build shortens
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import MagicString from 'magic-string';
import {srcBase, srcFiles, srcPath} from './src-files.mjs';
import {rewriteTemplates, templates} from './template-scan.mjs';
import {pathToFileURL} from 'node:url';

// (On Windows, a module can be imported by a file URL only, not by a path with a drive letter.)
const {parseAst} = await import(pathToFileURL(createRequire(createRequire(import.meta.url).resolve('vite')).resolve('rolldown/parseAst')).href);
const src = path.resolve(import.meta.dirname, '../src');
// (The API of the type checker of TypeScript 7 is named `unstable`: a new version of TypeScript can change it.)
const {API, TypeFlags} = await import('typescript/unstable/sync'), {SyntaxKind} = await import('typescript/unstable/ast');
const INTERNAL = ['heightAt', 'cameraDistance', 'pixelsPerMetre', 'worldSize', 'screenToMerc', 'screenToGround', 'tileCover', 'customConstrain', 'projectTile', 'mercToScreen',
    'createImageTile', 'createTile', 'destroyTile', 'setLocationAt', 'tileMatrix4', 'tileMatrix',
    'tileScale', 'cameraPosition', 'recenterOnGround', 'uploadSprite', 'setIcons', 'zoomFloor',
    'varint', 'svarint', 'skip', 'constrain', 'occluded', 'loadIR', 'onReset', 'resets', 'expansionZoom', 'setFetch', 'dirty', 'hits', 'command', 'leaves',
    'globeness', 'flatZ', 'perspectiveAt', 'glyphsURL', 'iconsBehind', 'underside', 'drawnSent', 'fetchGlyphs', 'canvasRows', 'panned', 'refreshIcons', 'moveSprites',
    'insertBox', 'hitsBox', 'insert', 'rolled', 'lowUnder', 'groundTop', 'fogRange', 'onGlyphs', 'onGlyphsError', 'onPartError', 'noColumns', 'warm', 'toLine', 'linkGlobe', 'globeLinked',
    'backfillDem', 'replaceBatches', 'spriteTexture', 'iconOf', 'centered', 'isize', 'gpad', 'mids', 'free', 'repack',
    'scaleLat', 'gridNext', 'nearestWall', 'nearPlane', 'maxTexture', 'terrainLevel', 'coverLevel', 'footprints', 'loadGrid', 'withGlyphs', 'projectPoints', 'drawDeferred', 'warmScripts', 'onWait'];

const typedCache = new Map();

/** Calls `fn` for each node of a syntax tree, with its parent. */
function walk(node, fn, parent = null) {
    if (!node || typeof node.type !== 'string') return;
    fn(node, parent);
    for (const key in node) {
        const v = node[key];
        if (Array.isArray(v)) for (const c of v) walk(c, fn, node); else if (v && typeof v === 'object') walk(v, fn, node);
    }
}

/**
 * Each use of a property name in one file. `sites`: the places that can be renamed (`this.name`, `super.name`,
 * `{name} = this` and the declaration of a private member). `loose`: a property of something else, or a class member that is not private.
 * `strict`: the names of keys, fields of types and strings. `exported`: the names that the file exports. A call
 * `module.name()` of such an export is a `loose` use. `classes`: each class with the class that it extends and the names of its members.
 * `open`: the names that code can read from an object of a class in a way that is not a site, so that they stay:
 *   - a static member, and a parameter of a constructor that is also a member
 *   - a field of a type that a cast (`as {name: ...}`) names
 *   - a property of a cast to `any` or of `Object.getPrototypeOf()`, or of a variable or a parameter that is declared as
 *     `any` or set from one of them
 *   - a string of a file that reads `this[key]`
 *   - a string in `'name' in x`, `x['name']` and `Object.defineProperty(x, 'name', ...)`
 */
function uses(code, file) {
    const sites = [], loose = [], strict = new Set(), exported = new Set(), open = new Set(), classes = [], imports = new Map(), untyped = new Set(), reads = [], strings = new Set();
    let dynamic = false;
    const name = k => k.type === 'Identifier' ? k.name : k.type === 'Literal' && typeof k.value === 'string' ? k.value : null;
    const bare = n => { while (/^(TSNonNullExpression|ParenthesizedExpression|ChainExpression)$/.test(n?.type)) n = n.expression; return n; };
    const isAny = n => { n = bare(n); return n?.type === 'TSAsExpression' && n.typeAnnotation.type === 'TSAnyKeyword' || n?.type === 'Identifier' && untyped.has(n.name) || n?.type === 'CallExpression' && n.callee.property?.name === 'getPrototypeOf'; };
    const fields = t => walk(t, m => { if (m.type === 'TSPropertySignature' || m.type === 'TSMethodSignature') { const k = !m.computed && name(m.key); if (k) open.add(k); } });
    const visit = (n, owner) => {
        if (n.type === 'ClassDeclaration' || n.type === 'ClassExpression') classes.push(owner = {name: n.id?.name, extends: n.superClass && (name(n.superClass) ?? '?'), own: new Set(), read: new Set()});
        if (n.type === 'Literal' && typeof n.value === 'string') { strict.add(n.value); strings.add(n.value); }
        else if (n.type === 'TemplateElement') for (const word of (n.value?.cooked ?? '').match(/[A-Za-z_$][\w$]*/g) ?? []) strict.add(word);
        else if (n.type === 'MemberExpression' && !n.computed && n.property.type === 'Identifier') {
            if (n.object.type === 'ThisExpression' || n.object.type === 'Super') { sites.push(n.property); owner?.read.add(n.property.name); } else {
                loose.push(n.object.type === 'Identifier' && n.object.name === 'gl' ? {...n.property, gl: true} : n.property);
                reads.push(n);
            }
        } else if (n.type === 'MemberExpression') { if (n.property.type === 'Literal') open.add(n.property.value); else if (n.object.type === 'ThisExpression') dynamic = true; }
        else if (n.type === 'TSQualifiedName') { if (n.left.type === 'ThisExpression') sites.push(n.right); else loose.push(n.right); }
        else if (n.type === 'PropertyDefinition' || n.type === 'MethodDefinition' || n.type === 'AccessorProperty' || n.type === 'TSAbstractPropertyDefinition' || n.type === 'TSAbstractMethodDefinition') {
            const k = !n.computed && name(n.key);
            if (k) owner.own.add(k);
            if (k && n.static) open.add(k);
            if (k && (n.accessibility === 'private' || n.accessibility === 'protected') && n.key.type === 'Identifier') sites.push({...n.key, declared: true}); else if (k && n.key.type === 'Identifier' && !n.static) loose.push({...n.key, member: true}); else if (k) strict.add(k);
        } else if (n.type === 'TSParameterProperty') walk(n.parameter, p => { if (p.type === 'Identifier') { strict.add(p.name); open.add(p.name); } });
        else if ((n.type === 'Property' || n.type === 'TSPropertySignature' || n.type === 'TSMethodSignature') && !n.computed) { const k = name(n.key); if (k) strict.add(k); }
        else if (n.type === 'TSEnumMember') { const k = name(n.id); if (k) strict.add(k); }
        else if (n.type === 'ImportSpecifier') imports.set(n.local.name, name(n.imported));
        else if (n.type === 'TSAsExpression') fields(n.typeAnnotation);
        else if (n.type === 'BinaryExpression' && n.operator === 'in' && n.left.type === 'Literal') open.add(n.left.value);
        else if (n.type === 'CallExpression' && n.callee.property?.name === 'defineProperty' && n.arguments[1]?.type === 'Literal') open.add(n.arguments[1].value);
        if (n.type === 'Identifier' && n.name !== 'this' && n.typeAnnotation?.typeAnnotation?.type === 'TSAnyKeyword' || n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && isAny(n.init)) untyped.add(n.id?.name ?? n.name);
        const taken = n.type === 'VariableDeclarator' ? [n.id, n.init] : n.type === 'AssignmentExpression' || n.type === 'AssignmentPattern' ? [n.left, n.right] : null;
        if (taken?.[0].type === 'ObjectPattern') for (const q of taken[0].properties) if (q.type === 'Property' && !q.computed) {
            // (`const {name} = this` is a use of the member as `this.name` is, and the local variable keeps its name.)
            if (taken[1]?.type === 'ThisExpression') { sites.push({...q.key, shorthand: q.shorthand}); owner?.read.add(name(q.key)); } else if (isAny(taken[1])) open.add(name(q.key));
        }
        if (n.type === 'ExportNamedDeclaration') {
            const d = n.declaration;
            if (d?.id?.type === 'Identifier') exported.add(d.id.name);
            for (const v of d?.declarations ?? []) if (v.id.type === 'Identifier') exported.add(v.id.name);
            for (const s of n.specifiers ?? []) { const k = name(s.exported); if (k) exported.add(k); }
        }
        for (const key in n) {
            const v = n[key];
            if (Array.isArray(v)) { for (const c of v) if (typeof c?.type === 'string') visit(c, owner); } else if (typeof v?.type === 'string') visit(v, owner);
        }
    };
    visit(parseAst(code, {lang: 'ts'}, file), null);
    if (dynamic) for (const k of strings) open.add(k);
    for (const n of reads) if (isAny(n.object)) open.add(n.property.name);
    // (The name that the class has in its own file, for `import {Map as CoreMap}`.)
    for (const c of classes) c.extends = imports.get(c.extends) ?? c.extends;
    return {sites, loose, strict, exported, open, classes};
}

/**
 * The names of `names` that code can reach without the type of their class, so that they stay. The syntax does not show
 * these, so the type checker of TypeScript finds them in the files of `dir` (#5966):
 *   - a property that is read or written through a value of the type `any`, such as `f(m).name` or `list.map(m => m.name)`
 *     over `any[]`, and a `{name}` taken from such a value
 *   - a property of the type of a cast (`m as unknown as Named`), when the value of the cast has a private member with
 *     the name, or is of the type `any` or `unknown`
 *   - a property that `Object.assign()` writes to an object that has a private member with the name
 */
function readByType(dir, names) {
    const files = srcFiles(dir).map(f => path.resolve(dir, f).replaceAll(path.sep, '/'));
    const key = JSON.stringify([files, files.map(f => readFileSync(f, 'utf8')), [...names]]);
    if (typedCache.has(key)) return typedCache.get(key);
    // (A `tsconfig.json` that is not on the disk: `dir` can be a folder of a test.)
    const config = path.resolve(dir, 'tsconfig.private-names.json').replaceAll(path.sep, '/');
    const text = JSON.stringify({extends: path.resolve(import.meta.dirname, '../tsconfig.json').replaceAll(path.sep, '/'), include: [], files});
    // (On a system without a difference of case, the checker can ask for a path in lower case.)
    const is = f => f.toLowerCase() === config.toLowerCase(), api = new API({cwd: path.resolve(dir), fs: {readFile: f => is(f) ? text : undefined, fileExists: f => is(f) || undefined}});
    const kept = new Set();
    try {
        const project = api.updateSnapshot({openProjects: [config]}).getProjects()[0], {program, checker} = project;
        // (Only a declaration in `dir` is fetched: the library files of TypeScript are large.)
        const own = (path.resolve(dir).replaceAll(path.sep, '/') + '/').toLowerCase();
        const local = d => d.path.toLowerCase().startsWith(own);
        const hidden = s => !!s?.declarations.some(d => local(d) && d.resolve(project)?.modifiers?.some(m => m.kind === SyntaxKind.PrivateKeyword || m.kind === SyntaxKind.ProtectedKeyword));
        const unwrap = n => { while ([SyntaxKind.ParenthesizedExpression, SyntaxKind.NonNullExpression, SyntaxKind.AsExpression, SyntaxKind.TypeAssertionExpression, SyntaxKind.SatisfiesExpression].includes(n.kind)) n = n.expression; return n; };
        // (The names of `names` that are private members of a type. Few types have one, and the other side of a cast is read for those only.)
        const members = new Map(), secret = type => {
            // (A type that the library of TypeScript declares, such as `HTMLElement`, has no member of `dir`.)
            const symbol = type?.getSymbol();
            if (!type || type.flags & (TypeFlags.Any | TypeFlags.Unknown | TypeFlags.Primitive) || symbol?.declarations.length && !symbol.declarations.some(local)) return [];
            if (!members.has(type.id)) members.set(type.id, checker.getPropertiesOfType(type).filter(p => names.has(p.name) && hidden(p)).map(p => p.name));
            return members.get(type.id);
        };
        // (Keeps each of them that `from` has as a property which is not the private member of a class itself.)
        const reached = (from, to) => {
            for (const name of secret(to)) { const p = from && checker.getPropertyOfType(from, name); if (p && !hidden(p)) kept.add(name); }
        };
        for (const file of files) {
            const reads = [], casts = [], assigns = [];
            const visit = n => {
                const k = n.kind;
                if (k === SyntaxKind.PropertyAccessExpression) {
                    if (names.has(n.name.text) && n.expression.kind !== SyntaxKind.ThisKeyword && n.expression.kind !== SyntaxKind.SuperKeyword) reads.push([n.name.text, n.expression]);
                } else if (k === SyntaxKind.BindingElement && n.parent.kind === SyntaxKind.ObjectBindingPattern && !n.dotDotDotToken) {
                    const name = (n.propertyName ?? n.name).text;
                    if (names.has(name)) reads.push([name, n.parent]);
                } else if (k === SyntaxKind.BinaryExpression && n.operatorToken.kind === SyntaxKind.EqualsToken && n.left.kind === SyntaxKind.ObjectLiteralExpression) {
                    for (const p of n.left.properties) if (names.has(p.name?.text)) reads.push([p.name.text, n.right]);
                } else if (k === SyntaxKind.AsExpression || k === SyntaxKind.TypeAssertionExpression) casts.push(n);
                else if (k === SyntaxKind.CallExpression && n.expression.kind === SyntaxKind.PropertyAccessExpression && n.expression.name.text === 'assign' && n.expression.expression.text === 'Object') assigns.push(n.arguments);
                n.forEachChild(visit);
            };
            visit(program.getSourceFile(file));
            const types = nodes => nodes.length ? checker.getTypeAtLocation(nodes) : [];
            types(reads.map(r => r[1])).forEach((type, i) => { if (!type || type.flags & TypeFlags.Any) kept.add(reads[i][0]); });
            const to = types(casts), from = types(casts.map(c => unwrap(c.expression)));
            // (`as const` and a cast to a type without properties have nothing to read.)
            casts.forEach((_, i) => {
                if (!(from[i]?.flags & (TypeFlags.Any | TypeFlags.Unknown))) return reached(to[i], from[i]);
                // (A cast from `any` or `unknown`, such as `(map as Named).name`, does not say which object it is. A type of
                // the library of TypeScript, such as `string`, is no description of an object of `dir`.)
                if (to[i]) for (const p of checker.getPropertiesOfType(to[i])) if (names.has(p.name) && p.declarations.some(local) && !hidden(p)) kept.add(p.name);
            });
            for (const args of assigns) {
                const [target, ...sources] = types([...args]);
                for (const source of sources) reached(source, target);
            }
        }
    } finally { api.close(); }
    typedCache.set(key, kept);
    return kept;
}

/**
 * The names that are safe to shorten, each with its short name. The most used names get the shortest ones, and two names
 * get the same one when no class has both.
 */
export function privateNames(dir = src, internal = INTERNAL) {
    const count = new Map(), declared = new Set(), strict = new Set(), members = new Set(), open = new Set(), used = new Set(), exports = new Map(), webgl = new Set(), classes = [];
    for (const f of srcFiles(dir)) {
        const u = uses(readFileSync(path.join(dir, f), 'utf8'), f);
        for (const e of u.exported) if (!exports.has(e)) exports.set(e, f);
        for (const s of u.sites) { count.set(s.name, (count.get(s.name) ?? 0) + 1); if (s.declared) declared.add(s.name); }
        for (const o of u.strict) { strict.add(o); used.add(o); }
        for (const o of u.open) open.add(o);
        for (const l of u.loose) { used.add(l.name); if (l.member) members.add(l.name); if (l.gl) webgl.add(l.name); }
        classes.push(...u.classes);
        // (An internal name is counted with the private names, so that the names used most get the shortest names.)
        for (const l of [...u.sites, ...u.loose]) if (internal.includes(l.name)) count.set(l.name, (count.get(l.name) ?? 0) + 1);
    }
    for (const n of internal) {
        // Each `.name` of an internal name is renamed, so a call `module.name()` of an export would be renamed too (#475).
        if (exports.has(n)) throw new Error(`[map-jr-gl] private-names: the internal member "${n}" has the name of the export "${n}" of src/${exports.get(n)}. Rename the export or the member, or remove "${n}" from INTERNAL in scripts/private-names.mjs.`);
        // (`gl` is the WebGL context in src/: a method of it, such as `gl.depthRange`, must keep its name.)
        if (webgl.has(n)) throw new Error(`[map-jr-gl] private-names: the internal member "${n}" is also read from the WebGL context (gl.${n}). Remove "${n}" from INTERNAL in scripts/private-names.mjs.`);
        if (strict.has(n) || !members.has(n)) throw new Error(`private-names: "${n}" cannot be shortened (it is a key, a field of a type or a string, or no class declares it)`);
        declared.add(n); members.delete(n); open.delete(n); used.delete(n);
    }
    // The classes that extend each other are one family. (Two classes with one name in two files, such as `Map` of the core and of the compat entry, are too.)
    const family = new Map(classes.map(c => [c, c])), root = c => { while (family.get(c) !== c) c = family.get(c); return c; }, byName = Map.groupBy(classes.filter(c => c.name), c => c.name);
    for (const c of classes) for (const p of [...byName.get(c.name) ?? [], ...byName.get(c.extends) ?? []]) family.set(root(p), root(c));
    const own = new Map();
    for (const c of classes) { const r = root(c); own.set(r, new Set([...own.get(r) ?? [], ...c.own])); }
    // (A class can have a member from a class that is not of src/, such as `HTMLElement`: `this.title` of it must keep its name.)
    for (const c of classes) for (const n of c.read) if (!own.get(root(c)).has(n)) open.add(n);
    const candidates = new Set([...declared].filter(n => !members.has(n) && !open.has(n) && n.length > 2));
    // (An internal name is renamed in each `.name`, through `any` too.)
    const typed = readByType(dir, new Set([...candidates].filter(n => !internal.includes(n))));
    const names = [...candidates].filter(n => !typed.has(n)).sort((a, b) => count.get(b) - count.get(a) || (a < b ? -1 : 1));
    const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', short = new Map(), all = new Set(), inside = [...own.values()].map(n => ({names: n, taken: new Set()}));
    for (const n of names) {
        // (An internal name is read from other objects too, so it is the only one with its short name.)
        const alone = internal.includes(n), of = inside.filter(f => f.names.has(n));
        for (let i = 0; ; i++) {
            const s = '_' + (i < 52 ? letters[i] : letters[Math.floor(i / 52) - 1] + letters[i % 52]);
            if (used.has(s) || count.has(s) || alone && all.has(s) || inside.alone?.has(s) || of.some(f => f.taken.has(s))) continue;
            short.set(n, s); all.add(s);
            if (alone) (inside.alone ??= new Set()).add(s);
            for (const f of of) f.taken.add(s);
            break;
        }
    }
    return short;
}

/**
 * The names of uniforms, attributes and varyings in the shaders (`u_matrix`, `a_pos`, `v_color`) get short names too.
 * They are only in the files of SHADER_FILES: in the GLSL text, and in the JavaScript that sets a uniform (`u.u_matrix`).
 * The JavaScript learns the names of the uniforms from the compiled program, so the two always agree. The names are
 * counted in `files`, all the files of the shaders, so that each file gets the same short names: the shader of
 * terrain.ts includes the GLSL of gl.ts (#1849), and the renderer puts the GLSL of the globe of globe.ts into the shaders
 * of gl.ts (#2075).
 */
function shortenShaderNames(code, files = [code]) {
    const count = new Map(), all = files.join('\n');
    for (const name of all.match(/\b[uav]_[A-Za-z0-9]+\b/g) ?? []) count.set(name, (count.get(name) ?? 0) + 1);
    // A short name is a letter and a number in base 36 (`u0`, `u1f`). It must not be a name that a file has already.
    const taken = new Set(all.match(/[A-Za-z_$][\w$]*/g)), next = {u: 0, a: 0, v: 0}, short = new Map();
    for (const name of [...count.keys()].sort((a, b) => count.get(b) - count.get(a) || (a < b ? -1 : 1))) {
        let s;
        do s = name[0] + (next[name[0]]++).toString(36); while (taken.has(s));
        short.set(name, s);
    }
    return code.replace(/\b[uav]_[A-Za-z0-9]+\b/g, name => short.get(name));
}

/**
 * The local names in the shaders (variables, parameters, functions and the values that go from the vertex shader to the
 * fragment shader) get short names. Only the GLSL text changes: the template strings of src/engine/gl.ts that hold GLSL, and
 * in them not the `${...}` parts, which are JavaScript. A name is changed only when the GLSL declares it with a type
 * and without `uniform`, so the names that JavaScript uses (the uniforms) and the names of GLSL itself stay. The later
 * names of a declaration of several variables (`float a = 1.0, b = 2.0;`) are local names too, unless a name is also
 * called somewhere (`b(`), as a function of GLSL is.
 */
export function shortenShaderLocals(code, files = [code]) {
    const isShader = text => /void main|uniform |\bfloat /.test(text);
    const type = '(?:(?:highp|mediump|lowp)\\s+)?(?:float|int|bool|vec[234]|ivec[234]|mat[234]|sampler2D)';
    const declared = new RegExp(`\\b(uniform\\s+)?${type}\\s+([A-Za-z_]\\w*)\\s*(?=[=;,)(\\[])`, 'g'), statement = new RegExp(`^\\s*(?:const\\s+)?${type}\\s+[A-Za-z_]\\w*`);
    const count = new Map(), kept = new Set(['main']);
    const shaders = files.flatMap(f => templates(f)).filter(m => isShader(m.text));
    const texts = shaders.flatMap(m => m.parts.filter((_, i) => i % 2 === 0));
    for (const text of texts) for (const m of text.matchAll(declared)) if (m[1]) kept.add(m[2]); else count.set(m[2], 0);
    // (The later names of a declaration: each statement of a shader, with its comments gone and a `${...}` part as one
    // value, is split at the commas that are outside parentheses and brackets.)
    const later = new Set(), called = new Set();
    for (const text of shaders.map(m => m.parts.map((p, i) => i % 2 ? '0' : p).join('').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ''))) {
        for (const m of text.matchAll(/([A-Za-z_]\w*)\s*\(/g)) called.add(m[1]);
        for (const s of text.split(/[;{}]/)) {
            if (!statement.test(s)) continue;
            let depth = 0, start = 0;
            const pieces = [];
            for (let i = 0; i < s.length; i++) {
                if ('(['.includes(s[i])) depth++; else if (')]'.includes(s[i])) depth--;
                else if (s[i] === ',' && depth === 0) { pieces.push(s.slice(start, i)); start = i + 1; }
            }
            pieces.push(s.slice(start));
            for (const p of pieces.slice(1)) { const m = /^\s*([A-Za-z_]\w*)\s*(?:[=[]|$)/.exec(p); if (m) later.add(m[1]); }
        }
    }
    for (const name of later) if (!called.has(name) && !count.has(name)) count.set(name, 0);
    for (const name of [...count.keys()]) if (kept.has(name) || name.length < 3 || /^[uav]\d|^gl_/.test(name)) count.delete(name);
    for (const text of texts) for (const word of text.match(/[A-Za-z_]\w*/g) ?? []) if (count.has(word)) count.set(word, count.get(word) + 1);
    const taken = new Set(files.join('\n').match(/[A-Za-z_$][\w$]*/g)), letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', short = new Map();
    let next = 0;
    for (const name of [...count.keys()].sort((a, b) => count.get(b) - count.get(a) || (a < b ? -1 : 1))) {
        let s;
        do { s = (next < 52 ? '' : letters[Math.floor(next / 52) - 1]) + letters[next % 52]; next++; } while (taken.has(s));
        short.set(name, s);
    }
    const words = new RegExp(`(?<![.\\w])(${[...short.keys()].join('|')})\\b`, 'g');
    return short.size ? rewriteTemplates(code, (text, parts) => !isShader(text) ? text
        : parts.map((part, i) => i % 2 ? part : part.replace(words, name => short.get(name))).join('')) : code;
}

/**
 * The files that have shaders or set the uniforms of a shader, by file name, in src/ or a subfolder of it. (animate.ts
 * sets the uniforms of the circle program of gl.ts: without it here, its `u.u_color` would name a uniform that the
 * build has renamed, and the live points would not be drawn; #1870.)
 */
const SHADER_FILES = ['gl.ts', 'terrain.ts', 'globe.ts', 'space.ts', 'sky.ts', 'layers-more.ts', 'reproject.ts', 'debug-draw.ts', 'animate.ts'];
const shaderPaths = () => SHADER_FILES.map(f => {
    const at = srcPath(f, src);
    if (!at) throw new Error(`[map-jr-gl] private-names: src/ has no file ${f}. Change SHADER_FILES in scripts/private-names.mjs.`);
    return path.join(src, at);
});

/**
 * The Vite plugins: the first renames the members in each file of src/ before the file is compiled, and the second
 * renames in the shaders. Each returns a source map of its change, so that the source maps of the built files point at
 * the right lines of src/. The names in `long` stay as they are in src/.
 */
export function shortenPrivateNames(dir = src, internal = INTERNAL, long = []) {
    const short = privateNames(dir, internal), shaders = shaderPaths(), map = (edited, id) => ({code: edited.toString(), map: edited.generateMap({source: id, hires: true})});
    for (const n of long) short.delete(n);
    return [{
        name: 'shorten-private-names',
        enforce: 'pre',
        transform(code, id) {
            const file = id.split('?')[0];
            // (Vite gives a path with forward slashes on each system. A file of a subfolder of `dir` is renamed too.)
            if (!file.endsWith('.ts') || !srcBase(file, dir)) return null;
            const u = uses(code, file), edited = new MagicString(code);
            for (const s of [...u.sites, ...u.loose.filter(l => internal.includes(l.name))]) if (short.has(s.name)) if (s.shorthand) edited.appendLeft(s.start, short.get(s.name) + ': '); else edited.overwrite(s.start, s.end, short.get(s.name));
            return map(edited, id);
        },
    }, {
        name: 'shorten-shader-names',
        enforce: 'pre',
        transform(code, id) {
            if (!shaders.includes(path.resolve(id.split('?')[0]))) return null;
            // The renaming keeps each line on its line, so the source map is made line by line.
            const files = shaders.map(f => readFileSync(f, 'utf8'));
            const edited = new MagicString(code), after = shortenShaderLocals(shortenShaderNames(code, files), files.map(f => shortenShaderNames(f, files))).split('\n');
            let at = 0;
            code.split('\n').forEach((line, i) => { if (line !== after[i] && line.length) edited.overwrite(at, at + line.length, after[i]); at += line.length + 1; });
            return map(edited, id);
        },
    }];
}

if (process.argv[1] === import.meta.filename) { const names = privateNames(); console.log([...names.keys()].join(' ')); console.log(names.size + ' names'); }
