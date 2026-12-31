// The last step of the build for the files that a map downloads: it makes them smaller after gzip and brotli, and it does
// not change what they do. The minifier makes the text short. This step makes the text repeat, which is what a
// compressor needs:
//   - `orderPieces` puts functions and methods that look alike near each other (gzip finds a repeat only in the 32 KB before it);
//   - `chooseNames` gives the local variables, and the private members that the build has shortened, the names with which
//     most of the text around them has a copy elsewhere in the file.
// Only names and the order of declarations change, so the parser of the browser reads the same functions, and a map
// makes no other request. The result depends on the text alone (no clock, no zlib, whose output differs between
// systems), so two builds of one commit give the same files.
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {availableParallelism} from 'node:os';
import {pathToFileURL} from 'node:url';
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';

const rolldown = name => import(pathToFileURL(createRequire(createRequire(import.meta.url).resolve('vite')).resolve('rolldown/' + name)).href);
const {parseAst} = await rolldown('parseAst'), {minifySync} = await rolldown('utils');

const WORD = /[A-Za-z_$][\w$]*|[\d.]+|[^]/g;
const isNode = v => v && typeof v === 'object';
/** Without the last digits, in which the logarithms of two systems can differ. */
const rounded = x => Math.round(x * 0x100000) / 0x100000;
/** The starts of `chooseNames` that a file gets: `compactWith` goes on with the one that gives the smallest file. */
const SEEDS = [12345, 1, 2];
/** A generator of numbers from 0 to 1 that gives the same numbers in each build. */
const random = seed => () => (seed = Math.imul(seed, 1103515245) + 12345 & 0x7fffffff) / 0x7fffffff;

/**
 * The bindings of a built file: each with its name, the places of its name (`occ`), the scope that declares it (`group`) and
 * the scopes in which its name must keep its meaning (`live`: from each use up to the declaration). `globals` are
 * the names that the file does not declare. It throws on syntax that it does not know, so that a new kind of
 * statement stops the build and is not renamed by a guess.
 */
export function bindingsOf(code, ast = parseAst(code)) {
    const bindings = [], refs = [], free = new Map(), strict = ast.body.some(n => /^(Im|Ex)port/.test(n.type) || n.directive === 'use strict');
    // (`group`: a function and its parameters are two scopes for the lookup of a name, and one scope for a conflict: a
    // `let` of the body cannot have the name of a parameter. The same is true of a `catch` and its parameter.)
    const scope = (parent, fn = false, same = null) => { const s = {parent, fn, names: new Map(), params: same}; s.group = same ? same.group : {}; return s; };
    const declare = (s, id) => {
        let b = s.names.get(id.name);
        if (!b) { b = {name: id.name, scope: s, group: s.group, occ: [], declared: [], live: new Set([s.group])}; bindings.push(b); s.names.set(id.name, b); }
        b.declared.push(id.start);
        refs.push([id, s]);
    };
    const pattern = (p, id, value) => {
        if (!p) return;
        if (p.type === 'Identifier') id(p);
        else if (p.type === 'ObjectPattern') for (const q of p.properties) {
            if (q.type === 'RestElement') { pattern(q.argument, id, value); continue; }
            if (q.computed) value(q.key);
            if (q.shorthand) (q.value.type === 'AssignmentPattern' ? q.value.left : q.value).short = true;
            pattern(q.value, id, value);
        } else if (p.type === 'ArrayPattern') for (const e of p.elements) pattern(e, id, value);
        else if (p.type === 'AssignmentPattern') { pattern(p.left, id, value); value(p.right); }
        else if (p.type === 'RestElement') pattern(p.argument, id, value);
        else throw new Error(`compact.mjs: a pattern of the type ${p.type} is not known.`);
    };
    const hoist = (body, s) => {
        for (const n of body) {
            if (n.type === 'FunctionDeclaration') {
                // (In a classic script, a function inside a block is also a variable of the function around it. In a module it is not.)
                if (!s.fn && !strict) throw new Error(`compact.mjs: a function is declared inside a block of a classic script. Write it as a constant. Its code starts with: ${code.slice(n.start, n.start + 80)}`);
                declare(s, n.id);
            } else if (n.type === 'ClassDeclaration') declare(s, n.id);
            else if (n.type === 'ImportDeclaration') for (const i of n.specifiers) { if (i.imported?.start === i.local.start) i.local.importShort = true; declare(s, i.local); }
            else if (/^Export(Named|Default)Declaration$/.test(n.type) && n.declaration) throw new Error('compact.mjs: an export with a declaration is not known. The bundler writes a list of exports.');
        }
    };
    const block = (body, parent, fn, same) => { const s = scope(parent, fn, same); hoist(body, s); visit(body, s); };
    const visit = (n, s) => {
        if (!n) return;
        if (Array.isArray(n)) { for (const c of n) visit(c, s); return; }
        switch (n.type) {
            case 'Identifier': refs.push([n, s]); return;
            case 'FunctionDeclaration': case 'FunctionExpression': case 'ArrowFunctionExpression': {
                let outer = s;
                if (n.type === 'FunctionExpression' && n.id) { outer = scope(s); declare(outer, n.id); }
                const own = scope(outer, true);
                for (const p of n.params) pattern(p, id => declare(own, id), e => visit(e, own));
                if (n.body.type === 'BlockStatement') block(n.body.body, own, true, own); else visit(n.body, own);
                return;
            }
            case 'ClassDeclaration': case 'ClassExpression': {
                let own = s;
                if (n.type === 'ClassExpression' && n.id) { own = scope(s); declare(own, n.id); }
                visit(n.superClass, own); // (The name of the class means the class there too: `class t extends t` fails.)
                visit(n.body.body, own);
                return;
            }
            case 'MethodDefinition': case 'PropertyDefinition': case 'AccessorProperty':
                if (n.computed) visit(n.key, s);
                visit(n.value, s); return;
            case 'Property':
                if (n.computed) visit(n.key, s);
                if (n.shorthand) (n.value.type === 'AssignmentPattern' ? n.value.left : n.value).short = true;
                visit(n.value, s); return;
            case 'StaticBlock': block(n.body, s, true); return;
            case 'MemberExpression': visit(n.object, s); if (n.computed) visit(n.property, s); return;
            case 'BlockStatement': block(n.body, s); return;
            case 'ForStatement': { const own = scope(s); visit(n.init, own); visit(n.test, own); visit(n.update, own); visit(n.body, own); return; }
            case 'ForInStatement': case 'ForOfStatement': { const own = scope(s); visit(n.left, own); visit(n.right, own); visit(n.body, own); return; }
            case 'SwitchStatement': {
                visit(n.discriminant, s);
                const own = scope(s);
                for (const c of n.cases) hoist(c.consequent, own);
                for (const c of n.cases) { visit(c.test, own); visit(c.consequent, own); }
                return;
            }
            case 'CatchClause': { const own = scope(s); pattern(n.param, id => declare(own, id), e => visit(e, own)); block(n.body.body, own, false, own); return; }
            case 'VariableDeclaration':
                for (const d of n.declarations) {
                    let to = s;
                    if (n.kind === 'var') while (!to.fn) to = to.parent;
                    // (A `var` with the name of a parameter is the parameter. The name of a `var` inside a block is also a use of it there.)
                    pattern(d.id, id => { declare(n.kind === 'var' && to.params?.names.has(id.name) ? to.params : to, id); if (to !== s) refs.push([id, s]); }, e => visit(e, s));
                    visit(d.init, s);
                }
                return;
            case 'LabeledStatement': visit(n.body, s); return;
            case 'BreakStatement': case 'ContinueStatement': case 'MetaProperty': case 'ImportDeclaration': case 'ExportAllDeclaration': return;
            case 'ExportNamedDeclaration': if (!n.source) for (const e of n.specifiers) { if (e.local.start === e.exported.start) e.local.exportShort = true; visit(e.local, s); } return;
            case 'WithStatement': throw new Error('compact.mjs: a `with` statement is not known.');
        }
        for (const k in n) if (k !== 'type' && isNode(n[k])) visit(n[k], s);
    };
    block(ast.body, null, true);
    const at = new Map();
    for (const [id, from] of refs) {
        let s = from;
        while (s && !s.names.has(id.name)) s = s.parent;
        const b = s?.names.get(id.name);
        if (!b) {
            if (id.name === 'eval') throw new Error('compact.mjs: the file calls eval(), which can read a local name.');
            if (!free.has(id.name)) free.set(id.name, {name: id.name, live: new Set()});
            for (let t = from; t; t = t.parent) free.get(id.name).live.add(t.group);
            continue;
        }
        if (at.has(id.start) && at.get(id.start) !== b) throw new Error(`compact.mjs: two bindings have the name "${id.name}" at ${id.start}.`);
        if (!at.has(id.start)) { at.set(id.start, b); b.occ.push(id); }
        for (let t = from; t !== b.scope; t = t.parent) b.live.add(t.group);
    }
    return {bindings, globals: [...free.values()]};
}

/** Calls `fn` for each node, with its parent and the class that `this` belongs to there (null: another `this`). */
function walkThis(n, fn, parent = null, owner = null) {
    if (!isNode(n)) return;
    if (Array.isArray(n)) { for (const c of n) walkThis(c, fn, parent, owner); return; }
    if (typeof n.type === 'string') fn(n, parent, owner);
    if (n.type === 'ClassDeclaration' || n.type === 'ClassExpression') {
        walkThis(n.superClass, fn, n, owner);
        for (const m of n.body.body) {
            if (m.computed) walkThis(m.key, fn, m, owner);
            fn(m, n, n);
            if (m.key && !m.computed) fn(m.key, m, n);
            // (The function of a method has the `this` of the class: its parts are walked, and not the function itself.)
            if (m.type === 'MethodDefinition') { walkThis(m.value.params, fn, m.value, n); walkThis(m.value.body, fn, m.value, n); } else walkThis(m.value ?? (m.type === 'StaticBlock' ? m.body : null), fn, m, n);
        }
        return;
    }
    const own = n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' ? null : owner;
    for (const k in n) if (k !== 'type' && isNode(n[k])) walkThis(n[k], fn, n, own);
}

/** Each property name, private name and word of a string in a built file: a new name of a member must be none of them. */
export function propertyNames(code) {
    const out = new Set();
    walkThis(parseAst(code), (n, parent) => {
        if (n.type === 'MemberExpression' && !n.computed) out.add(n.property.name);
        else if (parent && n === parent.key && n.type === 'Identifier') out.add(n.name);
        else if (n.type === 'Property' && n.key.type === 'Identifier') out.add(n.key.name);
        else if (n.type === 'Literal' && typeof n.value === 'string') for (const w of n.value.match(/[\w$]+/g) ?? []) out.add(w);
        else if (n.type === 'TemplateElement') for (const w of n.value.raw.match(/[\w$]+/g) ?? []) out.add(w);
    });
    return out;
}

/**
 * The private members that can get a new name in this file. `members` has the names that scripts/private-names.mjs gave
 * (`_aB`) and that no other file of the same download reads. A name that is read only as `this._aB` is a name of its own for each class, so that two
 * classes can use one name. A class and the classes that extend it count as one class.
 */
function membersOf(ast, members, bindings) {
    const family = new Map(), uses = new Map(), root = c => { while (family.get(c) !== c) c = family.get(c); return c; };
    const isClass = n => n?.type === 'ClassDeclaration' || n?.type === 'ClassExpression', isId = n => n?.type === 'Identifier';
    // The classes that a binding can hold, and the bindings that can also hold something else (a parameter, another value).
    const at = new Map(bindings.flatMap(b => b.occ.map(o => [o.start, b]))), holds = new Map(), other = new Set(), asClass = new Set();
    const hold = (id, c) => { const b = at.get(id.start); asClass.add(id.start); if (c) holds.set(b, [...holds.get(b) ?? [], c]); };
    const mixed = n => walkThis(n, m => { if (isId(m)) other.add(at.get(m.start)); });
    walkThis(ast, n => {
        if (isClass(n)) { family.set(n, n); if (n.id) hold(n.id, n); }
        // (The bundler writes `var a=class{...}`, and a class that extends it names the variable: `class extends a`.)
        else if (n.type === 'VariableDeclarator' && isId(n.id) && (!n.init || isClass(n.init))) hold(n.id, n.init);
        else if (n.type === 'AssignmentExpression') { if (isId(n.left) && isClass(n.right)) hold(n.left, n.right); else if (n.left.type !== 'MemberExpression') mixed(n.left); }
        else if (n.type === 'ForInStatement' || n.type === 'ForOfStatement') mixed(n.left);
    });
    // A class that extends something else, such as a class of the browser or a parameter, keeps the names of its members.
    const unknown = new Set();
    for (const c of [...family.keys()]) if (c.superClass) {
        const b = isId(c.superClass) ? at.get(c.superClass.start) : null;
        if (!b || !holds.has(b) || other.has(b) || b.declared.some(i => !asClass.has(i))) unknown.add(c);
        else for (const p of holds.get(b)) family.set(root(c), root(p));
    }
    const keeps = new Set([...unknown].map(root));
    walkThis(ast, (n, parent, owner) => {
        if (n.type !== 'Identifier' || !members.has(n.name)) return;
        const key = parent?.key === n && !parent.computed, read = parent?.type === 'MemberExpression' && parent.property === n && !parent.computed;
        if (!key && !read) return;
        if (!uses.has(n.name)) uses.set(n.name, []);
        const u = uses.get(n.name);
        if (u.some(x => x.id.start === n.start)) return;
        u.push({id: n, fixed: key && parent.type === 'Property', of: key ? owner : parent.object.type === 'ThisExpression' ? owner : null});
    });
    const vars = [], shared = {}, groups = new Map(), kept = [];
    const groupOf = c => { const r = root(c); if (!groups.has(r)) groups.set(r, {}); return groups.get(r); };
    for (const [name, list] of uses) {
        if (list.some(u => u.fixed || u.of && keeps.has(root(u.of)))) { kept.push(name); continue; }
        if (list.some(u => !u.of)) { vars.push({name, member: true, occ: list.map(u => u.id), group: shared, live: new Set()}); continue; }
        const by = new Map();
        for (const u of list) { const g = groupOf(u.of); if (!by.has(g)) by.set(g, []); by.get(g).push(u.id); }
        for (const [group, occ] of by) vars.push({name, member: true, occ, group, live: new Set()});
    }
    for (const v of vars) if (v.group === shared) for (const g of groups.values()) v.live.add(g);
    return {vars, kept};
}

/** Calls `fn` for each node of a syntax tree, with its parent. */
function walkAll(n, fn, parent = null) {
    fn(n, parent);
    for (const k in n) for (const c of Array.isArray(n[k]) ? n[k] : [n[k]]) if (isNode(c) && c.type) walkAll(c, fn, n);
}

const GLSL = /void main|uniform |\bfloat |\bdiscard;/, GLSL_TYPE = /^(?:void|float|u?int|bool|[iu]?vec[234]|mat[234]|[iu]?sampler2D)$/;
/** The words of GLSL: directives, numbers, a part of a value (`.xy`), names, line ends (a directive ends there) and signs. */
const GLSL_WORD = /#[a-z]+|\.?\d[\w.]*|\.[a-z]+|[A-Za-z_]\w*|\n|[^\s]/g;
const isName = w => /^[A-Za-z_]/.test(w ?? '');

/**
 * The texts of the shaders of a file (template strings that hold GLSL), each with its words. A word is `{w, start, end}`, and
 * a `${...}` part is the word `0`, with `include` when it is another of these texts. `pair` is the array of two that
 * holds the vertex shader and the fragment shader of a program.
 */
function shaderTexts(ast, code) {
    const texts = [], inits = new Map(), textAt = new Map();
    // What a name holds, by its binding: a parameter can have the name of a number or of a text elsewhere in the file.
    const bindings = new Map();
    const bindingAt = id => { if (!bindings.size) for (const b of bindingsOf(code, ast).bindings) for (const o of b.occ) bindings.set(o.start, b); return bindings.get(id.start); };
    const held = (id, map) => { const b = bindingAt(id); return b?.declared.length === 1 ? map.get(b.declared[0]) : undefined; };
    const isNumber = n => typeof n?.value === 'number' || n?.object?.name === 'Math' || n?.type === 'BinaryExpression' && isNumber(n.left) && isNumber(n.right) || n?.type === 'Identifier' && isNumber(held(n, inits));
    walkAll(ast, (n, parent) => {
        if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init) inits.set(n.id.start, n.init);
        // (An imported name is a number: build.mjs checks that a file with shaders imports none from another file, #2861.)
        if (n.type === 'ImportSpecifier') inits.set(n.local.start, {value: 0});
        if (n.type !== 'TemplateLiteral' || !n.quasis.some(q => GLSL.test(q.value.raw))) return;
        const t = {node: n, words: [], pair: parent?.type === 'ArrayExpression' ? parent : null};
        texts.push(t);
        // (A shader is linked with the other one of its program, whose inputs are its outputs: the two are found as an array of two texts.)
        if (n.quasis.some(q => /\bvoid main\b/.test(q.value.raw)) && !(t.pair?.elements.length === 2 && t.pair.elements.every(e => e?.type === 'TemplateLiteral'))) throw new Error(`compact.mjs: write the two shaders of a program as an array of two template strings: ${code.slice(n.start, n.start + 60)}`);
        if (parent?.type === 'VariableDeclarator') textAt.set(parent.id.start, t);
    });
    for (const t of texts) t.node.quasis.forEach((q, i) => {
        const from = code.indexOf(q.value.raw, i ? t.node.expressions[i - 1].end : t.node.start), e = t.node.expressions[i];
        if (q.value.raw.includes('\\')) throw new Error(`compact.mjs: a shader has an escape: ${q.value.raw.slice(0, 60)}`);
        if (/\bstruct\b/.test(q.value.raw)) throw new Error('compact.mjs: a shader has a struct, whose fields it cannot follow.');
        for (const m of q.value.raw.matchAll(GLSL_WORD)) t.words.push({w: m[0], start: from + m.index, end: from + m.index + m[0].length});
        const include = e?.type === 'Identifier' ? held(e, textAt) : undefined;
        if (e && !include && !isNumber(e)) throw new Error(`compact.mjs: a shader includes "${code.slice(e.start, e.end)}", which is no shader text and no number.`);
        if (e) t.words.push({w: '0', include});
    });
    return texts;
}

/**
 * The names in the shaders of another file, which can be put together with those of this file, and in `props` the
 * properties that its JavaScript reads. (There is no guess about which names are variables of a function: a shader of
 * another file can call a function of this file that has a name of one letter.)
 */
export function shaderWords(code) {
    const all = new Set();
    walkAll(parseAst(code), n => {
        if (n.type !== 'TemplateLiteral' || !n.quasis.some(q => GLSL.test(q.value.raw))) return;
        for (const q of n.quasis) for (const [w] of q.value.raw.matchAll(GLSL_WORD)) if (isName(w)) all.add(w);
    });
    return {all, props: propertyNames(code)};
}

/**
 * The names in the shaders of a file that can change, as variables for `nameState`. `sets` are the places in which a name
 * must be the only one:
 *   - each function, with every name that it reads (also through a macro or an included text);
 *   - the top level of each shader (functions, macros, inputs, outputs, uniforms), with the variables of its functions, and for a uniform the other shader of the program too;
 *   - all uniforms of the file: the JavaScript reads them from one object for each program and asks which of them it has.
 * A name of the top level that `foreign` (the other files with shaders) has anywhere stays, as does a name in a string of the JavaScript.
 */
function shaderNames(ast, code, foreign) {
    const texts = shaderTexts(ast, code), inside = i => texts.some(t => i > t.node.start && i < t.node.end), fixed = new Set(['main']), props = new Map();
    walkAll(ast, n => {
        const text = n.type === 'TemplateElement' ? n.value.raw : n.type === 'Literal' ? n.regex?.pattern ?? (typeof n.value === 'string' ? n.value : '') : '';
        if (text && !inside(n.start)) for (const w of text.match(/[A-Za-z_]\w*/g) ?? []) fixed.add(w);
        if (n.type === 'MemberExpression' && !n.computed && n.property.type === 'Identifier') { if (!props.has(n.property.name)) props.set(n.property.name, []); props.get(n.property.name).push(n.property); }
    });
    // Read each text: the names that its top level and each of its functions declare, and the names that they use.
    for (const t of texts) {
        const {words} = t, branches = [], next = i => { while (words[i]?.w === '\n') i++; return i; };
        Object.assign(t, {uses: [], fns: [], macros: [], includes: [], globals: new Set(), uniforms: new Set()});
        let depth = 0, round = 0, fn = null, params = null, macro = null;
        for (let i = 0; i < words.length; i++) {
            const word = words[i], {w} = word;
            if (w === '\n') { macro = null; continue; }
            if (w === '#define') {
                const name = words[++i];
                t.macros.push(macro = {macro: name.w, locals: new Set(), uses: []}); t.globals.add(name.w); t.uses.push(name); name.macro = true;
                if (words[i + 1]?.w === '(' && words[i + 1].start === name.end) for (i += 2; words[i].w !== ')'; i++) if (isName(words[i].w)) { macro.locals.add(words[i].w); macro.uses.push(words[i]); }
                continue;
            }
            if (w[0] === '#') {
                // (Each branch of an #ifdef starts in the state that the #ifdef has, also inside a function.)
                if (w === '#ifdef') branches.push([depth, round, fn, params]); else if (w === '#else') [depth, round, fn, params] = branches.at(-1); else if (w === '#endif') branches.pop(); else throw new Error(`compact.mjs: the directive ${w} of a shader is not known.`);
                while (words[i + 1] && words[i + 1].w !== '\n') if (isName(words[++i].w)) fixed.add(words[i].w);
                continue;
            }
            if (macro) { if (isName(w)) macro.uses.push(word); continue; }
            if (word.include) t.includes.push({text: word.include, fn});
            if (w === '{') { if (!depth++) { fn = params ?? {locals: new Set(), uses: []}; if (!params) t.fns.push(fn); } }
            else if (w === '}') { if (!--depth) fn = params = null; }
            else if (w === '(') round++; else if (w === ')') round--; else if (w === ';' && !depth) params = null;
            if (!isName(w)) continue;
            const at = next(i + 1);
            if (GLSL_TYPE.test(w) && isName(words[at]?.w)) {
                const uniform = !depth && !round && (words[i - 1]?.w === 'uniform' || words[i - 2]?.w === 'uniform'), names = depth ? fn.locals : round ? params.locals : t.globals;
                const declare = name => { names.add(name); if (uniform) t.uniforms.add(name); };
                declare(words[at].w);
                if (!depth && !round && words[at + 1]?.w === '(') t.fns.push(params = {locals: new Set(), uses: []});
                // (The other names of a declaration such as `float a=f(b,c),d;`. Behind the comma of a parameter comes a type.)
                else for (let k = at + 1, d = 0; words[k] && !/^[;{]$/.test(words[k].w); k++) {
                    if (/^[([]$/.test(words[k].w)) d++; else if (/^[)\]]$/.test(words[k].w)) { if (--d < 0) break; }
                    else if (words[k].w === ',' && !d) { const name = words[next(k + 1)].w; if (GLSL_TYPE.test(name) || /^(in|out|inout|const|highp)$/.test(name)) break; declare(name); }
                }
            }
            (depth ? fn : round && params ? params : t).uses.push(word);
        }
        if (depth || round || branches.length) throw new Error(`compact.mjs: a shader has a bracket or an #ifdef without its end: ${code.slice(t.node.start, t.node.start + 60)}`);
    }
    // The shaders, each with the texts in it. (A text that others include, and that is in no pair, is part of those.)
    const stages = [], pairs = new Map(), included = new Set(texts.flatMap(t => t.includes.map(i => i.text)));
    for (const t of texts) {
        const all = new Set([t]);
        for (const x of all) for (const i of x.includes) all.add(i.text);
        if (!t.pair && included.has(t)) continue;
        const s = {texts: all, names: new Map()}, key = t.pair ?? t;
        stages.push(s); pairs.set(key, [...pairs.get(key) ?? [], s]);
    }
    // A name of the top level is one variable in all texts that a program puts together. (A name that is at the top level
    // of any text is read as such in each function: the function may use it before it declares its own.)
    const isGlobal = new Set(texts.flatMap(t => [...t.globals])), uniforms = new Set(texts.flatMap(t => [...t.uniforms])), local = (f, w) => f.locals.has(w) && (f.macro || !isGlobal.has(w));
    const outer = t => [...t.uses, ...[...t.fns, ...t.macros].flatMap(f => f.uses.filter(u => !local(f, u.w)))];
    for (const t of texts) { t.outer = outer(t); t.names = new Map(t.outer.map(u => [u.w, {}])); }
    const parents = new Map(), root = o => { while (parents.has(o)) o = parents.get(o); return o; }, link = (name, a, b) => { const x = root(a.names.get(name)), y = root(b.names.get(name)); if (x !== y) parents.set(x, y); };
    const linkAll = (list, only) => { const first = new Map(); for (const t of list) for (const n of t.names.keys()) if (!only || only.has(n)) if (first.has(n)) link(n, first.get(n), t); else first.set(n, t); };
    for (const pair of pairs.values()) linkAll(new Set(pair.flatMap(s => [...s.texts])));
    linkAll(texts, uniforms);
    const vars = new Map(), setOfUniforms = new Map(), sets = new Map(), setOf = f => { if (!sets.has(f)) sets.set(f, new Map()); return sets.get(f); };
    const make = (key, name) => { if (!vars.has(key)) vars.set(key, {name, glsl: true, occ: [], sets: new Set(), banned: foreign.all}); return vars.get(key); }, global = (t, name) => make(root(t.names.get(name)), name);
    for (const t of texts) {
        const own = stages.filter(s => s.texts.has(t)), programs = [...pairs.values()].filter(p => p.some(s => own.includes(s))).flat();
        for (const u of t.outer) {
            const v = global(t, u.w);
            v.occ.push(u);
            v.declared ||= t.globals.has(u.w);
            for (const s of uniforms.has(u.w) ? programs : own) v.sets.add(s.names);
            if (uniforms.has(u.w)) v.sets.add(setOfUniforms);
        }
        // (A macro is written out in the functions that use it, so its names count as names of each function of the shader.)
        for (const w of [...t.uses.filter(u => u.macro), ...t.macros.flatMap(m => m.uses.filter(u => !local(m, u.w)))].map(u => u.w)) for (const s of own) for (const x of s.texts) for (const f of x.fns) global(t, w).sets.add(setOf(f));
        for (const f of [...t.fns, ...t.macros]) {
            const mine = new Map();
            if (f.macro) global(t, f.macro).sets.add(setOf(f));
            for (const u of f.uses) if (local(f, u.w)) {
                if (!mine.has(u.w)) mine.set(u.w, {});
                const v = make(mine.get(u.w), u.w);
                v.occ.push(u); v.sets.add(setOf(f)); v.declared = true;
                if (!f.macro) for (const s of own) v.sets.add(s.names); // (GLSL allows the name of a function for a variable, but drivers of phones have had faults with it)
            } else global(t, u.w).sets.add(setOf(f));
        }
    }
    // (A text that is included inside a function: the names of the function are names of its functions too, and the other way round.)
    for (const t of texts) for (const {text, fn} of t.includes) if (fn) for (const f of text.fns) for (const v of vars.values()) if (v.sets.has(setOf(fn)) || v.sets.has(setOf(f))) v.sets.add(setOf(fn)).add(setOf(f));
    const words = new Map();
    for (const m of code.matchAll(/[A-Za-z_$][\w$]*/g)) if (uniforms.has(m[0]) && !inside(m.index)) words.set(m[0], (words.get(m[0]) ?? 0) + 1);
    const free = [];
    for (const v of vars.values()) {
        const js = uniforms.has(v.name) ? props.get(v.name) ?? [] : [];
        v.sets = [...v.sets];
        // (A uniform that the JavaScript names in another way than as a property, `u.u_matrix`, stays.)
        if (!v.declared || fixed.has(v.name) || foreign.all.has(v.name) && isGlobal.has(v.name) || uniforms.has(v.name) && (foreign.props.has(v.name) || (words.get(v.name) ?? 0) !== js.length)) { for (const s of v.sets) s.set(v.name, Infinity); continue; }
        v.occ = [...v.occ, ...js].map(o => ({name: v.name, start: o.start, end: o.end}));
        free.push(v);
    }
    return {vars: free, fixed};
}

/**
 * Stops the build when new names change what a shader does. It reads the texts before and after word by word and does not
 * use the scopes that `shaderNames` finds: in one program, a name at the top level has one new name; in one function,
 * two names never become one, and a name of the top level or of a macro has its new name unless the function declares it.
 * No name of the top level that the shaders of the other files have (`foreign.all`) gets a new name, and no new name is one of theirs.
 */
export function checkShaders(before, after, foreign = null) {
    const [a, b] = [before, after].map(code => shaderTexts(parseAst(code), code)), fail = why => { throw new Error(`compact.mjs: the new names in a shader change what it does: ${why}`); };
    if (a.length !== b.length || a.some((t, i) => t.words.length !== b[i].words.length)) fail('it has other words.');
    a.forEach((t, i) => t.words.forEach((w, k) => { w.to = b[i].words[k].w; if (w.w !== w.to && !(isName(w.w) && isName(w.to))) fail(`"${w.w}" is "${w.to}".`); }));
    const programs = new Map();
    for (const t of a) programs.set(t.pair ?? t, [...programs.get(t.pair ?? t) ?? [], t]);
    for (const list of programs.values()) {
        const top = new Map(), back = [new Map(), new Map()], put = (map, k, v) => { if (map.has(k) && map.get(k) !== v) fail(`"${k}" is "${v}" and "${map.get(k)}".`); map.set(k, v); };
        const chunks = [];
        list.forEach((t, stage) => {
            const all = [], add = (x, inner) => { for (const w of x.words) if (w.include) add(w.include, true); else all.push({...w, inner}); };
            add(t, false);
            // A chunk is what is between two ends of the top level: a declaration, a function or a directive with its line.
            let depth = 0, round = 0, chunk = [], kept = null, line = null;
            const branches = [], end = () => { if (chunk.length) chunks.push({words: chunk, stage}); chunk = []; };
            for (const w of all) {
                if (line) { if (w.w === '\n') { if (line.length > 1) chunks.push({words: line, stage, macro: line[0].w === '#define'}); line = null; } else line.push(w); continue; }
                if (w.w[0] === '#') { line = [w]; if (w.w === '#ifdef') branches.push([depth, round, [...chunk]]); else if (w.w === '#else') { kept = [depth, round, chunk]; [depth, round, chunk] = branches.at(-1); if (kept[2].length) chunks.push({words: kept[2], stage}); chunk = [...chunk]; } else if (w.w === '#endif') branches.pop(); continue; }
                chunk.push(w);
                if (/^[{]$/.test(w.w)) depth++; else if (w.w === '}') { if (!--depth) end(); } else if (w.w === '(') round++; else if (w.w === ')') round--; else if (w.w === ';' && !depth) end();
                else if (isName(w.w) && !depth && !round) { put(top, w.w, w.to); put(back[stage], w.to, w.w); }
            }
            end();
        });
        // (A text that is included inside a function is a block with variables of its own: the function sees its names of the top level only.)
        for (const c of [...chunks]) if (!c.words[0].inner && c.words.some(w => w.inner)) { chunks.push({...c, words: c.words.filter(w => w.inner)}); c.words = c.words.filter(w => !w.inner || top.has(w.w)); }
        for (const c of chunks) if (c.macro) { put(top, c.words[1].w, c.words[1].to); put(back[c.stage], c.words[1].to, c.words[1].w); }
        for (const [w, x] of top) if (w !== x && (foreign?.all.has(w) || foreign?.all.has(x))) fail(`"${w}" is "${x}", and the shaders of another file have one of these names.`);
        const macros = [0, 1].map(stage => chunks.filter(c => c.macro && c.stage === stage).flatMap(c => { const params = new Set(c.words[2]?.w === '(' ? c.words.slice(3, c.words.findIndex(w => w.w === ')')).map(w => w.w) : []); return c.words.slice(1).filter(w => isName(w.w) && !params.has(w.w)); }));
        for (const {words, stage, macro} of chunks) {
            const to = new Map(), from = new Map(), names = words.filter(w => isName(w.w));
            for (const w of names) { put(to, w.w, w.to); put(from, w.to, w.w); }
            if (!macro) for (const w of macros[stage]) if (!to.has(w.w)) put(from, w.to, w.w);
            // (A name that the chunk declares itself follows a type, or a comma of the same declaration outside its brackets.)
            const own = new Set();
            let list = -1, at = 0;
            words.forEach((w, i) => {
                if (/^[([{]$/.test(w.w)) at++; else if (/^[)\]}]$/.test(w.w)) { if (--at < list) list = -1; } else if (w.w === ';') list = -1;
                if (isName(w.w) && (macro || GLSL_TYPE.test(words[i - 1]?.w) || words[i - 1]?.w === ',' && at === list)) { own.add(w.w); if (!macro) list = at; }
            });
            for (const [w, x] of to) if (top.has(w) && top.get(w) !== x && !own.has(w)) fail(`"${w}" is "${x}" in a function and "${top.get(w)}" outside.`);
        }
    }
}

const LETTERS = [...'etnriaoscludfpmhgvy_bxCwTOSEAkjIPDzFMLRNBUHWG$VqKJQXYZ'];

/** The names that a name in a shader can have: one letter, then two. */
const SHADER_NAMES = [...LETTERS, ...LETTERS.flatMap(a => LETTERS.slice(0, 12).map(b => a + b))].filter(n => /^[a-zA-Z]+$/.test(n) && !/^(L|in|do|if)$/.test(n));

/**
 * The names of a file that can change: `vars`, and `uses`, their places in the order of the text. `hold(v, 1)` says that a variable has
 * its name, `hold(v, -1)` that it gives it up, and `namesFor(v)` gives the names that are free for it then.
 */
function nameState(code, {members = new Set(), taken = new Set(), script = false, foreign = null} = {}) {
    const ast = parseAst(code), {bindings: found, globals} = bindingsOf(code, ast);
    // (`script`: the names at the top level of a classic script are globals, which other scripts of the page or the worker see: they stay.)
    const stays = b => script && !b.scope.parent, bindings = found.filter(b => !stays(b));
    globals.push(...found.filter(stays));
    const shaders = foreign ? shaderNames(ast, code, foreign) : {vars: [], fixed: new Set()};
    const ownMembers = membersOf(ast, members, found), vars = [...bindings, ...ownMembers.vars, ...shaders.vars].filter(v => v.occ.length);
    const uses = vars.flatMap(v => v.occ.map(id => ({id, v}))).sort((a, b) => a.id.start - b.id.start);
    // Which one-letter names a scope has: `inside` for the names that mean something in it, `own` for the names that it declares.
    const groups = new Map(), n1 = LETTERS.length, group = g => { let i = groups.get(g); if (i === undefined) groups.set(g, i = groups.size); return i; };
    for (const v of bindings) { v.g = group(v.group); v.lives = Int32Array.from(v.live, group); }
    for (const g of globals) g.lives = Int32Array.from(g.live, group);
    const inside = new Uint16Array(groups.size * n1), own = new Uint16Array(groups.size * n1), letter = new Map(LETTERS.map((c, i) => [c, i]));
    const low = new Int32Array(groups.size), high = new Int32Array(groups.size); // (the names of `own`, one bit for each)
    const count = (v, d) => {
        const c = letter.get(v.name);
        if (c === undefined) return;
        for (const g of v.lives) inside[g * n1 + c] += d;
        if (v.g === undefined) return;
        const has = own[v.g * n1 + c] += d, bits = c < 27 ? low : high, bit = 1 << c % 27;
        if (has) bits[v.g] |= bit; else bits[v.g] &= ~bit;
    };
    // The names that a member can have: one letter, then a letter and one of the most used letters.
    const memberNames = [...LETTERS, ...LETTERS.slice(0, 26).flatMap(a => LETTERS.slice(0, 8).map(b => a + b))].filter(n => /^[a-zA-Z_$]/.test(n) && (n.length > 1 || /[a-zA-Z]/.test(n)) && !taken.has(n) && !ownMembers.kept.includes(n));
    const inClass = new Map(), used = g => { let s = inClass.get(g); if (!s) inClass.set(g, s = new Map()); return s; };
    for (const v of ownMembers.vars) v.sets = [v.group, ...v.live].map(used);
    const shaderLetters = SHADER_NAMES.filter(n => !shaders.fixed.has(n));
    const hold = (v, d) => { if (v.sets) for (const s of v.sets) s.set(v.name, (s.get(v.name) ?? 0) + d); else count(v, d); };
    const namesFor = v => {
        const names = [];
        if (v.sets) { for (const c of v.glsl ? shaderLetters : memberNames) if (!v.banned?.has(c) && !v.sets.some(s => s.get(c))) names.push(c); if (!names.includes(v.name)) names.push(v.name); return names; }
        let lo = 0, hi = 0;
        for (let k = 0; k < v.lives.length; k++) { lo |= low[v.lives[k]]; hi |= high[v.lives[k]]; }
        for (let c = 0; c < n1; c++) if (!inside[v.g * n1 + c] && !((c < 27 ? lo : hi) >> c % 27 & 1)) names.push(LETTERS[c]);
        if (v.name.length > 1) names.push(v.name);
        return names;
    };
    for (const g of globals) count(g, 1);
    for (const v of vars) { v.old = v.name; hold(v, 1); }
    return {ast, vars, uses, hold, namesFor};
}

/** The edits `[start, end, text, other]` of the names that changed, in the order of the text (`other`: a name of a member or in a shader, not of a binding). */
const editsOf = uses => uses.filter(p => p.v.name !== p.v.old).map(({id, v}) => [id.start, id.end,
    id.short ? `${v.old}:${v.name}` : id.importShort ? `${v.old} as ${v.name}` : id.exportShort ? `${v.name} as ${v.old}` : v.name, !!v.sets]);

/**
 * Chooses the names of the bindings, of `members` and in the shaders (`foreign`: `shaderWords` of the files whose shaders
 * can be put together with them), so that the text repeats. The value of a name at a place is the
 * number of copies that the pieces of text around the place (2 to 6 words) have elsewhere, in the whole file and
 * in the 32 KB around it, with a limit: the second copy of a piece is worth more than the tenth. All names change at
 * once, so the search is simulated annealing: early passes also take a name that is a little worse. Another `seed` gives other
 * names, and a file whose size can differ by some hundred bytes.
 * @returns the edits of `editsOf`.
 */
export function chooseNames(code, {passes = 100, seed = SEEDS[0], ...options} = {}) {
    // (WEIGHT: the value of a piece of 2, 3, 4 and 6 words. These numbers, the heat and the passes gave the smallest worker file of those that #2861 measured.)
    const WEIGHT = [0, 0, 0.5, 2, 3, 0, 3], MAX = WEIGHT.length - 1, HEAT = 8, BLOCK = 14000, BITS = 22, MASK = (1 << BITS) - 1;
    const {vars, uses, hold, namesFor} = nameState(code, options);
    // The words of the text, each as a number.
    const numbers = new Map(), number = s => { let i = numbers.get(s); if (i === undefined) numbers.set(s, i = numbers.size); return i; };
    const words = [], block = [];
    let next = 0;
    for (const v of vars) v.at = [];
    for (const m of code.matchAll(WORD)) {
        if (uses[next]?.id.start === m.index) {
            if (m[0] !== uses[next].id.name) throw new Error(`compact.mjs: the text at ${m.index} is "${m[0]}" and not "${uses[next].id.name}".`);
            uses[next++].v.at.push(words.length);
        }
        words.push(number(m[0])); block.push(m.index / BLOCK | 0);
    }
    if (next !== uses.length) throw new Error('compact.mjs: a name of the syntax tree is not a word of the text.');
    // Two tables count the pieces: by their hash, and by their hash and block (each piece counts for its block and the two beside it).
    const all = new Uint16Array(1 << BITS), near = new Uint16Array(1 << BITS);
    const mixed = [], mix = i => mixed[i] ??= (h => { h = Math.imul(h ^ h >>> 15, 0x85EBCA6B); h = Math.imul(h ^ h >>> 13, 0xC2B2AE35); return h ^ h >>> 16; })(Math.imul(i + 1, 0x9E3779B1));
    const power = [1], salt = [0];
    for (let i = 1; i <= MAX; i++) { power[i] = Math.imul(power[i - 1], 0x01000193); salt[i] = Math.imul(i, 0x27d4eb2f); }
    const text = Int32Array.from(words, mix), N = text.length;
    const finish = (h, n) => { h = Math.imul(h ^ h >>> 15 ^ salt[n], 0x5bd1e995); return h ^ h >>> 13; };
    const blockSalt = b => Math.imul(b + 7, 0x9E3779B1), inBlock = (h, b) => (Math.imul(h ^ blockSalt(b), 0x5bd1e995) >>> 9) & MASK;
    const add = (h, b, d) => { all[h & MASK] += d; near[inBlock(h, b - 1)] += d; near[inBlock(h, b)] += d; near[inBlock(h, b + 1)] += d; };
    const hash = (i, n) => { let h = 0; for (let k = 0; k < n; k++) h = h + Math.imul(text[i + k], power[k]) | 0; return h; };
    for (let n = 2; n <= MAX; n++) if (WEIGHT[n]) for (let i = 0; i + n <= N; i++) add(finish(hash(i, n), n), block[i], 1);
    // The pieces that contain a place of each name, with the factor of the name in the hash of the piece.
    let most = 0;
    for (const v of vars) {
        const starts = [], lengths = [], factors = [], at = new Set(v.at);
        for (let n = 2; n <= MAX; n++) {
            let last = -1;
            if (WEIGHT[n]) for (const t of v.at) for (let i = Math.max(last + 1, t - n + 1, 0); i <= t && i + n <= N; i++) {
                let f = 0;
                for (let k = 0; k < n; k++) if (at.has(i + k)) f = f + power[k] | 0;
                starts.push(i); lengths.push(n); factors.push(f); last = i;
            }
        }
        v.starts = Int32Array.from(starts); v.lengths = Uint8Array.from(lengths); v.factors = Int32Array.from(factors);
        v.salts = Int32Array.from(lengths, n => salt[n]); v.places = Int32Array.from(starts, i => blockSalt(block[i])); v.worth = Float64Array.from(lengths, n => WEIGHT[n]);
        most = Math.max(most, starts.length);
    }
    const value = Float64Array.from({length: 65536}, (_, i) => i / (i + 2)), rest = new Int32Array(most), rand = random(seed);
    for (let pass = 0; pass < passes; pass++) {
        const t = HEAT * Math.max(0, 1 - pass / (passes - 3));
        for (const v of vars) {
            const {starts, lengths, factors, salts, places, worth} = v, W = starts.length, old = mix(number(v.name)), noise = t * Math.sqrt(v.at.length);
            for (let j = 0; j < W; j++) { const h = hash(starts[j], lengths[j]); add(finish(h, lengths[j]), block[starts[j]], -1); rest[j] = h - Math.imul(old, factors[j]) | 0; }
            hold(v, -1);
            const names = namesFor(v);
            let best = v.name, top = -Infinity;
            for (const c of names) {
                const x = mix(number(c));
                let s = -3 * v.at.length * (c.length - 1);
                for (let j = 0; j < W; j++) { // (`finish` and `inBlock`, written out: the build spends most of its time here)
                    let h = rest[j] + Math.imul(x, factors[j]) | 0;
                    h = Math.imul(h ^ h >>> 15 ^ salts[j], 0x5bd1e995); h ^= h >>> 13;
                    s += worth[j] * (value[all[h & MASK]] + value[near[(Math.imul(h ^ places[j], 0x5bd1e995) >>> 9) & MASK]]);
                }
                if (noise) s -= noise * rounded(Math.log(-Math.log(rand() + 1e-12) + 1e-12)); else if (c === v.name) s += 1e-6;
                if (s > top) { top = s; best = c; }
            }
            v.name = best;
            hold(v, 1);
            const x = mix(number(best));
            for (const i of v.at) text[i] = x;
            for (let j = 0; j < W; j++) add(finish(rest[j] + Math.imul(x, factors[j]) | 0, lengths[j]), block[starts[j]], 1);
        }
    }
    return editsOf(uses);
}

const WINDOW = 32768, STEP = 16384;

/**
 * Estimates the bits that deflate (gzip) needs for a text, with the same result on each system. It finds the repeats as
 * deflate does (the longest of the last few candidates in the 32 KB before a place, one place of lazy matching). A
 * literal, a length and a distance cost the bits that their frequency in the whole text gives.
 *   - `full(bytes, end)` reads the whole text and keeps the bits up to each place.
 *   - `change(bytes, end, from, to)` gives the change of the bits when only the bytes from `from` to `to` differ from the
 *     last full text. It reads those bytes and the window behind them: what follows sees the same 32 KB as before.
 */
export function deflateMeter(size) {
    const head = new Int32Array(65536), prev = new Int32Array(WINDOW), counts = new Float64Array(332), bits = new Float64Array(332).fill(8), before = new Float64Array(size + 1), saved = [];
    let length = 0, from = 0;
    const longest = (bytes, at, end) => {
        length = 2;
        const max = Math.min(258, end - at);
        for (let c = head[(bytes[at] << 10 ^ bytes[at + 1] << 5 ^ bytes[at + 2]) & 0xffff], left = 12; c >= 0 && at - c <= WINDOW && left > 0; c = prev[c & WINDOW - 1], left--) {
            if (bytes[c + length] !== bytes[at + length] || bytes[c] !== bytes[at]) continue;
            let n = 0;
            while (n < max && bytes[c + n] === bytes[at + n]) n++;
            if (n > length) { length = n; from = at - c; if (n >= 48 || n === max) break; }
        }
    };
    const insert = (bytes, at) => { const h = (bytes[at] << 10 ^ bytes[at + 1] << 5 ^ bytes[at + 2]) & 0xffff; prev[at & WINDOW - 1] = head[h]; head[h] = at; };
    /** Reads from the symbol at `i` to the first symbol at or behind `until`, and gives the place of that symbol and the bits of the symbols before it. */
    const read = (bytes, end, i, until, keep) => {
        let sum = keep ? 0 : before[i], next = 0, ready = false;
        while (i < until) {
            if (keep) {
                before[i] = sum;
                if (i >= next && !ready) { saved.push({i, head: head.slice(), prev: prev.slice()}); next = i + STEP; }
            }
            const literal = () => { counts[bytes[i]]++; sum += bits[bytes[i++]]; };
            if (i > end - 3) { literal(); continue; }
            if (!ready) longest(bytes, i, end);
            ready = false;
            insert(bytes, i);
            const n = length, d = from;
            if (n > 2 && n < 16 && i < end - 3) { longest(bytes, i + 1, end); if (length > n) { literal(); ready = true; continue; } }
            if (n < 3 || n === 3 && d > 4096) { literal(); continue; }
            // (The codes of deflate: four lengths, and two distances, for each power of two, and the rest as bits of their own.)
            const l = 31 - Math.clz32(n - 3), e = 31 - Math.clz32(d - 1);
            const lengthCode = 256 + (n < 11 ? n - 3 : 8 + (l - 3) * 4 + (n - 3 >> l - 2 & 3)), distanceCode = 300 + (d < 5 ? d - 1 : e * 2 + (d - 1 >> e - 1 & 1));
            counts[lengthCode]++; counts[distanceCode]++;
            sum += bits[lengthCode] + bits[distanceCode] + (n < 11 ? 0 : l - 2) + (d < 5 ? 0 : e - 1);
            for (let k = 1; k < n; k++) if (i + k <= end - 3) insert(bytes, i + k);
            i += n;
        }
        return [i, sum];
    };
    const full = (bytes, end) => {
        head.fill(-1); counts.fill(0); before.fill(-1); saved.length = 0;
        const sum = read(bytes, end, 0, end, true)[1];
        before[end] = sum;
        for (const [a, b] of [[0, 300], [300, 332]]) {
            let all = 0;
            for (let c = a; c < b; c++) all += counts[c];
            for (let c = a; c < b; c++) bits[c] = rounded(Math.log2((all + 1) / (counts[c] + .5)));
        }
        return sum;
    };
    const change = (bytes, end, start, to) => {
        const s = saved.findLast(s => s.i <= Math.max(0, start - 258)) ?? saved[0];
        head.set(s.head); prev.set(s.prev);
        let [i, sum] = read(bytes, end, s.i, Math.min(end, to + WINDOW + 258), false);
        while (i < end && before[i] < 0) i++; // (inside a symbol of the last full text)
        return sum - before[i];
    };
    return {full, change};
}

/** The number of bytes that deflate needs for `bytes`, as `deflateMeter` estimates it. */
export function deflateSize(bytes) {
    const meter = deflateMeter(bytes.length);
    meter.full(bytes, bytes.length);
    return meter.full(bytes, bytes.length) / 8;
}

/**
 * The parts of a file that `orderPieces` can put in another order. Each unit has a place in `code`, `kind` (the word of a declaration that it
 * needs in front), `free` (it can move) and `limited` (a constant that holds a function: it stays before the next unit that can call it). A class
 * has `members`, and `field` and `statement` say that a `;` belongs behind the unit.
 */
function unitsOf(ast) {
    let body = ast.body;
    // (The worker file is one function that the file calls: `var MapJrWorker=(function(e){...})({})`.)
    const calls = body.flatMap(n => n.type === 'VariableDeclaration' ? n.declarations.map(d => d.init) : []).filter(n => n?.type === 'CallExpression');
    if (body.length < 4 && calls.length === 1) {
        let f = calls[0].callee;
        while (f.type === 'ParenthesizedExpression') f = f.expression;
        if (/^(Arrow)?FunctionExpression$/.test(f.type) && f.body.body?.length) body = f.body.body;
    }
    const top = [], unit = (start, end, more) => ({start, end, ...more});
    const membersOfClass = c => {
        const names = new Map(), key = m => m.computed ? null : (m.static ? 'static ' : '') + (m.key?.name ?? m.key?.value);
        for (const m of c.body.body) names.set(key(m), (names.get(key(m)) ?? 0) + 1);
        return {open: c.body.start + 1, members: c.body.body.map(m => unit(m.start, m.end, {runs: m.static || m.computed || m.type === 'StaticBlock', field: /^(Accessor)?Property/.test(m.type), free: m.type === 'MethodDefinition' && !m.computed && !m.static && names.get(key(m)) === 1}))};
    };
    for (const n of body) {
        if (n.type === 'FunctionDeclaration') top.push(unit(n.start, n.end, {free: true, name: n.id.start}));
        else if (n.type === 'ClassDeclaration') top.push(unit(n.start, n.end, {name: n.id.start, ...membersOfClass(n)}));
        else if (n.type === 'VariableDeclaration') for (const d of n.declarations) top.push(unit(d.start, d.end, {kind: n.kind, name: d.id.start, ...d.init?.type === 'ClassExpression' ? membersOfClass(d.init) : {limited: n.kind === 'var' && /^(Arrow)?FunctionExpression$/.test(d.init?.type)}}));
        else if (n.type !== 'EmptyStatement') top.push(unit(n.start, n.end, {statement: !/^(Try|Switch|Block)Statement$/.test(n.type)}));
    }
    return {body, top};
}

/**
 * What must be the same before and after `orderPieces`: the text of each unit, and the order of the units that cannot move.
 */
function contentOf(code) {
    const text = (a, b) => code.slice(a, b).replace(/;$/, ''), list = (units, of) => [units.filter(u => u.free || u.limited).map(of).sort(), units.filter(u => !u.free && !u.limited).map(of)];
    const member = m => text(m.start, m.end);
    return JSON.stringify(list(unitsOf(parseAst(code)).top, u => JSON.stringify([u.kind ?? '', u.members ? [text(u.start, u.open), list(u.members, member)] : text(u.start, u.end)])));
}

/**
 * Puts pieces of the file that look alike near each other. The pieces are the functions at the top level of the file (of
 * the function around the worker) and the methods of its classes. What the file does when it loads keeps its order: a
 * constant that holds a function never moves behind a statement that ran after it, a field, a static member and a
 * member with a computed name stay in their order, and a class, a value, an import and an export do not move.
 * @returns the pieces `[start, end]` of `code` and new text between them, in the new order.
 */
export function orderPieces(code) {
    const ast = parseAst(code), {body, top} = unitsOf(ast);
    // The units that share the most pieces of six words with each unit, the rare pieces first.
    const all = top.flatMap(u => u.members?.length ? [u, ...u.members.map(m => Object.assign(m, {owner: u}))] : [u]), holders = new Map();
    for (const u of all) {
        const w = code.slice(u.start, u.end).match(WORD);
        u.grams = new Set();
        for (let i = 0; i + 6 <= w.length; i++) u.grams.add(w.slice(i, i + 6).join('\0'));
        for (const g of u.grams) { if (!holders.has(g)) holders.set(g, []); holders.get(g).push(u); }
    }
    const alike = u => {
        const n = new Map();
        for (const g of u.grams) for (const o of holders.get(g)) if (o !== u && o.owner === u.owner) n.set(o, (n.get(o) ?? 0) + 1 / holders.get(g).length);
        return [...n].sort((a, b) => b[1] - a[1] || a[0].start - b[0].start).slice(0, 4).map(e => e[0]);
    };
    // The size of the text in an order. (The words between the constants are left out: they are the same few bytes.)
    // (A character is one byte here, also the few that are not ASCII, so that a place in `code` is a place in `bytes`.)
    const bytes = Uint8Array.from({length: code.length}, (_, i) => code.charCodeAt(i)), text = new Uint8Array(code.length + 8);
    const write = () => {
        let n = 0;
        const put = (o, a, b) => { o.at = n; text.set(bytes.subarray(a, b), n); n += b - a; };
        for (const u of top) if (u.members?.length) { put(u, u.start, u.open); for (const m of u.members) put(m, m.start, m.end); } else put(u, u.start, u.end);
        return n;
    };
    const meter = deflateMeter(code.length);
    // A constant that holds a function must stay before the first unit that can call it while the file loads. `needs` has
    // the names of the top level that the text of a unit reads: a unit that runs can reach the needs of its needs too.
    // The declaration of a class runs only what it extends, its computed names and its static members.
    const {bindings} = bindingsOf(code, ast), declared = new Set(top.map(u => u.name)), scope = bindings.find(b => b.occ.some(o => declared.has(o.start)))?.group, holder = new Map();
    const names = bindings.filter(b => b.group === scope), unitAt = i => { let a = 0, b = top.length - 1; while (a < b) { const m = a + b + 1 >> 1; if (top[m].start <= i) a = m; else b = m - 1; } return top[a]; };
    for (const u of top) { u.needs = new Set(); u.first = new Set(); }
    for (const b of names) for (const o of b.occ) {
        const u = unitAt(o.start), m = u.members?.find(m => m.start <= o.start && o.start < m.end);
        if (o.start < u.start || o.start >= u.end) continue;
        u.needs.add(b);
        if (!u.members || (m ? m.runs : true)) u.first.add(b);
        if (u.name === o.start) holder.set(b, u);
    }
    const runs = top.filter(u => !u.free && !u.limited);
    for (const r of runs) {
        const seen = new Set(r.first), list = [...seen];
        for (const b of list) { const u = holder.get(b); if (u && u.limited && !u.stop) u.stop = r; for (const n of u?.needs ?? []) if (!seen.has(n)) { seen.add(n); list.push(n); } }
    }
    meter.full(text, write()); // (the first reading only finds the frequencies)
    meter.full(text, write());
    for (const u of all.filter(u => u.free || u.limited).sort((a, b) => b.end - b.start - a.end + a.start || a.start - b.start)) {
        const list = u.owner?.members ?? top;
        for (const near of alike(u)) {
            const from = list.indexOf(u), start = Math.min(u.at, near.at), end = Math.max(u.at + u.end - u.start, near.at + near.end - near.start);
            list.splice(from, 1);
            const to = list.indexOf(near) + 1;
            list.splice(to, 0, u);
            const good = from !== to && !(u.stop && list.indexOf(u.stop) < to) && meter.change(text, write(), start, end) < 0;
            if (!good) { list.splice(to, 1); list.splice(from, 0, u); }
            const n = write();
            if (good) meter.full(text, n);
        }
    }
    const out = [[0, body[0].start]];
    let kind = null;
    for (const u of top) {
        if (kind && kind === u.kind) out.push(','); else if (kind) out.push(';');
        if (u.kind && kind !== u.kind) out.push(u.kind + ' ');
        kind = u.kind;
        if (u.members?.length) {
            out.push([u.start, u.open]);
            for (const m of u.members) { out.push([m.start, m.end]); if (m.field && code[m.end - 1] !== ';' && m !== u.members.at(-1)) out.push(';'); }
            out.push('}');
        } else out.push([u.start, u.end]);
        if (u.statement && code[u.end - 1] !== ';' && u !== top.at(-1)) out.push(';');
    }
    if (kind) out.push(';');
    out.push([body.at(-1).end, code.length]);
    return out;
}

/** The kind of a character, for the cost of the character behind it: brotli has a code for each kind. */
const KIND = Uint8Array.from({length: 256}, (_, c) => (i => i < 0 ? 0 : i + 1)([/[a-z]/, /[A-Z$_]/, /\d/, /\./, /[([{,;]/, /[)\]}]/, / /].findIndex(r => r.test(String.fromCharCode(c)))));

/**
 * Estimates the bits of a part of a text, as deflate (gzip) needs them, or as brotli does (`wide`): repeats from the whole
 * text, a cheap code for one of the last two distances, and literals by the kind of the character before.
 * `links` has, for each place, the last place before it that starts with the same three bytes.
 */
function partMeter(bytes, end, links, wide) {
    const window = wide ? end : WINDOW, literals = new Float64Array(2048).fill(8), lengths = new Float64Array(64).fill(6), distances = new Float64Array(64).fill(5);
    const seen = [literals, lengths, distances].map(t => new Float64Array(t.length));
    let length = 0, from = 0;
    const longest = at => {
        length = 2;
        const max = Math.min(258, end - at), first = bytes[at];
        for (let c = links[at], left = 12; c >= 0 && at - c <= window && left > 0; c = links[c], left--) {
            if (bytes[c + length] !== bytes[at + length] || bytes[c] !== first) continue;
            let n = 0;
            while (n < max && bytes[c + n] === bytes[at + n]) n++;
            if (n > length) { length = n; from = at - c; if (n >= 64 || n === max) break; }
        }
    };
    /** Reads from `i` to the first symbol at or behind `until`: the place of that symbol, and the bits before it. `keep` gets the bits up to each symbol. */
    const read = (i, until, keep = null, count = false) => {
        let sum = 0, ready = false, last = 0, last2 = 0;
        const literal = () => { const c = (wide && i ? KIND[bytes[i - 1]] << 8 : 0) | bytes[i++]; if (count) seen[0][c]++; sum += literals[c]; };
        while (i < until) {
            if (keep) keep[i] = sum;
            if (i > end - 4) { literal(); continue; }
            if (!ready) longest(i);
            ready = false;
            const n = length, d = from;
            if (n > 2 && n < 16) { longest(i + 1); if (length > n) { literal(); ready = true; continue; } }
            if (n < 3 || n === 3 && d > (wide ? 1024 : 4096)) { literal(); continue; }
            const l = 31 - Math.clz32(n - 3), e = 31 - Math.clz32(d - 1), again = wide && (d === last || d === last2);
            const lengthCode = n < 11 ? n - 3 : 8 + (l - 3) * 4 + (n - 3 >> l - 2 & 3), distanceCode = again ? 63 : d < 5 ? d - 1 : e * 2 + (d - 1 >> e - 1 & 1);
            if (d !== last) { last2 = last; last = d; }
            if (count) { seen[1][lengthCode]++; seen[2][distanceCode]++; }
            sum += lengths[lengthCode] + distances[distanceCode] + (n < 11 ? 0 : l - 2) + (again || d < 5 ? 0 : e - 1);
            i += n;
        }
        return [i, sum];
    };
    // The bits of each code, from how often the text has it. (Deflate has one table for literals and lengths.)
    const sum = t => t.reduce((a, b) => a + b, 0), bits = (all, n) => rounded(Math.log2((all + 1) / (n + .5)));
    for (let pass = 0; pass < 3; pass++) {
        for (const t of seen) t.fill(0);
        read(0, end, null, true);
        const [a, b, c] = seen.map(sum);
        for (let k = 0; k < 2048; k += 256) { const all = wide ? sum(seen[0].subarray(k, k + 256)) + 20 : a + b; for (let i = k; i < k + 256; i++) literals[i] = bits(all, seen[0][i]); }
        lengths.forEach((_, i) => { lengths[i] = bits(wide ? b : a + b, seen[1][i]); distances[i] = bits(c, seen[2][i]); });
    }
    return read;
}

/**
 * Chooses the names of one letter again, one after the other: a name changes when that makes the file smaller, as `partMeter`
 * estimates it for gzip and for brotli together. It looks only at the names whose places are near each other, and
 * between `from` and `to` (`shares` gives these), so that several threads can work on one file: two threads never choose names for one
 * scope. So the names of the top level stay, and the names in shaders, which can be in several places, belong to the thread that has the first of them.
 * @returns the edits of `editsOf`.
 */
export function refineNames(code, {from: first = 0, to: last = code.length, ...options} = {}) {
    // (NEAR and FAR: how far behind the last place of a name the look goes, for all letters and for the BEST of them. A look starts BACK before the first place.)
    const NEAR = 200, FAR = 16000, BEST = 3, BACK = 64, SPAN = 20000, SLACK = 300;
    const {ast, vars, uses, hold, namesFor} = nameState(code, options), n = code.length, bytes = new Uint8Array(n + 512), links = new Int32Array(n + 512), heads = new Int32Array(65536).fill(-1);
    for (let i = 0; i < n; i++) bytes[i] = code.charCodeAt(i);
    const hash = i => (bytes[i] << 10 ^ bytes[i + 1] << 5 ^ bytes[i + 2]) & 0xffff, add = i => { const h = hash(i); links[i] = heads[h]; heads[h] = i; };
    for (let i = 0; i < n; i++) add(i);
    const meters = [false, true].map(wide => ({read: partMeter(bytes, n, links, wide), before: new Float64Array(n + 512).fill(-1)})), undo = new Int32Array(SPAN + FAR + 1024);
    heads.fill(-1);
    const declared = new Set(unitsOf(ast).top.map(u => u.name)), top = vars.find(v => !v.sets && v.occ.some(o => declared.has(o.start)))?.group;
    const shader = uses.find(u => u.v.glsl)?.id.start, mine = (v, from, to) => v.glsl ? shader >= first && shader < last : !v.sets && v.group !== top && v.scope.parent && from >= first && to <= last;
    const list = vars.filter(v => v.name.length === 1 && !v.occ.some(o => o.short || o.importShort || o.exportShort))
        .map(v => ({v, from: v.occ.reduce((a, o) => Math.min(a, o.start), n), to: v.occ.reduce((a, o) => Math.max(a, o.end), 0)})).filter(x => mine(x.v, x.from, x.to) && x.to - x.from < SPAN).sort((a, b) => a.from - b.from || a.to - b.to);
    let at = 0;
    for (const {v, from, to} of list) {
        hold(v, -1);
        const start = Math.max(0, from - 2), back = Math.max(0, from - BACK), far = Math.min(n, to + FAR), near = Math.min(far, to + NEAR + 2 * SLACK), old = v.name;
        let names = namesFor(v).filter(c => c.length === 1 && c !== old);
        for (; at < start; at++) add(at);
        const put = c => { const x = c.charCodeAt(0); for (const o of v.occ) bytes[o.start] = x; };
        /** The links of the text from `start` to `end` as it is now. `heads` stays as it is before `start`. */
        const link = end => { let k = 0; for (let i = start; i < end; i++) { undo[k++] = heads[hash(i)]; add(i); } while (k--) heads[hash(start + k)] = undo[k]; };
        const change = (name, end) => {
            put(name); link(end);
            let sum = 0;
            for (const {read, before} of meters) { let [i, bits] = read(back, end - 2 * SLACK); while (i < end - SLACK && before[i] < 0) i++; sum += bits - before[i]; } // (`before` has no value inside a symbol)
            return sum;
        };
        if (names.length && far - to > 2 * SLACK) {
            link(far);
            for (const {read, before} of meters) read(back, far - SLACK, before);
            if (names.length > BEST) names = names.map(c => [change(c, near), c]).sort((a, b) => a[0] - b[0]).slice(0, BEST).map(e => e[1]);
            let best = -0.5;
            for (const c of names) { const d = change(c, far); if (d < best) { best = d; v.name = c; } }
            for (const {before} of meters) before.fill(-1, back, far);
            put(v.name); link(far);
        }
        hold(v, 1);
    }
    return editsOf(uses);
}

/** The parts of a file for `refineNames`, of about 90,000 characters, each with whole functions and methods. */
export function shares(code) {
    const starts = unitsOf(parseAst(code)).top.flatMap(u => [u.start, ...u.members?.map(m => m.start) ?? []]), count = Math.ceil(code.length / 90000), cuts = [0];
    for (let i = 1; i < count; i++) cuts.push(starts.findLast(s => s <= i * code.length / count) ?? 0);
    return cuts.map((from, i) => ({from, to: cuts[i + 1] ?? code.length}));
}

const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const VALUE = new Map([...DIGITS].map((c, i) => [c, i]));

/**
 * The text made of `pieces`, and the mappings of its source map: each mapping goes with the text that it belongs to. A piece
 * is `[start, end]` (that part of `code`), `[start, end, text]` (`text` in place of that part) or a string (new text).
 */
export function moveMappings(mappings, code, pieces) {
    const starts = text => { const out = [0]; for (let i = text.indexOf('\n'); i >= 0; i = text.indexOf('\n', i + 1)) out.push(i + 1); return out; };
    const lines = starts(code), segments = [], state = [0, 0, 0, 0];
    mappings.split(';').forEach((line, l) => {
        let column = 0;
        for (const s of line ? line.split(',') : []) {
            const v = [];
            let n = 0, shift = 0;
            for (const c of s) { const d = VALUE.get(c); n |= (d & 31) << shift; shift += 5; if (!(d & 32)) { v.push(n & 1 ? -(n >>> 1) : n >>> 1); n = shift = 0; } }
            column += v[0];
            for (let i = 1; i < v.length; i++) state[i - 1] += v[i];
            segments.push([lines[l] + column, v.length, ...state]);
        }
    });
    let text = '', cursor = 0;
    const moved = [];
    for (const p of pieces) {
        if (typeof p === 'string') { text += p; continue; }
        const [start, end, replaced] = p;
        if (segments[cursor]?.[0] > start || cursor === segments.length) cursor = 0;
        while (cursor < segments.length && segments[cursor][0] < start) cursor++;
        for (; cursor < segments.length && segments[cursor][0] < end; cursor++) moved.push([text.length + (replaced === undefined ? segments[cursor][0] - start : 0), ...segments[cursor].slice(1)]);
        text += replaced ?? code.slice(start, end);
    }
    const write = n => { let out = '', v = n < 0 ? -n << 1 | 1 : n << 1; do { let d = v & 31; v >>>= 5; if (v) d |= 32; out += DIGITS[d]; } while (v); return out; };
    const newLines = starts(text), out = [], before = [0, 0, 0, 0];
    let i = 0;
    newLines.forEach((from, l) => {
        const end = newLines[l + 1] ?? Infinity, line = [];
        let column = 0;
        for (; i < moved.length && moved[i][0] < end; i++) {
            const [at, fields, ...v] = moved[i];
            let s = write(at - from - column);
            column = at - from;
            for (let k = 0; k < fields - 1; k++) { s += write(v[k] - before[k]); before[k] = v[k]; }
            line.push(s);
        }
        out.push(line.join(','));
    });
    return {code: text, mappings: out.join(';')};
}

/** The pieces of `code` with the edits `[start, end, text]`, which are in order. */
const edited = (code, edits) => {
    const pieces = [];
    let at = 0;
    for (const e of edits) { pieces.push([at, e[0]], e); at = e[1]; }
    return [...pieces, [at, code.length]];
};

/**
 * The text with the names that the minifier of the build gives to the bindings. It finds the scopes itself and takes its names in a fixed
 * order, so two texts that differ in the names of their bindings only give the same result.
 */
export function plainNames(code) {
    const r = minifySync('file.js', code, {compress: false, mangle: {toplevel: true}, codegen: {removeWhitespace: true}});
    if (r.errors?.length) throw new Error(`compact.mjs: ${r.errors[0].message}`);
    return r.code;
}

/** A file `{code, map}` made of other pieces of its text. */
const made = ({code, map}, pieces) => { const r = moveMappings(map?.mappings ?? '', code, pieces); return {code: r.code, map: map && {...map, mappings: r.mappings}}; };

/** A file with new names. It stops the build when they change what the file does. */
function renamed(file, edits, foreign) {
    const locals = moveMappings('', file.code, edited(file.code, edits.filter(e => !e[3]))).code;
    if (plainNames(locals) !== plainNames(file.code)) throw new Error('compact.mjs: the new names of the local variables change what the file does.');
    const out = made(file, edited(file.code, edits));
    checkShaders(file.code, out.code, foreign);
    return out;
}

/** A file with its functions and methods in a new order. */
function ordered(file) {
    const out = made(file, orderPieces(file.code));
    if (contentOf(out.code) !== contentOf(file.code)) throw new Error('compact.mjs: the new order of the functions and methods changes what the file does.');
    return out;
}

/** The steps that a thread can run. The names of the members are chosen in the first step only. */
const STEPS = {
    start: (file, options, seed) => { const out = ordered(renamed(file, chooseNames(file.code, {...options, seed}), options.foreign)); return {file: out, size: deflateSize(Buffer.from(out.code))}; },
    refine: (file, options, share) => refineNames(file.code, {script: options.script, foreign: options.foreign, ...share}),
    rename: (file, options, edits) => renamed(file, edits, options.foreign),
    end: file => ordered(file),
};

/**
 * Makes a built file and its source map (an object, or null) smaller after compression: see the top of this file. `run`
 * runs a step (its name and arguments) and gives its result, or a promise of it. `starts` is the number of SEEDS to try. The
 * size after the first step tells well which start ends smallest (#2861), so only that one goes on.
 */
async function compactWith(run, code, map = null, options = {}) {
    const {starts = SEEDS.length} = options, tries = await Promise.all(SEEDS.slice(0, starts).map(seed => run('start', {code, map}, options, seed)));
    let {file} = tries.reduce((a, b) => b.size < a.size ? b : a);
    // (A second round of `refine` finds about a third of what the first round finds, a third round little.)
    for (let round = 0; round < 2; round++) {
        const edits = await Promise.all(shares(file.code).map(share => run('refine', {code: file.code}, options, share)));
        file = await run('rename', file, options, edits.flat().sort((a, b) => a[0] - b[0]));
    }
    return run('end', file);
}

export const compact = (code, map, options) => compactWith((step, ...args) => STEPS[step](...args), code, map, options);

/**
 * Compacts files on several threads. Each file is `{name, code, map, options}`, and the result has the same order. The
 * result of a file is kept in `cache`, so a build compacts only the files that changed. Builds of two checkouts can share the folder: it
 * keeps the last KEEP files that a build used.
 */
const KEEP = 40;
export async function compactAll(files, cache = '.cache/compact') {
    mkdirSync(cache, {recursive: true});
    const self = readFileSync(import.meta.filename);
    const jobs = files.map((f, i) => {
        const {members = [], taken = [], script = false, starts, foreign} = f.options ?? {};
        const key = createHash('sha256').update(self).update(f.code).update(f.map?.mappings ?? '').update(JSON.stringify([script, starts, ...[members, taken, foreign?.all ?? [], foreign?.props ?? []].map(s => [...s])])).digest('hex').slice(0, 24) + '.json';
        return {...f, i, key};
    });
    const out = [], todo = [];
    for (const j of jobs) try { const r = JSON.parse(readFileSync(`${cache}/${j.key}`, 'utf8')); out[j.i] = {code: r.code, map: j.map && {...j.map, mappings: r.mappings}}; utimesSync(`${cache}/${j.key}`, new Date(), new Date()); } catch { todo.push(j); }
    // (Each thread takes the next step in line. The largest file is first, because it has the most steps after each other.)
    const waiting = [], idle = [], threads = [];
    const give = () => { while (waiting.length && idle.length) { const t = idle.pop(); t.task = waiting.shift(); t.postMessage(t.task.args); } };
    const run = (...args) => new Promise((resolve, reject) => { waiting.push({args, resolve, reject}); give(); });
    if (todo.length) for (let i = 0; i < Math.min(8, availableParallelism()); i++) {
        const thread = new Worker(new URL(import.meta.url), {workerData: 'compact'});
        thread.on('message', r => { const {task} = thread; idle.push(thread); give(); task.resolve(r); });
        thread.on('error', e => { for (const t of [thread.task, ...waiting.splice(0)]) t?.reject(e); });
        threads.push(thread); idle.push(thread);
    }
    todo.sort((a, b) => b.code.length - a.code.length);
    try {
        await Promise.all(todo.map(async j => {
            const r = await compactWith(run, j.code, j.map, j.options).catch(e => { throw new Error(`compact.mjs: dist/${j.name}: ${e.message}`, {cause: e}); });
            out[j.i] = r;
            writeFileSync(`${cache}/${j.key}`, JSON.stringify({code: r.code, mappings: r.map?.mappings}));
        }));
    } finally { for (const t of threads) t.terminate(); }
    const used = f => statSync(`${cache}/${f}`, {throwIfNoEntry: false})?.mtimeMs ?? 0;
    for (const [f] of readdirSync(cache).map(f => [f, used(f)]).sort((a, b) => b[1] - a[1]).slice(KEEP)) rmSync(`${cache}/${f}`, {force: true});
    return out;
}
if (!isMainThread && workerData === 'compact') parentPort.on('message', ([step, ...args]) => parentPort.postMessage(STEPS[step](...args)));
