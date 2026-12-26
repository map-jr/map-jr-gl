/**
 * Reads tiles straight out of a PMTiles (v3) archive with HTTP range requests, so a whole tileset can sit on plain
 * static hosting. A source points at one with `url: "pmtiles://https://example.com/tiles.pmtiles"`.
 */
import {newPMCache, type PMCache} from './tile-fetch.ts';
import {httpError} from './requests.ts';

type Fetch = typeof fetch;
interface Entry { id: number; offset: number; length: number; run: number }
export interface PMHeader {
    rootOffset: number; rootLength: number; metaOffset: number; metaLength: number; leafOffset: number; dataOffset: number;
    internalCompression: number; tileCompression: number; tileType: number; minZoom: number; maxZoom: number;
}

const TILE_TYPES = ['', 'mvt', 'png', 'jpeg', 'webp', 'avif'];

/**
 * The most bytes that one range request asks for, and that one directory, the metadata or one tile decompresses to: 64 MB.
 * The root directory has at most 16 KB, a leaf directory of a planet archive a few MB, and a tile a few MB. The sizes come
 * from the header and the directories, which another party writes, so a larger part fails alone, before its memory is taken (#4079).
 */
const LIMIT = 64 << 20;
/** The errors that say that a part of an archive could not be read, and not that its request failed. An archive that was replaced gives them to a reader with the old directories. */
export const broken = new WeakSet<object>();
const unreadable = (message: string) => { const e = new Error(message); broken.add(e); return e; };
const tooLargePart = (url: string, what: string) => unreadable(`[map-jr-gl] E4079 PMTiles ${url}: the ${what} is larger than 64 MB, the most that the reader takes of one part of an archive. Check the archive, for example with "pmtiles verify".`);

/** `url` and `what` name the part in the message when it decompresses to more than `LIMIT`. */
async function inflate(bytes: Uint8Array, compression: number, url: string, what: string): Promise<Uint8Array> {
    if (compression <= 1) return bytes;
    if (compression !== 2) throw new Error('PMTiles: the archive must use gzip');
    // The stream is read with a running total and canceled above the limit: a few KB of gzip can expand to gigabytes.
    const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(), parts: Uint8Array[] = [];
    let n = 0;
    // (The stream rejects with a `TypeError`, as `fetch` does for a dropped connection.)
    for (let r; !(r = await reader.read().catch(e => { throw unreadable(`PMTiles: the ${what} is not valid gzip (${(e as Error)?.message})`); })).done;) {
        parts.push(r.value);
        if ((n += r.value.length) > LIMIT) { reader.cancel(); throw tooLargePart(url, what); }
    }
    const out = new Uint8Array(n);
    n = 0;
    for (const b of parts) out.set(b, n), n += b.length;
    return out;
}

/** Tile z/x/y to its position along the archive's Hilbert curve. */
export function tileId(z: number, x: number, y: number): number {
    let id = 0;
    for (let i = 0; i < z; i++) id += 4 ** i;
    let d = 0, tx = x, ty = y;
    for (let s = 2 ** z / 2; s >= 1; s /= 2) {
        const rx = (tx & s) > 0 ? 1 : 0, ry = (ty & s) > 0 ? 1 : 0;
        d += s * s * ((3 * rx) ^ ry);
        if (ry === 0) {
            if (rx === 1) { tx = s - 1 - tx; ty = s - 1 - ty; }
            [tx, ty] = [ty, tx];
        }
    }
    return id + d;
}

function parseDirectory(b: Uint8Array): Entry[] {
    let pos = 0;
    const varint = () => {
        let v = 0, mul = 1, byte;
        // A read past the end is a truncated or hostile directory, not zeros: without this a count below could be met
        // by reading undefined bytes as zeros (security audit 2026-12-10).
        do { if (pos >= b.length) throw unreadable(`PMTiles: the directory of ${b.length} bytes ends inside a number`); byte = b[pos++]; v += (byte & 0x7f) * mul; mul *= 128; } while (byte & 0x80);
        return v;
    };
    // Each entry has at least four one-byte varints (its id delta, run, length and offset), so a count above the length
    // of the buffer cannot be real. Refuse it before allocating, or a few bytes could ask for billions of entries and
    // exhaust the heap (security audit 2026-12-10).
    const n = varint(), entries: Entry[] = [];
    if (n > b.length) throw unreadable(`PMTiles: the directory claims ${n} entries in ${b.length} bytes`);
    let id = 0;
    for (let i = 0; i < n; i++) { id += varint(); entries.push({id, offset: 0, length: 0, run: 0}); }
    for (const e of entries) e.run = varint();
    for (const e of entries) e.length = varint();
    entries.forEach((e, i) => {
        const v = varint();
        // Zero means "directly after the previous entry", which is how contiguous tiles are stored compactly.
        e.offset = v === 0 && i > 0 ? entries[i - 1].offset + entries[i - 1].length : v - 1;
    });
    return entries;
}

const tooLarge = (url: string, n: number) => new Error(`[map-jr-gl] E277 PMTiles ${url}: the server ignores Range requests, so each tile would download the whole file (${Math.round(n / 1048576)} MB). Serve the file from a server that supports Range requests.`);

export class PMTiles {
    private header?: Promise<{h: PMHeader; root: Entry[]; first: Uint8Array}>;
    private leaves = new Map<number, Promise<Entry[]>>();
    /** The bytes that the root directory and each leaf directory take in memory, about: 64 for each entry. */
    private rootBytes = 0; private leafBytes = new Map<number, number>();
    private fetchFn: Fetch;
    /** The whole file, when the server answered a range request with 200. */
    private whole?: Uint8Array;
    constructor(readonly url: string, fetchFn: Fetch = fetch, private heads = new Map<string, Uint8Array>(), /** The most bytes of the leaf directories that it keeps (always at most 64 of them). */ private most = Infinity) {
        // Always called as a plain function: browsers and Workers reject a global `fetch` invoked as a method of another object.
        this.fetchFn = (...a) => fetchFn(...a);
    }

    /** The bytes that the reader keeps in memory, about. */
    get held(): number { return this.rootBytes + this.leavesHeld() + (this.whole?.length ?? 0); }
    /** A request for the header or for a leaf directory still runs. */
    get waiting(): boolean { return !!this.header && !this.rootBytes || this.leaves.size > this.leafBytes.size; }
    private leavesHeld() { let n = 0; for (const b of this.leafBytes.values()) n += b; return n; }
    private forget(offset: number) { this.leaves.delete(offset); this.leafBytes.delete(offset); }

    /** `fetchFn`: the requests of one map follow the rules of that map, also for an archive that another map opened. */
    private async range(offset: number, length: number, signal?: AbortSignal, fetchFn = this.fetchFn): Promise<Uint8Array> {
        if (this.whole) return this.whole.subarray(offset, offset + length);
        if (!(length >= 0 && length <= LIMIT)) throw tooLargePart(this.url, `range of ${length} bytes at ${offset}`);
        const res = await fetchFn(this.url, {headers: {Range: `bytes=${offset}-${offset + length - 1}`}, signal});
        if (res.status !== 206 && res.status !== 200) throw httpError('PMTiles archive', this.url, res.status);
        // A server that ignores Range sends the whole file with 200. Keep it (up to 64 MB) and answer later ranges
        // from it, instead of downloading the whole file again for each range.
        const full = res.status === 200, size = +(res.headers.get('content-length') ?? 0);
        if (full && size > LIMIT) { res.body?.cancel(); throw tooLarge(this.url, size); }
        if (!full || !res.body) {
            const bytes = new Uint8Array(await res.arrayBuffer());
            if (!full) return bytes;
            if (bytes.length > LIMIT) throw tooLarge(this.url, bytes.length);
            return (this.whole = bytes).subarray(offset, offset + length);
        }
        // Without Content-Length, read the stream and stop as soon as it passes the limit.
        const reader = res.body.getReader(), parts: Uint8Array[] = [];
        let n = 0;
        for (let r; !(r = await reader.read()).done;) {
            parts.push(r.value);
            if ((n += r.value.length) > LIMIT) { reader.cancel(); throw tooLarge(this.url, n); }
        }
        const bytes = new Uint8Array(n);
        n = 0;
        for (const b of parts) bytes.set(b, n), n += b.length;
        return (this.whole = bytes).subarray(offset, offset + length);
    }

    private open(fetchFn?: Fetch) {
        return this.header ??= (async () => {
            // The header and (almost always) the whole root directory fit in the first 16 KB.
            const first = this.heads.get(this.url) ?? await this.range(0, 16384, undefined, fetchFn), v = new DataView(first.buffer, first.byteOffset, first.byteLength);
            if (String.fromCharCode(...first.subarray(0, 7)) !== 'PMTiles' || first[7] !== 3) throw new Error(`${this.url} is not a PMTiles v3 archive`);
            const u64 = (o: number) => v.getUint32(o, true) + v.getUint32(o + 4, true) * 2 ** 32;
            const h: PMHeader = {
                rootOffset: u64(8), rootLength: u64(16), metaOffset: u64(24), metaLength: u64(32), leafOffset: u64(40), dataOffset: u64(56),
                internalCompression: first[97], tileCompression: first[98], tileType: first[99], minZoom: first[100], maxZoom: first[101],
            };
            const end = h.rootOffset + h.rootLength;
            const rootBytes = end <= first.length ? first.subarray(h.rootOffset, end) : await this.range(h.rootOffset, h.rootLength, undefined, fetchFn);
            const root = parseDirectory(await inflate(rootBytes, h.internalCompression, this.url, 'root directory'));
            this.rootBytes = root.length * 64 + first.length;
            return {h, root, first};
        })().catch(err => { this.header = undefined; throw err; });
    }

    async info() {
        const {h, first} = await this.open(), end = h.metaOffset + h.metaLength, rootEnd = h.rootOffset + h.rootLength;
        // (The metadata is in the first bytes too, for most archives: no second request.)
        const meta = h.metaLength ? JSON.parse(new TextDecoder().decode(await inflate(end <= first.length ? first.subarray(h.metaOffset, end) : await this.range(h.metaOffset, h.metaLength), h.internalCompression, this.url, 'metadata'))) : {};
        // The bounds of the header (bytes 102-117, int32 degrees × 10^7); all zero, empty, or across the antimeridian (west > east) means none: the tiles are not limited.
        const v = new DataView(first.buffer, first.byteOffset), b = [0, 4, 8, 12].map(o => v.getInt32(102 + o, true) / 1e7);
        return {type: TILE_TYPES[h.tileType] ?? '', minzoom: h.minZoom, maxzoom: h.maxZoom, bounds: b[0] < b[2] && b[1] < b[3] ? b : undefined, attribution: meta.attribution as string | undefined, metadata: meta,
            /** The header and the root directory, for the threads that read the tiles (see `heads`). */
            head: rootEnd <= first.length ? first.slice(0, rootEnd) : undefined};
    }

    /** One tile's bytes (decompressed), or null when the archive has no such tile. */
    async tile(z: number, x: number, y: number, signal?: AbortSignal, fetchFn?: Fetch): Promise<Uint8Array | null> {
        const {h, root} = await this.open(fetchFn), id = tileId(z, x, y);
        let dir = root;
        for (let depth = 0; depth < 4; depth++) {
            // Last entry whose id is not past the one wanted.
            let lo = 0, hi = dir.length - 1, found = -1;
            while (lo <= hi) { const mid = (lo + hi) >> 1; if (dir[mid].id <= id) { found = mid; lo = mid + 1; } else hi = mid - 1; }
            if (found < 0) return null;
            const e = dir[found];
            if (e.run > 0) return id < e.id + e.run ? inflate(await this.range(h.dataOffset + e.offset, e.length, signal, fetchFn), h.tileCompression, this.url, `tile ${z}/${x}/${y}`) : null;
            // A run of zero marks a pointer to a leaf directory covering this part of the curve.
            let leaf = this.leaves.get(e.offset);
            if (!leaf) {
                const made = leaf = this.range(h.leafOffset + e.offset, e.length, undefined, fetchFn).then(b => inflate(b, h.internalCompression, this.url, 'leaf directory')).then(parseDirectory);
                this.leaves.set(e.offset, leaf);
                leaf.then(d => {
                    if (this.leaves.get(e.offset) !== made) return;
                    this.leafBytes.set(e.offset, d.length * 64);
                    for (const o of this.leafBytes.keys()) if (this.leavesHeld() > this.most) this.forget(o);
                }, () => { if (this.leaves.get(e.offset) === made) this.forget(e.offset); });
                if (this.leaves.size > 64) this.forget(this.leaves.keys().next().value!);
            }
            dir = await leaf;
        }
        return null;
    }
}

/** The reader of an archive, from the cache of one map (without a cache, a new reader that nothing else shares). */
export function archive(url: string, fetchFn?: Fetch, cache: PMCache = newPMCache()): PMTiles {
    let a = cache.archives.get(url) as PMTiles | undefined;
    if (!a) cache.archives.set(url, a = new PMTiles(url, fetchFn, cache.heads));
    return a;
}
