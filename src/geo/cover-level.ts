import {clamp, TILE_SIZE, MIN_TILE_SIZE, lodZoom, type Transform} from './geo.ts';

/**
 * The level of the tile of `tileCover(0, 22, tileSize)` that holds the mercator point (mx, my) in view, without the work
 * of the whole cover. With a steep tilt that level can be below the zoom of the map at the center too, as in MapLibre GL JS.
 */
export function coverLevel(tr: Transform, mx: number, my: number, tileSize = TILE_SIZE): number {
    const zoom = tr.zoom + Math.log2(TILE_SIZE / (Math.max(MIN_TILE_SIZE, tileSize) || TILE_SIZE)), z = Math.max(0, Math.floor(zoom));
    if (tr.globeness || tr.pitch <= 0.5) return Math.min(z, 22);
    const ml = tr.mlRule(), maxZ = ml ? 22 : Math.min(z, 22), d = tr.cameraDistance, ws = tr.worldSize, cam = tr.cameraPosition();
    const zoomAt = ml ? lodZoom([9.314, 3], zoom, Math.abs(Math.cos(tr.pitch * Math.PI / 180) * d) / ws, d / ws, tr.fov) : null;
    // (The same descent as `visit` of coveringPitched, along the tiles that hold the point.)
    for (let level = 0; ; level++) {
        const n = 2 ** level, x0 = Math.floor(mx * n) / n, y0 = clamp(Math.floor(my * n), 0, n - 1) / n;
        const wanted = !zoomAt ? maxZ : Math.min(maxZ, Math.floor(zoomAt(Math.hypot(clamp(cam[0], x0, x0 + 1 / n) - cam[0], clamp(cam[1], y0, y0 + 1 / n) - cam[1]))));
        if (level >= maxZ || level >= wanted) return level;
    }
}
