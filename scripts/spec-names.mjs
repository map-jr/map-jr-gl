// The edits of the plugin `spec-names` of build.mjs, in a module of their own so that test/unit can check them.

/**
 * Makes the table `SPEC` of src/style/style.ts smaller in the built files, and adds a loop after it that puts back what
 * is left out when the module loads, so `SPEC` holds the same values as in src/ (#2342, #2861). It leaves out:
 *   - the layer type at the start of a property name (`'fill-outline-color'` in `fill` is `'-outline-color'`), and `text`
 *     in `symbol`;
 *   - the whole name when the key gives it: `strokeColor` in `circle` is `circle-stroke-color`, and `iconSize` and
 *     `symbolSpacing` in `symbol` are `icon-size` and `symbol-spacing`;
 *   - the kind `'number'` of a property whose default is a number, and the kind `'string'` of any other.
 * Another name stays as it is (`'icon-image'`, `'resampling'`).
 * @returns `[start, end, text]` for each edit, in the order of `code`; the last one inserts the loop.
 */
export function specNames(code) {
    const start = code.indexOf('\nexport const SPEC'), end = code.slice(start).search(/\n};\r?\n/) + start;
    if (start < 0 || end < 0) throw new Error('scripts/spec-names.mjs: src/style/style.ts has no "export const SPEC = {" that ends with a line "};".');
    const edits = [];
    let type = null;
    for (let at = start + 1; at < end; at = code.indexOf('\n', at) + 1) {
        const line = code.slice(at, code.indexOf('\n', at));
        const head = /^ {4}'?([\w-]+)'?: \{/.exec(line);
        if (head) { type = head[1]; continue; }
        const [, before, key, name, kind, number] = type && /^( {8}(\w+): \[)'([\w-]+)'(?:, '(\w+)', (?=(-?[\d.]|NaN)?))?/.exec(line) || [], prefix = type === 'symbol' ? 'text' : type;
        if (!name) continue;
        const from = at + before.length, byKey = key.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
        if (name === (OWN_START.test(key) ? '' : prefix + '-') + byKey) edits.push([from, from + name.length + 2, '']);
        else if (name.startsWith(prefix + '-')) edits.push([from + 1, from + 1 + prefix.length, '']);
        if (kind === (number ? 'number' : 'string')) edits.push([from + name.length + 4, from + name.length + 4 + kind.length + 2, '']);
    }
    if (!edits.length) throw new Error('scripts/spec-names.mjs: no name of SPEC in src/style/style.ts starts with its layer type.');
    const after = end + '\n};'.length;
    edits.push([after, after, `\nfor (const t in SPEC) for (const k in SPEC[t]) { const p = SPEC[t][k], n = p[0] ?? (${OWN_START}.test(k) ? '' : '-') + k.replace(/[A-Z]/g, c => '-' + c.toLowerCase()); p[0] = n[0] === '-' ? (t === 'symbol' ? 'text' : t) + n : n; p[1] ??= typeof p[2] === 'number' ? 'number' : 'string'; }`]);
    return edits;
}

/** The keys of `symbol` whose property name does not start with `text-`: `iconSize`, `symbolSpacing`. */
const OWN_START = /^(ic|sy)/;
