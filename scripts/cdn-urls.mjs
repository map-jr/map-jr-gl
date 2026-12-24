// Writes the version of package.json into each CDN URL (unpkg, jsdelivr) of the package that names a version. A release
// runs it after it changes the version (see "The steps" in docs/development.md): `node scripts/cdn-urls.mjs`.
// scripts/check-consistency.mjs reads the same URLs and fails when one names another version.
// A URL without a version stays as it is, and CHANGELOG.md is not read.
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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const root = process.argv[2] ?? fileURLToPath(new URL('..', import.meta.url));
    const {version} = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
    let count = 0;
    for (const file of cdnFiles(root)) {
        const lines = readFileSync(path.join(root, file), 'utf8').split('\n');
        const before = count;
        lines.forEach((line, i) => {
            lines[i] = line.replace(CDN_URL, (url, start, old) => {
                if (old === version) return url;
                console.log(`${file}:${i + 1}: ${old} -> ${version}`);
                count++;
                return start + version;
            });
        });
        if (count > before) writeFileSync(path.join(root, file), lines.join('\n'));
    }
    console.log(count ? `Changed ${count} CDN URLs to ${version}.` : `Each CDN URL already names ${version}.`);
}
