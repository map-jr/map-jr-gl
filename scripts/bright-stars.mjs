// Writes src/geo/bright-stars.ts: the stars of the Yale Bright Star Catalog, 5th edition (Hoffleit and Warren, 1991),
// down to the visual magnitude LIMIT, for the real stars around the globe (#4108). The catalog is the ASCII file
// ybsc5.gz of http://tdc-www.harvard.edu/catalogs/bsc5.html (also at NASA HEASARC and CDS, catalog V/50).
// Run it with the path of that file: `node scripts/bright-stars.mjs path/to/ybsc5.gz`.
import {readFileSync, writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

const LIMIT = 5;
const file = process.argv[2];
if (!file) throw new Error('bright-stars.mjs: give the path of ybsc5.gz (http://tdc-www.harvard.edu/catalogs/ybsc5.gz).');
const text = gunzipSync(readFileSync(file)).toString('latin1');

// Each star is 6 bytes: the right ascension (16 bits, a full turn), the declination (16 bits, from -90 to 90 degrees),
// the visual magnitude ((V + 2) * 20) and the color index B-V ((B-V + 0.5) * 80), both in one byte. The positions are
// for J2000; a step of the right ascension is 20 arcseconds.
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
// (Sorted by right ascension, so that gzip finds more repeats in the first bytes.)
stars.sort((a, b) => a[0] - b[0]);
const bytes = new Uint8Array(stars.length * 6), clampByte = x => Math.max(0, Math.min(255, Math.round(x)));
stars.forEach(([ra, dec, v, bv], i) => {
    const a = Math.round(ra / 360 * 65536) & 0xffff, d = Math.round((dec + 90) / 180 * 65535);
    bytes.set([a >> 8, a & 255, d >> 8, d & 255, clampByte((v + 2) * 20), clampByte((bv + 0.5) * 80)], i * 6);
});

writeFileSync(new URL('../src/geo/bright-stars.ts', import.meta.url), `// Written by scripts/bright-stars.mjs from the Yale Bright Star Catalog, 5th edition (Hoffleit and Warren, 1991):
// the ${stars.length} stars down to the visual magnitude ${LIMIT}, 6 bytes each (see the script), in base64.
export const STARS = '${Buffer.from(bytes).toString('base64')}';
`);
console.log(`bright-stars.mjs: ${stars.length} stars down to magnitude ${LIMIT}`);
