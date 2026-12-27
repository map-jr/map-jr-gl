import type {SourceInfo} from './resolve.ts';

// Contour sources that were warned about for a missing `thresholds`, one time for each source object (#1229).
const noThresholds = new WeakSet<object>();

/** Puts the contour sources of a style into `sources`, which has the elevation source of each. The page loads this file only for a style with a contour source. */
export function contourSources(style: any, sources: Record<string, SourceInfo>, bad: (error: unknown) => unknown) {
    for (const [sourceId, raw] of Object.entries<any>(style.sources ?? {})) {
        if (raw.type !== 'contour') continue;
        const dem = sources[raw.source];
        if (!dem || dem.type !== 'raster-dem') { bad(new Error(`Contour source "${sourceId}" needs "source" to name a raster-dem source`)); continue; }
        const zooms = Object.keys(raw.thresholds ?? {}).map(Number);
        // (A style can come from the compat entry or a URL, so this is not a check of `src/page/mistakes.ts`.)
        if (!zooms.length && !noThresholds.has(raw)) { noThresholds.add(raw); console.warn(`[map-jr-gl] E1612 The contour source "${sourceId}" has no "thresholds", so it draws no lines. Give it intervals for each zoom level, for example "thresholds": {"11": [200, 1000], "14": [50, 200]}.`); }
        sources[sourceId] = {
            type: 'contour', tiles: [`contour://${sourceId}/{z}/{x}/{y}`], minzoom: Math.max(0, Math.min(...zooms, 24)), maxzoom: raw.maxzoom ?? 15, tileSize: 512, attribution: dem.attribution,
            contour: {
                tiles: dem.tiles, tms: dem.tms, encoding: dem.encoding ?? 'mapbox', demMaxzoom: dem.maxzoom, demMinzoom: dem.minzoom, thresholds: raw.thresholds ?? {}, multiplier: raw.multiplier ?? 1,
                overzoom: raw.overzoom ?? 1, contourLayer: raw.contourLayer ?? 'contours', elevationKey: raw.elevationKey ?? 'ele', levelKey: raw.levelKey ?? 'level',
            },
        };
    }
}
