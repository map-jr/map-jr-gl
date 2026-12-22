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
/** A generator of numbers from 0 to 1 that gives the same numbers in each build. */
const random = (seed = 12345) => () => (seed = Math.imul(seed, 1103515245) + 12345 & 0x7fffffff) / 0x7fffffff;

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

const LETTERS = [...'etnriaoscludfpmhgvy_bxCwTOSEAkjIPDzFMLRNBUHWG$VqKJQXYZ'];

/**
 * Chooses the names of the bindings, and of `members`, so that the text repeats. The value of a name at a place is the
 * number of copies that the pieces of text around the place (2 to 6 words) have elsewhere, in the whole file and
 * in the 32 KB around it, with a limit: the second copy of a piece is worth more than the tenth. All names change at
 * once, so the search is simulated annealing: early passes also take a name that is a little worse.
 * @returns the edits `[start, end, text, member]`, in the order of `code` (`member`: the name of a member, not of a binding).
 */
export function chooseNames(code, {members = new Set(), taken = new Set(), passes = 100, script = false} = {}) {
    // (WEIGHT: the value of a piece of 2, 3, 4 and 6 words. These numbers, the heat and the passes gave the smallest worker file of those that #2861 measured.)
    const WEIGHT = [0, 0, 0.5, 2, 3, 0, 3], MAX = WEIGHT.length - 1, HEAT = 8, BLOCK = 14000, BITS = 22, MASK = (1 << BITS) - 1;
    const ast = parseAst(code), {bindings: found, globals} = bindingsOf(code, ast);
    // (`script`: the names at the top level of a classic script are globals, which other scripts of the page or the worker see: they stay.)
    const stays = b => script && !b.scope.parent, bindings = found.filter(b => !stays(b));
    globals.push(...found.filter(stays));
    const ownMembers = membersOf(ast, members, found), vars = [...bindings, ...ownMembers.vars].filter(v => v.occ.length);
    const uses = vars.flatMap(v => v.occ.map(id => ({id, v}))).sort((a, b) => a.id.start - b.id.start);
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
    for (const g of globals) count(g, 1);
    // The names that a member can have: one letter, then a letter and one of the most used letters.
    const memberNames = [...LETTERS, ...LETTERS.slice(0, 26).flatMap(a => LETTERS.slice(0, 8).map(b => a + b))].filter(n => /^[a-zA-Z_$]/.test(n) && (n.length > 1 || /[a-zA-Z]/.test(n)) && !taken.has(n) && !ownMembers.kept.includes(n));
    const inClass = new Map(), used = g => { let s = inClass.get(g); if (!s) inClass.set(g, s = new Map()); return s; };
    const countMember = (v, d) => { for (const g of [v.group, ...v.live]) { const s = used(g); s.set(v.name, (s.get(v.name) ?? 0) + d); } };
    for (const v of vars) { v.old = v.name; if (v.member) countMember(v, 1); else count(v, 1); }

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
    const value = Float64Array.from({length: 65536}, (_, i) => i / (i + 2)), rest = new Int32Array(most), rand = random();
    for (let pass = 0; pass < passes; pass++) {
        const t = HEAT * Math.max(0, 1 - pass / (passes - 3));
        for (const v of vars) {
            const {starts, lengths, factors, salts, places, worth} = v, W = starts.length, old = mix(number(v.name)), noise = t * Math.sqrt(v.at.length);
            for (let j = 0; j < W; j++) { const h = hash(starts[j], lengths[j]); add(finish(h, lengths[j]), block[starts[j]], -1); rest[j] = h - Math.imul(old, factors[j]) | 0; }
            let names;
            if (v.member) {
                countMember(v, -1);
                const sets = [v.group, ...v.live].map(used);
                names = memberNames.filter(c => !sets.some(s => s.get(c)));
                if (!names.includes(v.name)) names.push(v.name);
            } else {
                count(v, -1);
                names = [];
                let lo = 0, hi = 0;
                for (let k = 0; k < v.lives.length; k++) { lo |= low[v.lives[k]]; hi |= high[v.lives[k]]; }
                for (let c = 0; c < n1; c++) if (!inside[v.g * n1 + c] && !((c < 27 ? lo : hi) >> c % 27 & 1)) names.push(LETTERS[c]);
                if (v.name.length > 1) names.push(v.name);
            }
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
            if (v.member) countMember(v, 1); else count(v, 1);
            const x = mix(number(best));
            for (const i of v.at) text[i] = x;
            for (let j = 0; j < W; j++) add(finish(rest[j] + Math.imul(x, factors[j]) | 0, lengths[j]), block[starts[j]], 1);
        }
    }
    return uses.filter(p => p.v.name !== p.v.old).map(({id, v}) => [id.start, id.end,
        id.short ? `${v.old}:${v.name}` : id.importShort ? `${v.old} as ${v.name}` : id.exportShort ? `${v.name} as ${v.old}` : v.name, !!v.member]);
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

/** Makes a built file and its source map (an object, or null) smaller after gzip: see the top of this file. */
export function compact(code, map = null, options = {}) {
    const apply = pieces => { const r = moveMappings(map?.mappings ?? '', code, pieces); code = r.code; if (map) map = {...map, mappings: r.mappings}; };
    const edits = chooseNames(code, options), renamed = moveMappings('', code, edited(code, edits.filter(e => !e[3]))).code;
    if (plainNames(renamed) !== plainNames(code)) throw new Error('compact.mjs: the new names of the local variables change what the file does.');
    apply(edited(code, edits));
    const before = contentOf(code);
    apply(orderPieces(code));
    if (contentOf(code) !== before) throw new Error('compact.mjs: the new order of the functions and methods changes what the file does.');
    return {code, map};
}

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
        const {members = [], taken = [], script = false} = f.options ?? {};
        const key = createHash('sha256').update(self).update(f.code).update(f.map?.mappings ?? '').update([script, ...members, 0, ...taken].join()).digest('hex').slice(0, 24) + '.json';
        return {...f, i, key};
    });
    const out = [], todo = [];
    for (const j of jobs) try { const r = JSON.parse(readFileSync(`${cache}/${j.key}`, 'utf8')); out[j.i] = {code: r.code, map: j.map && {...j.map, mappings: r.mappings}}; utimesSync(`${cache}/${j.key}`, new Date(), new Date()); } catch { todo.push(j); }
    todo.sort((a, b) => b.code.length - a.code.length);
    await Promise.all(Array.from({length: Math.min(todo.length, availableParallelism())}, () => new Promise((resolve, reject) => {
        const thread = new Worker(new URL(import.meta.url), {workerData: 'compact'});
        let job;
        const next = () => { job = todo.shift(); if (job) thread.postMessage(job); else { resolve(); thread.terminate(); } };
        thread.on('message', r => { out[job.i] = r; writeFileSync(`${cache}/${job.key}`, JSON.stringify({code: r.code, mappings: r.map?.mappings})); next(); });
        thread.on('error', e => reject(new Error(`compact.mjs: dist/${job.name}: ${e.message}`, {cause: e})));
        next();
    })));
    const used = f => statSync(`${cache}/${f}`, {throwIfNoEntry: false})?.mtimeMs ?? 0;
    for (const [f] of readdirSync(cache).map(f => [f, used(f)]).sort((a, b) => b[1] - a[1]).slice(KEEP)) rmSync(`${cache}/${f}`, {force: true});
    return out;
}
if (!isMainThread && workerData === 'compact') parentPort.on('message', ({code, map, options}) => parentPort.postMessage(compact(code, map, options)));
