// Writes the version of package.json into each CDN URL (unpkg, jsdelivr) of the package that names a version. A release
// runs it after it changes the version (see "The steps" in docs/development.md): `node scripts/cdn-urls.mjs`.
// scripts/check-consistency.mjs reads the same URLs and fails when one names another version.
// A URL without a version stays as it is, and CHANGELOG.md is not read.
//
// It also writes the names of the files that a page loads early with `<link rel="modulepreload">`, such as
// dist/map-jr-gl-map-<hash>.js (#5526). They are the files that dist/map-jr-gl.js of that version imports: of the package on
// npm (read from unpkg), or of the local build for a version that is not published yet, so a release runs `pnpm build` first.
// `--check` changes nothing and fails when a URL names a file that the version does not import. Without an answer of unpkg it warns.
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// The two groups are the URL up to the version, and the version.
export const CDN_URL = /((?:unpkg\.com|cdn\.jsdelivr\.net\/npm)\/@map-jr\/map-jr-gl@)([^/\s"'`)]+)/g;

/** The files that can have such a URL, as paths from `root` with `/`. */
export function cdnFiles(root) {
    const under = dir => existsSync(path.join(root, dir)) ? readdirSync(path.join(root, dir), {recursive: true}).map(f => dir + '/' + f.split(path.sep).join('/')).sort() : [];
    return ['README.md', ...['docs', 'examples', 'website/app'].flatMap(under)]
        .filter(f => /\.(md|html|js|ts|jsx|vue|svelte)$/.test(f) && existsSync(path.join(root, f)));
}

/** The URL of a file whose name has a hash: the URL up to the name, the version, the name without the hash, and the hash. */
export const HASHED_URL = /((?:unpkg\.com|cdn\.jsdelivr\.net\/npm)\/@map-jr\/map-jr-gl@([^/\s"'`)]+)\/dist\/)(map-jr-gl-[\w-]+)-([\w-]{8})\.js/g;
const ENTRY = 'dist/map-jr-gl.js';

/** The files with a hash that the text of an entry imports: the name without the hash, and the whole name. */
export const hashedImports = code => new Map([...code.matchAll(/\bfrom\s*["'`]\.\/((map-jr-gl-[\w-]+)-[\w-]{8}\.js)["'`]/g)].map(m => [m[2], m[1]]));

/** The entry of `version` as npm has it, or null when the version is not published. Throws when there is no answer after three tries. */
async function publishedEntry(version) {
    for (let i = 1; ; i++) {
        try {
            const res = await fetch(`https://unpkg.com/@map-jr/map-jr-gl@${version}/${ENTRY}`, {signal: AbortSignal.timeout(10000)});
            if (res.status === 404) return null;
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return await res.text();
        } catch (e) {
            if (i === 3) throw new Error(`unpkg gave no answer (${e.cause?.message ?? e.message})`);
            await new Promise(r => setTimeout(r, 2000));
        }
    }
}

/** The entry of the local build, when it is a build of `version`. */
function builtEntry(root, version) {
    const file = path.join(root, ENTRY), code = existsSync(file) ? readFileSync(file, 'utf8') : '';
    return code.split('\n', 1)[0].includes(` ${version} `) ? code : null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const check = process.argv.includes('--check'), given = process.argv.slice(2).find(a => a !== '--check');
    const root = given ?? fileURLToPath(new URL('..', import.meta.url));
    const {version} = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
    const files = cdnFiles(root).map(file => ({file, text: readFileSync(path.join(root, file), 'utf8')}));
    const stop = message => { console.error(`cdn-urls: ${message}`); process.exit(1); };
    let names;
    if (files.some(f => f.text.match(HASHED_URL))) {
        let code;
        try { code = await publishedEntry(version); } catch (e) {
            if (!check) stop(`${e.message}, so the names of the files of ${version} are not known. Nothing was written. Run it again.`);
            console.warn(`cdn-urls: ${e.message}. The names of the files in the CDN URLs were not checked.`);
            process.exit(0);
        }
        code ??= builtEntry(root, version) ?? stop(`${version} is not on npm, and ${ENTRY} is not a build of it. Run "pnpm build", and then this script again.`);
        names = hashedImports(code);
    }
    let count = 0;
    for (const {file, text} of files) {
        const lines = text.split('\n').map((line, i) => {
            const now = line.replace(CDN_URL, (_, start) => start + version).replace(HASHED_URL, (url, start, _version, name) =>
                start + (names.get(name) ?? stop(`${file}:${i + 1}: ${ENTRY} of ${version} imports no file ${name}-<hash>.js. Write the files that it imports: ${[...names.values()].join(', ')}.`)));
            if (now !== line) { console.log(`${file}:${i + 1}: ${line.trim()} -> ${now.trim()}`); count++; }
            return now;
        });
        if (!check && lines.join('\n') !== text) writeFileSync(path.join(root, file), lines.join('\n'));
    }
    if (check && count) stop(`${count} lines with a CDN URL do not name the files of ${version}. Run "node scripts/cdn-urls.mjs" (for a version that is not published, after "pnpm build").`);
    console.log(count ? `Changed ${count} lines with a CDN URL to ${version}.` : `Each CDN URL names ${version} and its files.`);
}
