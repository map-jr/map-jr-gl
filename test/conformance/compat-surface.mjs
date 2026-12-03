// What the entry `@map-jr/map-jr-gl/maplibre-compat` has, read from the source as text: the methods of its `Map`, the
// methods that are accepted with no effect, the values and the types that it exports, and the events that it fires.
// ecosystem.mjs compares these with what plugins and wrappers for MapLibre GL JS use.
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {srcPath} from '../../scripts/src-files.mjs';

/** A file of `src/` of the library at `root`, by its file name, in src/ or in a subfolder of it (#104). */
const readSrc = (root, file) => readFileSync(path.join(root, 'src', srcPath(file, path.join(root, 'src')) ?? file), 'utf8');

/** The public method names of a class, read from source text (declaration files and the source of this library share this layout). */
export const methodsOf = (text, classNames) => {
    const names = new Set();
    for (const cls of classNames) {
        const start = text.search(new RegExp(`^(export )?(declare )?(abstract )?class ${cls.replace('$', '\\$')}\\b`, 'm'));
        if (start < 0) continue;
        for (const m of text.slice(start, text.indexOf('\n}', start)).matchAll(/^(?:\t|    |  )(?:(private|protected|static|readonly) )?(?:async )?([A-Za-z]\w*)(?:<[^>(]*>)?\(/gm)) {
            if (!m[1] && !['constructor', 'if', 'for', 'while', 'switch', 'return', 'function', 'catch'].includes(m[2])) names.add(m[2]);
        }
    }
    return names;
};

/**
 * The names that a module exports, read from its text. `values` has the classes, functions and constants, and `types`
 * has the names that exist only for TypeScript. A line `export * from` is not followed.
 */
export const exportsOf = text => {
    const values = new Set(), types = new Set();
    for (const m of text.matchAll(/^export (type )?\{([^}]*)\}/gm)) {
        for (const part of m[2].split(',').map(s => s.trim()).filter(Boolean)) {
            const isType = !!m[1] || part.startsWith('type ');
            (isType ? types : values).add(part.replace(/^type /, '').split(' as ').pop().trim());
        }
    }
    for (const m of text.matchAll(/^export (?:declare )?(?:abstract )?(?:const|let|var|function|class) (\w+)/gm)) values.add(m[1]);
    for (const m of text.matchAll(/^export (?:declare )?(?:type|interface) (\w+)/gm)) types.add(m[1]);
    return {values, types};
};

/** The classes of the entry whose instances wrappers keep and call methods on. */
export const INSTANCE_CLASSES = ['Marker', 'Popup', 'AttributionControl', 'NavigationControl', 'ScaleControl', 'FullscreenControl', 'GeolocateControl', 'TerrainControl', 'GlobeControl'];

/**
 * The public methods of class `cls` of `src/<file>`, with the methods of the classes that it extends. A parent class is
 * found in the same file or through an `import {Name as Alias} from './x.ts'` of that file.
 */
const methodsWithParents = (root, file, cls) => {
    const text = readSrc(root, file), names = methodsOf(text, [cls]);
    const parent = new RegExp(`^(?:export )?(?:abstract )?class ${cls}\\b[^{]*?\\bextends (\\w+)`, 'm').exec(text)?.[1];
    if (!parent) return names;
    let where = [file, parent];
    for (const m of text.matchAll(/^import \{([^}]*)\} from '(?:\.\.?\/)+(?:[\w-]+\/)*([\w-]+\.ts)'/gm)) {
        for (const part of m[1].split(',').map(s => s.trim().replace(/^type /, ''))) {
            const [orig, alias = orig] = part.split(' as ').map(s => s.trim());
            if (alias === parent) where = [m[2], orig];
        }
    }
    for (const n of methodsWithParents(root, ...where)) names.add(n);
    return names;
};

/** Reads the compat entry of the library at `root` (the folder that has `src/`). */
/**
 * The public setters of src/compat/compat-map.ts that are accepted and have no effect: a method `set...` whose body is only a call of
 * `this.unsupported(`. A setter that works and sits in the same section is not one of them (#1876).
 */
export function inertSetters(compat) {
    return new Set(compat.split(/\n(?=    \S)/).filter(c => c.split('\n').length <= 3 && /this\.unsupported\(/.test(c)).map(c => c.match(/^    (set[A-Z]\w*)\(/)?.[1]).filter(Boolean));
}
export function compatSurface(root) {
    const src = file => readSrc(root, file);
    const core = src('map.ts'), compat = src('compat-map.ts'), entry = src('maplibre-compat.ts');
    // The map of the entry is the core class and the class that extends it.
    const methods = new Set([...methodsOf(core, ['Map']), ...methodsOf(compat, ['Map'])]);
    const inert = inertSetters(compat);
    const {values, types} = exportsOf(entry);
    // (The entry has `export type * from './compat-types.ts'`.)
    for (const name of exportsOf(src('compat-types.ts')).types) types.add(name);
    // An event counts if its name is in the source in quotes. The touch events are built from parts there, so they are listed.
    const sources = [core, compat, src('overlays.ts'), src('controls.ts')].join('\n');
    const events = new Set([...[...sources.matchAll(/'([a-z]+)'/g)].map(m => m[1]), 'touchstart', 'touchmove', 'touchend', 'touchcancel']);
    // The methods of the classes in INSTANCE_CLASSES, as the entry exports them: its own class, or the one of the file it re-exports.
    const instanceMethods = {};
    for (const name of INSTANCE_CLASSES) {
        const local = new RegExp(`^export class ${name}\\b`, 'm').test(entry);
        const from = new RegExp(`^export \\{[^}]*\\b${name}\\b[^}]*\\} from '(?:\\.\\.?/)+(?:[\\w-]+/)*([\\w-]+\\.ts)'`, 'm').exec(entry)?.[1]
            ?? new RegExp(`^import \\{[^}]*\\b${name}\\b[^}]*\\} from '(?:\\.\\.?/)+(?:[\\w-]+/)*([\\w-]+\\.ts)'`, 'm').exec(entry)?.[1];
        instanceMethods[name] = methodsWithParents(root, local ? 'maplibre-compat.ts' : from, name);
    }
    return {methods, inert, values, types, events, instanceMethods};
}
