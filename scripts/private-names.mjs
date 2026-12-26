// A build step that gives short names to private class members. The minifier does not shorten property names,
// and the engine has some hundreds of private members with long names.
//
// A name is shortened only when each use of it in src/ is one of these:
//   - the declaration of a `private` or `protected` member of a class
//   - `this.name`
// A name is kept when it appears anywhere as: a member that is not private, a property of something other than
// `this`, a key of an object literal or a destructuring pattern, a field of an interface or type, or a string.
// So a shortened name can never be the name of a message field, an option, or a property of the browser.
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
const INTERNAL = ['heightAt', 'cameraDistance', 'pixelsPerMetre', 'worldSize', 'screenToMerc', 'screenToGround', 'tileCover', 'customConstrain', 'projectTile', 'mercToScreen',
    'createImageTile', 'createTile', 'destroyTile', 'setLocationAt', 'tileMatrix4', 'tileMatrix',
    'tileScale', 'cameraPosition', 'recenterOnGround', 'uploadSprite', 'setIcons', 'zoomFloor',
    'varint', 'svarint', 'skip', 'constrain', 'occluded', 'loadIR', 'onReset', 'resets', 'expansionZoom', 'setFetch', 'dirty', 'hits', 'command', 'leaves',
    'globeness', 'flatZ', 'perspectiveAt', 'glyphsURL', 'iconsBehind', 'underside', 'drawnSent', 'fetchGlyphs', 'canvasRows', 'panned', 'refreshIcons', 'moveSprites',
    'insertBox', 'hitsBox', 'insert', 'rolled', 'lowUnder', 'groundTop', 'fogRange', 'onGlyphs', 'onGlyphsError', 'onPartError', 'noColumns', 'warm', 'toLine', 'linkGlobe', 'globeLinked',
    'backfillDem', 'replaceBatches', 'spriteTexture', 'iconOf', 'centered', 'isize', 'gpad', 'mids', 'free', 'repack',
    'scaleLat', 'gridNext', 'tallest', 'nearPlane', 'maxTexture', 'terrainLevel', 'coverLevel', 'footprints', 'loadGrid', 'withGlyphs', 'projectPoints', 'mlRule', 'drawDeferred', 'warmScripts', 'onWait'];

/** Calls `fn` for each node of a syntax tree, with its parent. */
function walk(node, fn, parent = null) {
    if (!node || typeof node.type !== 'string') return;
    fn(node, parent);
    for (const key in node) {
        const v = node[key];
        if (Array.isArray(v)) for (const c of v) walk(c, fn, node); else if (v && typeof v === 'object') walk(v, fn, node);
    }
}

/** Each use of a property name in one file: `sites` are the places that can be renamed, `other` the names to keep. */
function uses(code, file) {
    const sites = [], loose = [], strict = new Set(), exported = new Set(), other = {add: v => strict.add(v)}, name = k => k.type === 'Identifier' ? k.name : k.type === 'Literal' && typeof k.value === 'string' ? k.value : null;
    walk(parseAst(code, {lang: 'ts'}, file), (n, parent) => {
        if (n.type === 'Literal' && typeof n.value === 'string') other.add(n.value);
        else if (n.type === 'TemplateElement') for (const word of (n.value?.cooked ?? '').match(/[A-Za-z_$][\w$]*/g) ?? []) other.add(word);
        else if (n.type === 'MemberExpression' && !n.computed && n.property.type === 'Identifier') {
            if (n.object.type === 'ThisExpression') sites.push(n.property); else loose.push(n.object.type === 'Identifier' && n.object.name === 'gl' ? {...n.property, gl: true} : n.property);
        } else if (n.type === 'PropertyDefinition' || n.type === 'MethodDefinition' || n.type === 'AccessorProperty' || n.type === 'TSAbstractPropertyDefinition' || n.type === 'TSAbstractMethodDefinition') {
            const k = !n.computed && name(n.key);
            if (k && (n.accessibility === 'private' || n.accessibility === 'protected') && n.key.type === 'Identifier') sites.push({...n.key, declared: true}); else if (k && n.key.type === 'Identifier' && !n.static) loose.push({...n.key, member: true}); else if (k) other.add(k);
        } else if (n.type === 'TSParameterProperty') walk(n.parameter, p => { if (p.type === 'Identifier') other.add(p.name); });
        else if ((n.type === 'Property' || n.type === 'TSPropertySignature' || n.type === 'TSMethodSignature') && !n.computed) { const k = name(n.key); if (k) other.add(k); }
        else if (n.type === 'TSEnumMember') { const k = name(n.id); if (k) other.add(k); }
        if (n.type === 'ExportNamedDeclaration') {
            const d = n.declaration;
            if (d?.id?.type === 'Identifier') exported.add(d.id.name);
            for (const v of d?.declarations ?? []) if (v.id.type === 'Identifier') exported.add(v.id.name);
            for (const s of n.specifiers ?? []) { const k = name(s.exported); if (k) exported.add(k); }
        }
        void parent;
    });
    // `loose`: a property of something other than `this`, or a class member that is not private. `strict`: the rest.
    // `exported`: the names that the file exports. A call `module.name()` of such an export is a `loose` use.
    return {sites, loose, strict, exported};
}

/** The names that are safe to shorten, each with its short name. The most used names get the shortest ones. */
export function privateNames(dir = src, internal = INTERNAL) {
    const count = new Map(), declared = new Set(), other = new Set(), strict = new Set(), members = new Set(), exports = new Map(), webgl = new Set();
    for (const f of srcFiles(dir)) {
        const u = uses(readFileSync(path.join(dir, f), 'utf8'), f);
        for (const e of u.exported) if (!exports.has(e)) exports.set(e, f);
        for (const s of u.sites) { count.set(s.name, (count.get(s.name) ?? 0) + 1); if (s.declared) declared.add(s.name); }
        for (const o of u.strict) { other.add(o); strict.add(o); }
        for (const l of u.loose) { other.add(l.name); if (l.member) members.add(l.name); if (l.gl) webgl.add(l.name); }
        // (An internal name is counted with the private names, so that the names used most get the shortest names.)
        for (const l of [...u.sites, ...u.loose]) if (internal.includes(l.name)) count.set(l.name, (count.get(l.name) ?? 0) + 1);
    }
    for (const n of internal) {
        // Each `.name` of an internal name is renamed, so a call `module.name()` of an export would be renamed too (#475).
        if (exports.has(n)) throw new Error(`[map-jr-gl] private-names: the internal member "${n}" has the name of the export "${n}" of src/${exports.get(n)}. Rename the export or the member, or remove "${n}" from INTERNAL in scripts/private-names.mjs.`);
        // (`gl` is the WebGL context in src/: a method of it, such as `gl.depthRange`, must keep its name.)
        if (webgl.has(n)) throw new Error(`[map-jr-gl] private-names: the internal member "${n}" is also read from the WebGL context (gl.${n}). Remove "${n}" from INTERNAL in scripts/private-names.mjs.`);
        if (strict.has(n) || !members.has(n)) throw new Error(`private-names: "${n}" cannot be shortened (it is a key, a field of a type or a string, or no class declares it)`);
        declared.add(n); other.delete(n);
    }
    const names = [...declared].filter(n => !other.has(n) && n.length > 2).sort((a, b) => count.get(b) - count.get(a) || (a < b ? -1 : 1));
    const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', short = new Map();
    let i = 0;
    for (const n of names) {
        let s;
        do { s = '_' + (i < 52 ? letters[i] : letters[Math.floor(i / 52) - 1] + letters[i % 52]); i++; } while (other.has(s) || count.has(s));
        short.set(n, s);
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
 * the right lines of src/.
 */
export function shortenPrivateNames(dir = src, internal = INTERNAL) {
    const short = privateNames(dir, internal), shaders = shaderPaths(), map = (edited, id) => ({code: edited.toString(), map: edited.generateMap({source: id, hires: true})});
    return [{
        name: 'shorten-private-names',
        enforce: 'pre',
        transform(code, id) {
            const file = id.split('?')[0];
            // (Vite gives a path with forward slashes on each system. A file of a subfolder of `dir` is renamed too.)
            if (!file.endsWith('.ts') || !srcBase(file, dir)) return null;
            const u = uses(code, file), edited = new MagicString(code);
            for (const s of [...u.sites, ...u.loose.filter(l => internal.includes(l.name))]) if (short.has(s.name)) edited.overwrite(s.start, s.end, short.get(s.name));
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
