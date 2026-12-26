/**
 * MapLibre Tiles (MLT), for a vector source with `encoding: 'mlt'` (#1436): a part of the worker that loads on demand
 * (parts.ts). The decoder is `decodeTile` of `@maplibre/mlt`, the decoder that MapLibre GL JS uses (see
 * ACKNOWLEDGEMENTS.md). This file gives its features the interface of the features of a Mapbox Vector Tile
 * (`TileFeature`, see mvt.ts), so that the tile builder and the queries read both in the same way.
 */
import decodeTile from '@maplibre/mlt/dist/mltDecoder.js';
import type {Feature} from '@maplibre/mlt';
import type {TileFeature, TileLayers} from './tile.ts';

/** A number for an integer of 64 bits, as MapLibre GL JS gives it (`Number`): a value of an expression is never a bigint. */
const num = (v: unknown) => typeof v === 'bigint' ? Number(v) : v;
const clampI16 = (v: number) => v < -32768 ? -32768 : v > 32767 ? 32767 : v;

class MLTFeature implements TileFeature {
    id: number | string | undefined;
    /** 1 point, 2 line, 3 polygon, as in a Mapbox Vector Tile. (The types of MLT are 0 to 5: point, line, polygon, then each as a multi-type.) */
    type: number;
    properties: Record<string, any>;
    constructor(private f: Feature, private extent: number) {
        this.id = num(f.id) as number | undefined;
        this.type = f.geometry.type % 3 + 1;
        const p = f.properties;
        for (const k in p) if (typeof p[k] === 'bigint') p[k] = Number(p[k]);
        this.properties = p;
    }
    /** As `VTFeature.geometry` of mvt.ts. (A ring of a polygon of MLT repeats its first point at its end, and a ring of a Mapbox Vector Tile does not.) */
    geometry(extent: number, coords: number[], ringEnds: number[]): number {
        const scale = extent / this.extent;
        let rings = 0;
        for (const ring of this.f.geometry.coordinates) {
            let n = ring.length;
            if (this.type === 3 && n > 1 && ring[0].x === ring[n - 1].x && ring[0].y === ring[n - 1].y) n--;
            if (!n) continue;
            for (let i = 0; i < n; i++) coords.push(clampI16(Math.round(ring[i].x * scale)), clampI16(Math.round(ring[i].y * scale)));
            ringEnds.push(coords.length / 2);
            rings++;
        }
        return rings;
    }
}

/**
 * Decodes an MLT tile into the layers of a vector tile (see `decodeVectorTile` in mvt.ts, which reads `promoteId` in
 * the same way). A layer with no features is left out.
 */
export function decodeMLT(bytes: Uint8Array, promoteId?: string | Record<string, string>): TileLayers {
    const layers: TileLayers = Object.create(null);
    for (const table of decodeTile(bytes)) {
        const features = table.getFeatures().map(f => new MLTFeature(f, table.extent));
        if (promoteId != null) {
            const key = typeof promoteId === 'string' ? promoteId : promoteId[table.name];
            for (const f of features) {
                const v = key === undefined ? undefined : f.properties[key];
                f.id = typeof v === 'boolean' ? +v : typeof v === 'number' || typeof v === 'string' ? v : undefined;
            }
        }
        if (features.length) layers[table.name] = {features};
    }
    return layers;
}

/** The decoder of the source `source`, whose errors name it. */
export function decoderOf(source: string) {
    return (bytes: Uint8Array, promoteId?: string | Record<string, string>) => {
        try { return decodeMLT(bytes, promoteId); } catch (err) {
            // E1436: The decoder of MapLibre Tiles rejected the bytes of a tile, which are cut off or not in the encoding "mlt".
            // The tile is not drawn, and the other tiles of the source are not affected.
            const reason = String((err as Error)?.message ?? err);
            throw new Error(`[map-jr-gl] E1436 The source "${source}" has a tile that is not valid MapLibre Tiles (${reason}). The map skips this tile. Check that the tiles of the source are in the encoding "mlt".`);
        }
    };
}
