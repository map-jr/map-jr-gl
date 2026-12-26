// The files of src/ for the build and the scripts, in src/ and in its subfolders (#104). The scripts find a file by
// its base name (`gl.ts`), so that a file can move to a subfolder without a change of the scripts: the build names a
// chunk by the base name of its file, and two files of src/ must not share a base name.
import {readdirSync} from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
export const srcDir = path.join(root, 'src');

const base = f => f.slice(f.lastIndexOf('/') + 1);

/**
 * The `.ts` files under `dir` (src/ by default), as paths relative to `dir` with `/` (`gl.ts`, `engine/gl.ts`), sorted
 * by base name so that the order does not change when a file moves. Throws when two files share a base name.
 */
export function srcFiles(dir = srcDir) {
    const files = readdirSync(dir, {recursive: true}).map(f => String(f).split(path.sep).join('/')).filter(f => f.endsWith('.ts') && !f.split('/').includes('node_modules'));
    const seen = new Map();
    for (const f of files) {
        if (seen.has(base(f))) throw new Error(`[map-jr-gl] src-files: ${path.relative(root, dir)}/${f} and ${path.relative(root, dir)}/${seen.get(base(f))} have the same file name. Rename one of them: the build and the scripts find a file of src/ by its name.`);
        seen.set(base(f), f);
    }
    return files.sort((a, b) => base(a) < base(b) ? -1 : base(a) > base(b) ? 1 : 0);
}

/** The path relative to `dir` (src/ by default) of the file with the base name `name` (`gl.ts` gives `gl.ts` or `engine/gl.ts`), or undefined. */
export function srcPath(name, dir = srcDir) {
    return srcFiles(dir).find(f => base(f) === name);
}

/**
 * The base name of the file `id` (a path that Vite or Rollup gives, with `/` or `\`) when it is in
 * `dir` or a subfolder of it, or null. (`?compat` is the copy of a file that the compat entry has: `compatCopy` in build.mjs.)
 */
export function srcBase(id, dir = srcDir) {
    const rel = path.relative(dir, path.resolve(id.replace(/\?compat$/, '')));
    return !rel || rel.startsWith('..') || path.isAbsolute(rel) ? null : path.basename(rel);
}
