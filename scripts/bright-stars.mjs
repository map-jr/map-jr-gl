// Writes src/geo/bright-stars.ts: the stars of the Yale Bright Star Catalog, 5th edition (Hoffleit and Warren, 1991),
// down to the visual magnitude LIMIT, for the real stars around the globe (#4108). The catalog is the ASCII file
// ybsc5.gz of http://tdc-www.harvard.edu/catalogs/bsc5.html (also at NASA HEASARC and CDS, catalog V/50).
// Run it with the path of that file: `node scripts/bright-stars.mjs path/to/ybsc5.gz`.
import {readFileSync, writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

// (The owner chose 3.5 on #4108: below it, the stars are faint at usual intensities, and the generated stars fill in.)
const LIMIT = 3.5;
const file = process.argv[2];
if (!file) throw new Error('bright-stars.mjs: give the path of ybsc5.gz (http://tdc-www.harvard.edu/catalogs/ybsc5.gz).');
const text = gunzipSync(readFileSync(file)).toString('latin1');

const stars = [];
for (const line of text.split('\n')) {
    const col = (a, b) => line.slice(a - 1, b).trim();
    if (!col(76, 77) || !col(103, 107)) continue; // (a few entries are not stars, and have no position or magnitude)
    const v = +col(103, 107);
    if (v > LIMIT) continue;
    const ra = (+col(76, 77) + +col(78, 79) / 60 + +col(80, 83) / 3600) * 15;
    const dec = (col(84, 84) === '-' ? -1 : 1) * (+col(85, 86) + +col(87, 88) / 60 + +col(89, 90) / 3600);
    const bv = col(110, 114) === '' ? 0.6 : +col(110, 114);
    stars.push([ra, dec, v, bv]);
}

// Four numbers in base 36 for each star, separated by commas, with the stars sorted by declination: the step of the
// declination from the star before, in steps of 2 arcminutes from -90 degrees; the right ascension in 8192 steps of a
// turn (2.6 arcminutes); the visual magnitude as (V + 2) * 10; and the color index as (B-V + 0.5) * 10, from 0 to 35.
// On the map an arcminute is less than a third of a CSS pixel. Text compresses better than base64 here.
stars.sort((a, b) => a[1] - b[1]);
let before = 0;
const numbers = stars.flatMap(([ra, dec, v, bv]) => {
    const d = Math.round((dec + 90) * 30), step = d - before;
    before = d;
    return [step, Math.round(ra / 360 * 8192) % 8192, Math.round((v + 2) * 10), Math.max(0, Math.min(35, Math.round((bv + 0.5) * 10)))];
});

writeFileSync(new URL('../src/geo/bright-stars.ts', import.meta.url), `// Written by scripts/bright-stars.mjs from the Yale Bright Star Catalog, 5th edition (Hoffleit and Warren, 1991):
// the ${stars.length} stars down to the visual magnitude ${LIMIT}, four numbers in base 36 each (see the script).
export const STARS = '${numbers.map(n => n.toString(36)).join(',')}';
`);
console.log(`bright-stars.mjs: ${stars.length} stars down to magnitude ${LIMIT}`);
