/**
 * The PMTiles archives of `querySource` and `queryElevation` (#5509): calls share the header and the directories of an
 * archive, also while a call still waits for them, for a minute. A map does not use this file: it has a cache of its own (`PMCache`).
 */
import {broken, PMTiles} from './pmtiles.ts';

type Fetch = typeof fetch;
/**
 * How the calls read one archive. `key` has all that decides about its requests (the `fetch`, the headers, the allowed
 * hosts, ...): calls with another key share nothing. `head` makes the request for the header, and `rest` the others.
 */
export interface ArchiveRequests {
    key: string; head: Fetch; rest: Fetch;
    /** The number of archives that were open when the call first read this one: an older one can be out of date. */
    since?: number;
    /** The archive that the call keeps, and what gives it back at the end of the call. */
    kept?: Shared; release?: () => void;
}
type Info = Pick<Awaited<ReturnType<PMTiles['info']>>, 'minzoom' | 'maxzoom' | 'bounds' | 'attribution'>;

/** An archive is read again after a minute: a server can give no `ETag` and no `Last-Modified`, and a call that finds no tile makes no request that shows a change. */
const AGE = 60000;
/** The most archives, and the most bytes of all archives that no call uses. The directories of one archive have at most half of them. */
const ARCHIVES = 16, BYTES = 32 << 20;

let opened = 0;
class Shared {
    readonly pm: PMTiles;
    readonly number = ++opened;
    /** The calls that wait. */
    users = 0;
    /** The calls that read it and have not ended. */
    keepers = 0;
    private asking = false;
    /** Two versions of the archive answer in turn (servers that disagree about its `ETag`): a change ends no read any more. */
    lenient = false;
    /** What a read rejects with when the archive is not the one of the header. */
    readonly changed = new Error('the archive changed');
    private info?: Promise<Info>;
    private tag?: string;
    private stop = new AbortController();
    readonly timer: ReturnType<typeof setTimeout>;
    constructor(url: string, readonly key: string, {head, rest}: ArchiveRequests, fresh: boolean) {
        this.timer = setTimeout(() => drop(this), AGE);
        // (The timer does not keep a Node.js process alive.)
        (this.timer as {unref?: () => void}).unref?.();
        this.pm = new PMTiles(url, async (input, init) => {
            const run = (init?.headers as Record<string, string>).Range.startsWith('bytes=0-') ? head : rest;
            // (The request for a tile has the signal of its call. The header and the directories are for all calls. A page
            // asks past the cache of the browser after a change, which can still have the old header.)
            const res = await run(input, {...init, signal: init?.signal ?? this.stop.signal, ...fresh && globalThis.document && {cache: 'no-cache' as const}});
            // (A page can read `ETag` of another origin only when the server allows it, and `Last-Modified` always.)
            const tag = res.status < 500 ? (res.headers.get('etag') ?? res.headers.get('last-modified'))?.replace(/^W\//, '') : undefined;
            if (tag && tag !== (this.tag ??= tag) && !this.lenient) { void res.body?.cancel(); throw this.changed; }
            return res;
        }, undefined, BYTES / 2);
    }
    /** The zoom range, the bounds and the attribution. (Without the rest of the metadata, which can be large.) */
    about(): Promise<Info> {
        if (!this.info) {
            this.asking = true;
            this.info = this.pm.info().then(({minzoom, maxzoom, bounds, attribution}) => ({minzoom, maxzoom, bounds, attribution}), e => { this.info = undefined; throw e; }).finally(() => { this.asking = false; });
        }
        return this.info;
    }
    /** A call is gone. When it was the last one, the requests for the header and the directories that still run stop, and a later call opens the archive again. */
    leave() { if (!--this.users && (this.asking || this.pm.waiting)) { drop(this); this.stop.abort(); } }
}

/** The archives by key, the one used last at the end. */
const archives = new Map<string, Shared>();
function drop(a: Shared) {
    clearTimeout(a.timer);
    if (archives.get(a.key) === a) archives.delete(a.key);
}
/** Forgets the archives used longest ago that are past the limits. One that a call uses stays until the call ends: the whole file of a server without Range requests would be downloaded again for the next tile. */
function trim() {
    let n = archives.size, bytes = 0;
    for (const a of archives.values()) bytes += a.pm.held;
    for (const a of [...archives.values()]) if ((n > ARCHIVES || bytes > BYTES) && !a.keepers) { n--; bytes -= a.pm.held; drop(a); }
}

/**
 * Runs `read` with the shared reader of the archive `url`. When the archive has changed since its header was read, it is
 * opened again and `read` runs again. A server can send no `ETag` and no `Last-Modified`. So a part that cannot be read, from an
 * archive that was opened before this call, is read once more from the archive opened again: `read` gives the errors of its own
 * decoding to `failed`. An abort of `signal` ends only the wait of this call.
 */
export async function withArchive<T>(url: string, from: ArchiveRequests, signal: AbortSignal, read: (a: Shared, failed: (e: unknown) => unknown) => Promise<T>): Promise<T> {
    from.since ??= opened;
    for (let turn = 0; ; turn++) {
        if (signal.aborted) throw signal.reason;
        const a = archives.get(from.key) ?? new Shared(url, from.key, from, turn > 0);
        archives.delete(a.key); archives.set(a.key, a);
        a.users++;
        if (from.kept !== a) {
            a.keepers++;
            from.release?.();
            from.kept = a;
            from.release = () => { a.keepers--; from.kept = from.release = undefined; trim(); };
        }
        let stop!: () => void;
        const old = !turn && a.number <= from.since;
        try {
            return await Promise.race([read(a, e => old ? a.changed : e), new Promise<never>((_, fail) => signal.addEventListener('abort', stop = () => fail(signal.reason)))]);
        } catch (e) {
            if (e !== a.changed && !(old && (broken.has(e as object) || (e as {status?: number}).status === 416))) throw e;
            if (turn) a.lenient = true; else drop(a);
        } finally {
            signal.removeEventListener('abort', stop);
            a.leave();
            trim();
        }
    }
}
