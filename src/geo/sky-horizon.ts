import type {EngineTransform} from './engine-transform.ts';

/**
 * Where the sky of a view in Mercator starts, in pixels above the map center: the horizon, or a pixel under the line where
 * the ground meets the far plane when that is higher, as `getMercatorSkyHorizon` of MapLibre GL JS has it (#5211). The
 * map (sky.ts) and the server image (svg.ts) use it.
 */
export function skyHorizon(tr: EngineTransform): number {
    const p = tr.pitch * Math.PI / 180, d = tr.cameraDistance, h = tr.horizon();
    const up = d * Math.cos(p) + (tr.elevation - Math.min(0, tr.elevation, tr.lowUnder ?? 0)) * tr.pixelsPerMetre;
    return Math.sin(p) > 1e-6 && up > 0 ? Math.max(h, d * (Math.cos(p) - up / tr.farZ()) / Math.sin(p) - 1) : h;
}
