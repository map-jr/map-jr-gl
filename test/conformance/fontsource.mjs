// The font files of the `font-faces` render tests (#2701). MapLibre's harness serves node_modules/@fontsource at
// /fonts, and the styles name them `local://fonts/<package>/files/<file>.woff2`. This module downloads the five
// packages once into .cache/fonts/<package> and checks each against the integrity of the npm registry; they are not
// dependencies of this repository. The fonts are licensed under OFL-1.1; the files stay in the cache and are never
// committed or built into the library.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, renameSync, rmSync} from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
export const fontDir = path.join(root, '.cache/fonts');
export const version = '5.3.0';
const packages = {
    'noto-sans-devanagari': 'sha512-7khYmipS/5KAUUmrO1DKir8yL8XI00d0+ZE9BqbS8XF1jzObv6CpPOk3UeYxF+Pvi8bx9bBvprBCOcbx/eQWTQ==',
    'noto-sans-hebrew': 'sha512-7owtzuw9D+ipt0g8mcBGOm7MS/mv/REKsjSwEUe749UUsrnG54TSmusNn7oxv2GxbUORAzADLQ8ggdtt7oKkpg==',
    'noto-sans-khmer': 'sha512-gdbZkSmmMa7up92bksz5uKkjt70hCmLr9Q9B/Bxu4qYfXr+BvRLvf7NDAO4WP64coTdCcrzmHFciXirbdJEToQ==',
    'noto-sans-myanmar': 'sha512-/ja/Fbmtv4TRpd8LgnVFvDRFIzR0bvYaVCwGNK6Hnn5uBGccCfGFnZ7wRPG1/IyMnScVIjrnOmN+2jOL0b8tRQ==',
    'noto-sans-thai': 'sha512-ngqUyvDukkZUHypQbUJvUdAeYa2aYZsyeDTsdqMudf7GK2F2TK19OZ5kbo+37qsBtkNpmAMhEObQnWnzPqzKUw==',
};

/**
 * Downloads each missing package into `fontDir/<package>/files/` (the layout of node_modules/@fontsource) and warns for
 * a package that could not be fetched, whose tests then draw in a fallback font. Each package is unpacked beside its
 * folder and renamed when complete, so that a run that stops partway leaves nothing broken.
 */
export function ensureFontsource() {
    for (const [name, integrity] of Object.entries(packages)) {
        const target = path.join(fontDir, name);
        if (existsSync(path.join(target, 'files'))) continue;
        const partial = target + '.partial', file = partial + '.tgz';
        try {
            mkdirSync(fontDir, {recursive: true});
            rmSync(partial, {recursive: true, force: true});
            mkdirSync(partial, {recursive: true});
            execFileSync('curl', ['-sfL', '--retry', '3', '-o', file, `https://registry.npmjs.org/@fontsource/${name}/-/${name}-${version}.tgz`]);
            const got = 'sha512-' + createHash('sha512').update(readFileSync(file)).digest('base64');
            if (got !== integrity) throw new Error(`the download has ${got}, not ${integrity}`);
            execFileSync('tar', ['xzf', file, '-C', partial, '--strip-components=1', 'package/files', 'package/LICENSE']);
            rmSync(target, {recursive: true, force: true});
            renameSync(partial, target);
        } catch (e) {
            console.warn(`[render] Could not get @fontsource/${name} ${version} (${e.message}); the tests that use it draw in a fallback font.`);
        } finally {
            rmSync(file, {force: true});
            rmSync(partial, {recursive: true, force: true});
        }
    }
}
