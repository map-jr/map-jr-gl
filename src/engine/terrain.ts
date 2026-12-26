// 3D terrain (#1849): the code that only a map with `terrain` in its style needs. It is in the part of the library that
// loads on demand for elevation data, with the contour lines (see dem.ts and parts.ts). The functions run as methods:
// `terrainTiles` and the functions it calls of the engine, which choose the ground tiles and their heights, and the
// others of the renderer, which make the pictures of the ground tiles and draw the mesh. Each is called with
// `fn.call(this, ...)` and reads the members of its class: the build gives each `this.name` the same short name in
// every file (scripts/private-names.mjs).
import {EXTENT, TILE_SIZE, aboveSeaLevel, clamp, demLevel, latFromMerc, lngFromMerc, touches, type HeightGrid, type TileID} from '../geo/geo.ts';
import {EngineTransform as Transform} from '../geo/engine-transform.ts';
import {SHADERS, VS_COMMON, type DemRef, type GLTile, type Scene, type TerrainTile} from './gl.ts';
import {renderItems, type RenderItem} from '../labels/placement.ts';
import type {CompiledLayer} from '../style/style.ts';

/** The shaders of the mesh of 3D terrain (the program `terrain`). */
// 3D terrain: a grid over the tile, raised to the ground height and textured with the tile's flat layers.
// `u_part` picks the part of the picture to show: all of it, or the tile's share of an ancestor's while its own is drawn.
// On the globe the mesh is put on the sphere as buildings are (toClip3D), and the far side is hidden by horizonSide.
export const TERRAIN_SHADERS: [string, string] = [`${VS_COMMON} uniform float u_skirt; uniform float u_exag;
layout(location=0) in vec3 a_pos; layout(location=1) in float a_height; uniform vec3 u_part; out vec2 v_uv; out float v_side;
#ifdef GLOBE
uniform vec4 u_lens; out vec2 v_at;
#endif
void main() { vec2 p = u_part.xy + clamp(a_pos.xy, 0.0, 1.0) * u_part.z, t = a_pos.xy * ${EXTENT}.0; v_uv = vec2(p.x, 1.0 - p.y); gl_Position = toClip3D(t, a_height * u_exag - a_pos.z * u_skirt); v_side = horizonSideLast(t);
  // (The distances for the fog: along the view in Mercator, and on the globe from the camera, in the units of w. The place on the globe comes from
  // gl_Position, which has the mix of both: a second toSphere made the mesh a third slower in software WebGL. u_lens takes x, y and w to the space
  // of the camera. A flat projection has no fog.)
#ifdef SPHERE
  vec3 m = (u_matrix * vec4(unpole(t), a_height * u_exag - a_pos.z * u_skirt, 1.0)).xyw, g = (gl_Position.xyw - (1.0 - u_globeness) * m) / u_globeness;
  v_at = vec2(m.z, length(vec3(g.xy * u_lens.xy + g.z * u_lens.zw, g.z)));
#elif defined(GLOBE)
  v_at = vec2(1.0);
#endif
}`, `
uniform sampler2D u_drape; in vec2 v_uv; in float v_side; out vec4 o;
// The fog of the sky of the style, with the uniforms and the formula of FOG in sky.ts. The mesh draws it with the ground, in one pass.
uniform vec3 u_fog; uniform vec4 u_fogRange; uniform vec4 u_fogColor; uniform vec4 u_horizonColor;
#ifdef GLOBE
uniform float u_globeness; in vec2 v_at;
#endif
float at(vec2 r, float i) { return r.y / (r.y - r.x) * (1.0 - r.x * i); }
void main() {
#ifdef GLOBE
  if (v_side < 0.0) discard;
#endif
  o = texture(u_drape, v_uv);
  if (u_fog.z <= 0.0) return;
#ifdef GLOBE
  float f = mix(at(u_fogRange.xy, 1.0 / v_at.x), at(u_fogRange.zw, 1.0 / v_at.y), u_globeness);
#else
  float f = at(u_fogRange.xy, gl_FragCoord.w);
#endif
  float k = clamp((f - u_fog.x) / (1.0 - u_fog.x), 0.0, 1.0);
  if (k <= 0.0) return;
  // (Only the two colors of the fog mix in linear space: the uniforms have them so. The fog covers the ground as a layer does, also ground whose picture is transparent.)
  vec4 c = pow(mix(u_fogColor, u_horizonColor, smoothstep(u_fog.y, 1.0, f)), vec4(1.0 / 2.2)) * k * k * u_fog.z;
  o = c + o * (1.0 - c.a);
}`];

/** Adds the program `terrain` to `SHADERS` (see `part()`; #3284). */
export const registerShaders = () => { SHADERS.terrain = TERRAIN_SHADERS; };

/** Meters by which the ground reaches above the camera or above 9 points of the near clipping plane (MapLibre's 1/50 of the height); 0 or less while clear. */
function terrainAboveCamera(this: any, tr: Transform): number {
    const [cx, cy, ch] = tr.cameraPosition(), ws = tr.worldSize, ppm = tr.pixelsPerMetre, d = tr.cameraDistance, n = tr.height / 50;
    const p = tr.pitch * Math.PI / 180, a = -tr.bearing * Math.PI / 180, sa = Math.sin(a), ca = Math.cos(a), sp = Math.sin(p), cp = Math.cos(p);
    let lift = this.heightAt(cx, cy) - ch;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        // A point of the near plane: forward n pixels, then sideways and up by the half sizes of the plane. The roll
        // turns the plane about the line of sight, as the frustum of MapLibre GL JS has it (#3549).
        let x = i * n * tr.width / 2 / d, y = j * n * tr.height / 2 / d;
        if (tr.roll) { const [u, v] = tr.rolled(x, -y, true); x = u; y = -v; }
        const px = -sa * sp * n + ca * x - sa * cp * y, py = -ca * sp * n - sa * x - ca * cp * y, pz = -cp * n + sp * y;
        lift = Math.max(lift, this.heightAt(cx + px / ws, cy + py / ws) - (ch + pz / ppm));
    }
    return lift;
}

/** Raises a camera that is inside a mountain: the height of its center while it `moves`, and else its pitch and zoom over the same center. */
export function raiseCamera(this: any, tr: Transform, moves: unknown) {
    for (let pass = 0; pass < 3; pass++) {
        const lift = terrainAboveCamera.call(this, tr);
        if (lift <= 0) break;
        if (moves) { tr.elevation += lift; break; }
        const ppm = tr.pixelsPerMetre, d = tr.cameraDistance, p = tr.pitch * Math.PI / 180, across = d * Math.sin(p) / ppm, up = d * Math.cos(p) / ppm + lift;
        tr.pitch = Math.atan2(across, up) * 180 / Math.PI;
        tr.zoom = Math.max(tr.minZoom, tr.zoom + Math.log2(d / ppm / Math.hypot(across, up)));
        this.lastPose = `${tr.lng},${tr.lat},${tr.zoom}`; this.lastTilt = `${tr.bearing},${tr.pitch}`;
    }
}

/**
 * Gives the center of the map in Mercator its height on the ground, when it has none of its own (in each frame, at the
 * time `now`; `cameraAnimating`: an animation moves the camera). Returns whether the center waits for elevation data that loads.
 */
export function placeCenter(this: any, tr: Transform, now: number, cameraAnimating: boolean, easing: (t: number) => number): boolean {
    // While the map is being moved the center keeps its height: the camera goes where it is sent rather than
    // bobbing over every ridge. At rest the center is put back on the ground the camera is looking at, with
    // the camera left exactly where it is, so nothing on screen moves when a gesture ends or heights arrive.
    const pose = `${tr.lng},${tr.lat},${tr.zoom}`;
    // (The first pose is not a movement: a map that starts is at rest, so the center takes the height of the
    // ground as soon as it is known, and `idle` does not come with the center still at sea level, #793.)
    if (pose !== this.lastPose) { if (this.lastPose) this.movedAt = now; this.lastPose = pose; }
    const moving = cameraAnimating || now - this.movedAt < 150;
    // (A turn or a tilt is a movement too while the camera is kept clear of the ground.)
    const tilt = `${tr.bearing},${tr.pitch}`;
    if (tilt !== this.lastTilt) { if (this.lastTilt) this.tiltedAt = now; this.lastTilt = tilt; }
    const turning = moving || now - this.tiltedAt < 150;
    const known = (mx: number, my: number) => !!this.demTile(mx - Math.floor(mx), my, 30);
    const e = this.ease;
    // Whether the center has the height of the ground in this frame of a movement that sets it (#5415).
    let onGround = false, centreWaits = false;
    // The center of a follow is the live point, on the ground there: it is not moved to the ground that the camera
    // looks at, which changes the zoom (#5416).
    const following = this.following;
    if (following) this.placedAt = now;
    if (e && !e.around && !following) {
        // An animation to a stated place: the center's height eases to the ground there along with everything else.
        if (this.easeHeights?.ease !== e) this.easeHeights = {ease: e, from: this.rawElevation};
        if (known(e.to[0], e.to[1])) {
            const k = easing(clamp((now - e.start) / e.duration, 0, 1));
            tr.elevation = (this.easeHeights.from + (this.rawHeightAt(e.to[0], e.to[1]) - this.easeHeights.from) * k) * this.exaggeration;
        }
    } else if (moving) {
        // Jumps in each frame, as in MapLibre GL JS: the center takes the height of the ground at once, from the best
        // tile that is there, and is placed for good at rest. (A drag keeps the height that it began with.)
        if ((following || this.centreGiven && !cameraAnimating && !(this.grab && now - this.grab.at < 300)) && known(tr.mx, tr.my)) { tr.elevation = this.heightAt(tr.mx - Math.floor(tr.mx), tr.my); onGround = true; }
    } else {
        if (this.centreGiven || following) {
            // The center was set outright (jumpTo, the end of an animation, terrain switched on): it stays where
            // it was put and takes the height of the ground there, as soon as that is known.
            // It waits for the elevation tile that the mesh reads (`demZoom`)
            // while that is loading: a height from the coarse tile of the surroundings would fix the camera at
            // another height for good, and the picture would depend on which tile arrived first, #820.
            const src = this.style.sources[this.style.terrain.source], dz = this.demZoom(src), d = this.demTile(tr.mx - Math.floor(tr.mx), tr.my, dz);
            // (`demLoading` is that of the frame before: the frame in which the last elevation tile of the view has
            // arrived is not idle, and the next frame places the center. Otherwise `idle` came with the center at
            // sea level, and the far ground and its tiles came after it, #3056.)
            // Below the `minzoom` of the source the mesh reads no elevation tile and none is requested: the ground
            // is flat at sea level, as in MapLibre GL JS, and the center is placed there at once (#2954).
            if (dz < src.minzoom) { tr.elevation = 0; this.centreGiven = false; this.placedAt = now; }
            else if (d && (d.z >= dz || !this.demLoading)) { tr.elevation = this.heightAt(tr.mx, tr.my); this.centreGiven = false; this.placedAt = now; }
            else centreWaits = !!d;
        } else if (this.movedAt > this.placedAt && tr.recenterOnGround()) this.lastPose = `${tr.lng},${tr.lat},${tr.zoom}`;
    }
    // Never inside the mountain (as MapLibre GL JS's _terrainHeightAboveCamera and _raiseCameraByPitchAndZoom,
    // #1480, #1486): the ground under the camera and under 9 points of the near clipping plane stays below them.
    // During a gesture or an animation the center's height rises instead, so that the pitch and the zoom that the
    // movement edits are kept. At rest the camera rises over the same point of the ground and keeps the same
    // center: the pitch and the zoom are solved again. Not while the center waits for its own height.
    // While the center waits for its height the ground is not known yet, and the camera stays above sea level,
    // as MapLibre GL JS keeps it above the terrain of height 0 where it has no elevation data.
    const waits = this.centreGiven && !onGround;
    if (waits) aboveSeaLevel(tr);
    else raiseCamera.call(this, tr, turning || following);
    return centreWaits;
}

/** The heights under a tile, for the GPU. (From the level that the mesh of the ground reads, see `demLevel`, so that circles, symbols and extrusions stand on the drawn surface.) */
export function demUnder(this: any, id: TileID): DemRef | null {
    const source = this.style.terrain?.source, src = source && this.style.sources[source];
    const z = src ? demLevel(id, src) : id.z;
    const n = 2 ** id.z, found = this.demTile((id.x + 0.5) / n, (id.y + 0.5) / n, z);
    if (!found) return null;
    const k = 2 ** (id.z - found.z), gl = found.t.gl!;
    return {tex: gl.raw!, rect: [(id.x % k) / k, (id.y % k) / k, 1 / k, gl.rawSize!], unpack: gl.unpack!};
}

/** True if elevation data that touches a ground tile arrived after `version`. */
export function groundChanged(this: any, id: TileID, version: number) {
    if (version === this.demVersion) return false;
    const a = this.demArrivals, n = 2 ** id.z, x0 = id.x / n, y0 = id.y / n, x1 = (id.x + 1) / n, y1 = (id.y + 1) / n;
    if (!a.length || a[0].version > version + 1) return true; // older than what is remembered
    // (Tiles that only touch count: the heights on an edge of a tile come from its neighbor.)
    for (const d of a) if (d.version > version && d.x0 <= x1 && d.x1 >= x0 && d.y0 <= y1 && d.y1 >= y0) return true;
    return false;
}

/** The cells of the terrain mesh across a tile: 128, as in MapLibre GL JS, so that draped lines sit where they do there (#2723). */
const M = 128;

/**
 * Heights at the 129 x 129 corners of a ground tile's mesh. Nearly all of them lie inside one elevation tile's grid
 * and are read straight from it; only points on the far edges (which belong to the neighboring tiles) and tiles
 * with no single grid under them go through the general lookup, which reads no level deeper than `demLevel`.
 */
export function fillMesh(this: any, data: Float32Array, id: TileID, tz = id.z) {
    const n = 2 ** id.z, source = this.style.terrain!.source, src = this.style.sources[source], top = demLevel({z: tz}, src);
    // A ground tile whose terrain tile (`tz`, see `terrainLevel`) is of a level below the source's minzoom has no elevation
    // tile: it lies flat at 0 m, as in MapLibre GL JS (`_getSourceZoom`), and not at the height of the center (#3893).
    if (tz < src.minzoom) { data.fill(0); return; }
    let grid: HeightGrid | undefined, gz = Math.min(top, id.z);
    for (; gz >= src.minzoom && !grid; gz--) grid = this.heights.get(`${gz}/${id.x >> (id.z - gz)}/${id.y >> (id.z - gz)}`);
    gz++;
    // The grid found is the deepest that is loaded at or above `demLevel`, which is also what the general
    // lookup finds for the points inside the tile. So the points inside are read straight from it.
    const direct = !!grid, {h: g, lo, step} = grid ?? {h: [], lo: 0, step: 1}, G = Math.sqrt(g.length), k = 2 ** (id.z - gz), ox = (id.x % k) / k, oy = (id.y % k) / k;
    for (let j = 0; j <= M; j++) {
        for (let i = 0; i <= M; i++) {
            // (A point on a far edge whose neighbor has no heights takes the edge of this tile's grid, as MapLibre GL JS
            // reads the edge of its elevation tile there, rather than the height of the center: #2725.)
            const h = direct && i < M && j < M ? NaN : this.rawHeightAt((id.x + i / M) / n, Math.min((id.y + j / M) / n, 1 - 1e-12), top, NaN);
            if (h === h || !direct) { data[j * (M + 1) + i] = h === h ? h : this.rawElevation; continue; }
            const fx = clamp((ox + i / M / k) * G - 0.5, 0, G - 1), fy = clamp((oy + j / M / k) * G - 0.5, 0, G - 1);
            const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(G - 1, x0 + 1), y1 = Math.min(G - 1, y0 + 1), tx = fx - x0, ty = fy - y0;
            data[j * (M + 1) + i] = lo + step * ((g[y0 * G + x0] * (1 - tx) + g[y0 * G + x1] * tx) * (1 - ty) + (g[y1 * G + x0] * (1 - tx) + g[y1 * G + x1] * tx) * ty);
        }
    }
}


/** 3D terrain: the straight-down view of one ground tile, and the source tiles that are drawn into its picture. */
export function groundSources(this: any, id: TileID, zt: number, stamp: string) {
    const n = 2 ** id.z, view = new Transform(), keys: string[] = [];
    // The view has the zoom of the pictures (see terrainTiles), so that a width in pixels is one of the map.
    view.width = view.height = TILE_SIZE * 2 ** (zt - id.z);
    view.lng = lngFromMerc((id.x + 0.5) / n); view.lat = latFromMerc((id.y + 0.5) / n); view.zoom = zt;
    const cover = new Transform();
    Object.assign(cover, {lng: view.lng, lat: view.lat});
    const items = new Map<string, RenderItem<GLTile>[]>(), around = new Map<string, RenderItem<GLTile>[]>();
    let complete = true, labels = '';
    let signature = `${zt}|${this.styleVersion}`;
    for (const source in this.style.sources) {
        const src = this.style.sources[source];
        if (!this.layers.some((l: CompiledLayer) => l.source === source && l.type !== 'symbol' && l.type !== 'fill-extrusion' && l.type !== 'circle' && l.type !== 'heatmap' && !l.raised && l.visible && zt >= l.minzoom && zt < l.maxzoom)) continue;
        if (src.coordinates) { const list = this.layerCode?.pictureItems.call(this, source, view) ?? []; items.set(source, list); signature += `,${source}:${list[0]?.tile.uid ?? ''}`; continue; }
        // Vector tiles are of the level of the ground tile. Image tiles (raster, elevation) are those that the view
        // itself selects, by the rule of MapLibre for each image tile: the ones that touch this ground tile are drawn
        // into it. (Near the camera they are finer than the ground tile, far away they can be coarser.)
        const image = src.type === 'raster' || src.type === 'raster-dem';
        cover.zoom = id.z;
        // (A little less than the tile: a view that ends exactly on the tile's edge would take the tiles beyond it too.)
        cover.width = cover.height = TILE_SIZE - 2;
        // (The view of the picture is in the world of wrap 0, so an image tile of another world copy is drawn into it as
        // a tile of wrap 0; with its own wrap it falls a world beside the picture, which then stays empty.)
        const ideal = image ? this.viewCover(source).filter((t: TileID) => touches(t, id)).map((t: TileID) => ({...t, w: 0})) : cover.tileCover(src.minzoom, src.maxzoom, src.tileSize);
        // A layer with fill-translate or line-translate also moves the parts of the neighbor tiles into this picture, so
        // those tiles are drawn into it too (see `translated` in drawLayers). Otherwise a moved shape ends at the edge of
        // the ground tile, and on the globe, whose tiles keep nothing past their edges, it has gaps (#2013).
        cover.width = cover.height = 3 * TILE_SIZE - 2;
        const wide = !image && this.layers.some((l: CompiledLayer) => l.source === source && moves(l, zt)) ? cover.tileCover(src.minzoom, src.maxzoom, src.tileSize) : [];
        for (const t of wide.length ? wide : ideal) {
            const key = source + '|' + t.key, have = this.tiles.get(key);
            keys.push(key);
            if (!have) this.request(source, t, key);
            else this.refresh(source, t, key, have);
            if (this.tiles.get(key)?.state === 'loading') complete = false;
            // An image tile that the server does not have: the nearest tile above it that the server has is drawn in its
            // place, as the frame without terrain does (see `frame` in engine.ts) and as MapLibre GL JS does (#3555).
            let m = this.tiles.get(key), z = t.z, x = t.x, y = t.y;
            for (; image && m?.missing && z > src.minzoom && z > t.z - 10;) {
                const k = `${--z}/${x >>= 1}/${y >>= 1}`, pk = source + '|' + k;
                keys.push(pk);
                m = this.tiles.get(pk);
                if (!m) this.request(source, {z, x, y, w: 0, key: k}, pk);
                m = this.tiles.get(pk);
                if (m?.state === 'loading') complete = false;
            }
        }
        const get = (k: string) => {
            const key = source + '|' + k, t = this.tiles.get(key);
            if (t?.state !== 'ok' || t.missing) return undefined;
            keys.push(key); // a stand-in tile of another level: it is in use too
            return t.gl;
        };
        const list = renderItems(view, ideal, get);
        items.set(source, list);
        // The picture depends on exactly these tiles (and which build of each), so that is what identifies it.
        for (const it of list) signature += `,${it.id.key}:${it.tile.uid}`;
        // (The tiles of this level of a source that also has labels: the labels are drawn on the screen as soon as such a tile
        // arrives, so its picture is made at once and not after the wait for more data in updateDrapes, #4300. A stand-in of
        // another level does not count: a picture made from it is made again when the tile itself arrives.)
        if (this.layers.some((l: CompiledLayer) => l.source === source && l.type === 'symbol' && l.visible && zt >= l.minzoom && zt < l.maxzoom)) {
            const own = new Set(ideal.map((t: TileID) => t.key));
            for (const it of list) if (own.has(it.id.key)) labels += `,${it.id.key}:${it.tile.uid}`;
        }
        if (!wide.length) continue;
        const all = renderItems(view, wide, get);
        around.set(source, all);
        signature += '|';
        for (const it of all) signature += `,${it.id.key}:${it.tile.uid}`;
    }
    // (A tile that waits to be requested, as contour tiles do while the zoom changes, is not there yet: the picture is not complete.)
    let revs = 0;
    for (const k of keys) { const t = this.tiles.get(k); if (t) { t.used = this.frameNo; revs += t.rev!; } else { revs = NaN; complete = false; } }
    return {stamp, view, items, around, signature, labels, complete, keys, revs, version: this.tilesVersion};
}

/** Whether a layer of the ground is moved by fill-translate or line-translate at the zoom of the pictures. */
function moves(l: CompiledLayer, zt: number) {
    if ((l.type !== 'fill' && l.type !== 'line') || !l.visible || zt < l.minzoom || zt >= l.maxzoom) return false;
    const t = l.p.translate.eval(zt);
    return Array.isArray(t) && (!!t[0] || !!t[1]);
}

/**
 * The size of the picture of a ground tile, in pixels a side. `base` (1024, or 2048 for a tile that follows a finer
 * elevation tile, see terrainTiles) gives 2 pixels of the picture for each CSS pixel of the map at a whole zoom. Between
 * whole zooms, a ground tile of the level below covers 2^f times as much of the screen (f: the fraction of the zoom), so
 * that at x.9 it had 1.07 pixels for each CSS pixel, and the edges of fills and lines showed as steps on a screen of
 * pixel ratio 3 (#4892). The picture grows with 2^f until it has min(2, pixel ratio) pixels for each CSS pixel, in steps
 * of a quarter of a level, rounded down, so that the textures of the pool are taken again; at most 2048 pixels. A view at
 * x.9 has fewer ground tiles than one at x.0, so it does not use much more memory than a view at a whole zoom.
 */
export function pictureSize(base: number, zoom: number, dpr: number) {
    const grow = Math.log2(Math.min(2, Math.max(1, dpr)) / 2) + zoom - Math.floor(zoom);
    return Math.min(2048, Math.round(base * 2 ** (Math.max(0, Math.floor(grow * 4)) / 4)));
}

/** 3D terrain: the ground tiles in view, each with a straight-down view of itself for drawing its picture. */
export function terrainTiles(this: any, wanted: Set<string>): TerrainTile[] {
    const tr = this.tr, terrain = this.style.terrain!, demSrc = this.style.sources[terrain.source], out: TerrainTile[] = [];
    let meshBudget = 4;
    this.meshBehind = false;
    this.groundWaits = false;
    this.demLoading = false;
    for (const [k, m] of this.meshHeights) if (this.frameNo - m.used > 120) this.meshHeights.delete(k);
    for (const [k, m] of this.groundCache) if (this.frameNo - (m.used ?? 0) > 120) this.groundCache.delete(k);
    const viewLit = this.layers.some((l: CompiledLayer) => l.type === 'hillshade' && l.visible && l.p.anchor.eval(tr.zoom) === 'viewport');
    // A picture with fill-translate or line-translate is moved by pixels of the map at its zoom, and with the anchor
    // viewport also turned by its bearing: it is drawn again for a new zoom or bearing when the map is still (as the
    // lit relief is, see updateDrapes), as MapLibre GL JS draws its pictures again for a new zoom.
    // The pictures use the style at the zoom of the map, as in MapLibre GL JS: the same layers show, and a line has its
    // width in pixels of the map (#2747). While the map zooms inside one level of tiles, the pictures keep the zoom that
    // they were drawn at and are stretched. They are drawn again at the new zoom when the zoom has stopped for 200 ms
    // (MapLibre GL JS also keeps them while the map moves), or at once when the zoom reaches another level.
    if (this.frameTime - this.zoomMovedAt >= 200 || Math.floor(this.pictureZoom) !== Math.floor(tr.zoom)) this.pictureZoom = tr.zoom;
    const zt = this.pictureZoom, moved = this.layers.filter((l: CompiledLayer) => moves(l, zt));
    const shift = moved.length ? `${tr.zoom}|${moved.some((l: CompiledLayer) => l.p.translateAnchor.eval(zt) === 'viewport') ? tr.bearing : ''}` : '';
    // The size of each picture follows the detail of MapLibre GL JS (#4564). It covers the ground with tiles of twice the
    // size of the elevation tiles and draws each into a picture of twice that size (`rttSize`). With elevation tiles of
    // 256 pixels, that is one picture of 1024 pixels for each tile here. With elevation tiles of 512 pixels, its tiles are
    // mostly one level coarser than those here and have 2048 pixels for four of them, which is the same detail. Where
    // its tile is of the same level as one here (a fifth to a half of the tiles of a tilted view, away from the center),
    // that tile gets a picture of 2048 pixels here too. (`fine`: those tiles and their ancestors. At most 16 tiles get
    // 2048 pixels, about 360 MB of the GPU with the mipmaps.)
    const fine = new Set<string>();
    let big = 16;
    if (demSrc.tileSize >= TILE_SIZE) for (const t of tr.tileCover(0, 22, demSrc.tileSize * 2).slice(0, 96)) for (let k = 0; k <= t.z; k++) fine.add(`${t.z - k}/${t.x >> k}/${t.y >> k}|${t.w}`);
    for (const id of tr.tileCover(0, 22, TILE_SIZE).slice(0, 96)) { // nearest first; a cap keeps odd views affordable
        // A ground tile can be of a coarser level than the map (far ground, and with a steep tilt also the ground at the
        // center) or of a finer one (ground near the camera). Its picture still uses the style at the zoom of the map.
        const tkey = `${id.key}|${id.w}`;
        // Which source tiles make the picture of this ground tile is much work for each of up to 96 tiles. The answer
        // changes only when a tile arrives or goes, the style changes, the zoom of the pictures changes, or (for
        // relief that is lit from the viewer's side) the map turns. Until then the last answer is used.
        let stamp = `${this.styleVersion}|${zt}`;
        for (const source of this.imageSources) for (const t of this.viewCover(source)) if (touches(t, id)) stamp += '|' + t.key;
        let made = this.groundCache.get(tkey), revs = 0;
        if (made) for (const k of made.keys) { const t = this.tiles.get(k); if (t) { t.used = this.frameNo; revs += t.rev!; } else revs = NaN; }
        // A picture that has all its tiles depends on those tiles only. One that still waits for tiles can also get a
        // stand-in from any other tile, so it is worked out again when any tile changes.
        if (!made || made.stamp !== stamp || (made.complete ? revs !== made.revs : this.tilesVersion !== made.version)) {
            made = groundSources.call(this, id, zt, stamp);
            this.groundCache.set(tkey, made);
        }
        made.used = this.frameNo;
        if (!made.complete) this.groundWaits = true;
        for (const k of made.keys) {
            wanted.add(k);
            // A tile that is drawn from old data or is being built again: `idle` waits for it, as without terrain (#5424). (It is
            // not part of `complete`, which also holds the picture back, and which is kept until a tile changes.)
            const t = this.tiles.get(k);
            if (t?.rebuilding || (t?.stale || t?.stateStale) && t.state === 'ok' && t.band !== undefined) { this.groundWaits = true; const cut = k.lastIndexOf('|'); this.renew(k.slice(0, cut), k.slice(cut + 1), t); }
        }
        const {view, items, around, signature, labels, complete} = made;
        // The heights themselves: make sure the elevation tiles for this ground tile are on their way. They are those of
        // `demLevel` that cover the tiles that the view selects for the source (which relief shading of the same source draws),
        // or those tiles themselves where they are coarser. Where the source has no tile at a level (the request failed),
        // the nearest level above that does have one is used.
        const tz = tr.terrainLevel(id, demSrc.tileSize), top = demLevel({z: tz}, demSrc);
        for (const t of this.viewCover(terrain.source)) if (touches(t, id)) for (let dz = Math.min(t.z, top); dz >= demSrc.minzoom; dz--) {
            const x = t.x >> t.z - dz, y = t.y >> t.z - dz, dk = `${dz}/${x}/${y}`, demKey = terrain.source + '|' + dk;
            wanted.add(demKey);
            // (A failed elevation tile is requested again when its time to try again has come, as other tiles are; #2589.)
            const dem = this.retried(terrain.source, {z: dz, x, y, w: 0, key: dk}, demKey);
            if (!dem) { this.request(terrain.source, {z: dz, x, y, w: 0, key: dk}, demKey); this.demLoading = true; break; }
            dem.used = this.frameNo;
            // (An elevation tile whose response has expired is requested again, and keeps its heights until then; #1988.)
            if (dem.state === 'ok') this.refresh(terrain.source, {z: dz, x, y, w: 0, key: dk}, demKey, dem);
            // (A loading elevation tile holds `idle` back: no layer may draw the source, and then nothing else waits for it, #820.)
            // (A tile that is requested again after a failure holds back neither `idle` nor the level above, which stands in.)
            if (dem.state === 'loading' && !dem.tries) { this.demLoading = true; break; }
            if (dem.range) break; // otherwise it failed or came back empty, or is tried again: use the level above
        }
        // A coarse elevation tile of the surroundings stays loaded as well (one tile covers many ground tiles). Ground
        // that comes into view next to the camera then has its shape and a soft relief at once, not a flat slab
        // until its own tiles arrive.
        const oz = Math.max(demSrc.minzoom, Math.min(demSrc.maxzoom, Math.floor(tr.zoom)) - 3);
        if (id.z > oz) {
            const x = id.x >> id.z - oz, y = id.y >> id.z - oz, dk = `${oz}/${x}/${y}`, demKey = terrain.source + '|' + dk, dem = this.retried(terrain.source, {z: oz, x, y, w: 0, key: dk}, demKey);
            wanted.add(demKey);
            if (dem) { dem.used = this.frameNo; if (dem.state === 'ok') this.refresh(terrain.source, {z: oz, x, y, w: 0, key: dk}, demKey, dem); } else this.request(terrain.source, {z: oz, x, y, w: 0, key: dk}, demKey);
            if (!dem || dem.state === 'loading' && !dem.tries) this.demLoading = true;
        }
        // Heights for the tile's mesh, looked up by position in data all tiles share (so edges meet exactly), and
        // refreshed a few tiles per frame when new elevation data arrives.
        let mesh = this.meshHeights.get(tkey);
        // A mesh that the new elevation data does not touch is up to date as it is. (A mesh whose terrain tile changed level,
        // as the view moved, turned or tilted, is made again within the same budget.)
        const moved = !!mesh && mesh.tz !== tz;
        if (mesh && !moved && mesh.checked !== this.demVersion && !groundChanged.call(this, id, mesh.checked)) mesh.checked = this.demVersion;
        if (!mesh || ((moved || mesh.checked !== this.demVersion) && meshBudget-- > 0)) {
            const data = mesh?.data ?? new Float32Array((M + 1) * (M + 1));
            fillMesh.call(this, data, id, tz);
            this.meshHeights.set(tkey, mesh = {data, version: ++this.meshFills, checked: this.demVersion, used: 0, tz});
        }
        if (mesh.checked !== this.demVersion || mesh.tz !== tz) this.meshBehind = true;
        mesh.used = this.frameNo;
        // Relief shading that is lit from the viewer's side turns with the map: the picture is drawn again when the
        // map has turned a dozen degrees (the renderer waits until the map is still, see updateDrapes).
        const base = fine.has(tkey) && big-- > 0 ? 2048 : 1024;
        out.push({id, key: tkey, base, size: pictureSize(base, zt, this.dpr), matrix: tr.tileMatrix4(id), view, items, signature, labels, light: viewLit ? Math.round(tr.bearing / 12) : 0, around, shift: around.size ? shift : '', complete, dem: demUnder.call(this, id), heights: mesh.data, heightsVersion: mesh.version});
    }
    return out;
}

/** A 128 x 128 grid over a tile plus a skirt hanging from its edges, which hides the cracks between neighboring tiles. */
export function terrainGrid(this: any) {
    if (this.grid) return this.grid;
    const gl = this.gl, N = M, pos: number[] = [], idx: number[] = [];
    for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) pos.push(x / N, y / N, 0);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * (N + 1) + x; idx.push(i, i + 1, i + N + 1, i + 1, i + N + 2, i + N + 1); }
    // The ground winds clockwise on the screen, and each skirt winds clockwise when seen from outside its tile: the
    // terrain is drawn with the counterclockwise faces left out, as MapLibre GL JS leaves out its back faces, so a skirt
    // shows only from outside its tile (#3554). (flip: the edges where the order of the vertices must be reversed.)
    const skirt: number[] = [];
    const edge = (at: (k: number) => number, flip: boolean) => {
        for (let k = 0; k <= N; k++) {
            const i = at(k), j = pos.length / 3;
            skirt.push(i);
            pos.push(pos[i * 3], pos[i * 3 + 1], 1);
            if (k < N) idx.push(...(flip ? [i, j, at(k + 1), at(k + 1), j, j + 1] : [i, at(k + 1), j, at(k + 1), j + 1, j]));
        }
    };
    edge(k => k, true); edge(k => N * (N + 1) + k, false); edge(k => k * (N + 1), false); edge(k => k * (N + 1) + N, true);
    const count = idx.length;
    // On the globe, a row of triangles from the top edge to the north pole and from the bottom edge to the south pole
    // (y -32768 and 32767 in tile units, see GLOBE_GLSL), drawn for a tile at the edge of the world. A pole vertex
    // takes the color of the edge vertex under it and the height 0, as in MapLibre GL JS (its get_elevation), so that
    // all of them meet at one point.
    for (const [row, y] of [[0, -32768], [N, 32767]]) for (let k = 0; k <= N; k++) {
        const i = row * (N + 1) + k, j = pos.length / 3;
        skirt.push(-1);
        pos.push(k / N, y / EXTENT, 0);
        if (k < N) idx.push(...(y < 0 ? [i, j, i + 1, i + 1, j, j + 1] : [i, i + 1, j, i + 1, j + 1, j]));
    }
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return this.grid = {vao, count, pole: N * 6, skirt};
}


/** The most pixels of the spare textures of pictures (see freeDrape), and of the pictures kept out of view (see updateDrapes). */
const SPARE_PIXELS = 8 * 1024 ** 2, KEPT_PIXELS = 16 * 1024 ** 2;

/**
 * The keys of the pictures out of view (not used in `frame`) to free: those not used for more than `age` frames, and,
 * from the one used last to the one used first, each one past KEPT_PIXELS pixels in all.
 */
export function keptToFree(drapes: Map<string, {size: number; used: number}>, frame: number, age: number) {
    let kept = 0;
    const free: string[] = [];
    for (const [key, d] of [...drapes].filter(([, d]) => d.used !== frame).sort((a, b) => b[1].used - a[1].used)) {
        kept += d.size ** 2;
        if (frame - d.used > age || kept > KEPT_PIXELS) free.push(key);
    }
    return free;
}

export function freeDrape(this: any, d: {tex: WebGLTexture; size: number}) {
    const list = this.sparePictures.get(d.size) ?? [];
    this.sparePictures.set(d.size, list);
    // (The spare textures of all sizes together have at most the pixels of 8 of 1024: a picture of 1024 is 5.6 MB with
    // its mipmaps, and one of 2048 22 MB.)
    let px = d.size ** 2;
    for (const [size, spare] of this.sparePictures) px += size ** 2 * spare.length;
    if (px <= SPARE_PIXELS) list.push(d.tex); else this.gl.deleteTexture(d.tex);
}

/** Deletes the pictures that the last frame did not show and all spare textures, on a map at rest: up to 134 MB on a phone. */
export function freeUnseen(this: any) {
    for (const [key, d] of this.drapes) if (d.used !== this.frame) { this.gl.deleteTexture(d.tex); this.drapes.delete(key); }
    for (const list of this.sparePictures.values()) for (const tex of list) this.gl.deleteTexture(tex);
    this.sparePictures.clear();
}

/** How many levels up the nearest coarser tile with a picture is (0: there is none). */
export function coarserDrape(this: any, id: TileID) {
    for (let up = 1; up <= 5 && up <= id.z; up++) if (this.drapes.has(`${id.z - up}/${id.x >> up}/${id.y >> up}|${id.w}`)) return up;
    return 0;
}

/**
 * 3D terrain, step one: bring each ground tile's picture up to date. The flat layers are drawn straight down into
 * a texture per tile, which is kept until what it shows changes; panning and tilting then cost almost nothing.
 */
export function updateDrapes(this: any, s: Scene) {
    const gl = this.gl;
    // Per frame: a couple of out-of-date pictures are redrawn and a few missing ones drawn (all of them when starting
    // from nothing). A missing one shows its ancestor's picture meanwhile, so spreading the work costs no holes.
    // While the camera moves, less of this work is done in one frame: a smooth movement is more important than
    // pictures that are complete a moment sooner.
    // One picture is a pass over all the layers of the style: as many WebGL calls as the frame itself. So while the
    // camera moves, a picture is made only in each third frame. The picture of a coarser tile shows meanwhile.
    const now = performance.now();
    // (A device that keeps up with the display while the camera moves does all the work in each frame, at the full
    // size: the map then stays sharp during a zoom. `gap`: the usual time between frames of a movement.)
    if (s.moving && now - this.drapedAt < 100) this.gap += (now - this.drapedAt - this.gap) * 0.2;
    this.drapedAt = now;
    const quick = this.gap < 20;
    const turn = !s.moving || quick || this.frame % 3 === 0;
    for (const [key, since] of this.drapeWaits) if (now - since > 2000) this.drapeWaits.delete(key);
    let budget = !turn ? 0 : s.moving && !quick ? 1 : 2, fresh = !this.drapes.size ? Infinity : !turn ? 0 : s.moving && !quick ? 1 : 3, behind = false;
    // (A custom layer with `renderToTerrainTile` draws into the pictures again when its `terrainTileRevision` changes.)
    const custom = this.custom?.revision?.() ?? '';
    for (const t of s.terrain!.tiles) {
        let d = this.drapes.get(t.key);
        // 1024 or 2048 pixels a side (see terrainTiles), as in MapLibre GL JS at a whole zoom, and larger between whole
        // zooms on a screen of pixel ratio 2 or more (see pictureSize). The antialiased edge of a fill, one pixel of the
        // picture, then has the width on the screen that it has there; a smaller picture made a checkerboard of fills
        // darker (#3093). While the camera moves, a picture has the size of a whole zoom, and it grows when the camera is
        // still: on a device that keeps up with the display, a zoom in and out makes the pictures of many tiles in turn,
        // and at the larger sizes they took twice the memory and ended the tab of Safari on an iPhone (#4892).
        const full = s.moving ? t.base : t.size;
        // A picture that is first made while the camera moves is made at 512 pixels: a quarter of the work for the
        // GPU or less, which is what limits a zoom on a phone. It is made again at the full size when the camera is still.
        // A picture is also made again when the light in it is out of date, or when the camera has moved so that the
        // tile takes another size. That waits until the camera is still: while the map turns, each step of the light
        // would make every picture again, which phones cannot keep up with.
        const sharpen = !!d && !s.moving && (!!d.rough || d.size !== full || d.light !== t.light || d.shift !== t.shift);
        if (d && (d.rough || d.size !== full || d.light !== t.light || d.shift !== t.shift) && s.moving) behind = true; // more frames must come, to make this picture sharp after the movement
        // (The grid of `loadingGrid` in the picture starts or fades in: the picture is made again, #4297.)
        const grid = d?.grid! <= now;
        if (d && d.signature === t.signature + custom && !sharpen && !grid) { d.used = this.frame; if (d.grid) this.gridNext = Math.min(this.gridNext, d.grid); continue; }
        // A picture whose data is not complete is made again as more of its data arrives, but at most two times in a
        // second: the ground fills in step by step (the map, then the relief, then the contour lines), and a tile
        // does not wait for its slowest part. (On a slow device the contour lines can take seconds.)
        // (Except when a tile of a source with labels has come: its labels show at once, and its fills and lines with them, #4300.)
        if (d && !t.complete && now - d.at! < 500 && !sharpen && !grid && d.labels === t.labels) { d.used = this.frame; behind = true; continue; }
        const rough = !!s.moving && !quick && (!d || !!d.rough) , size = rough ? 512 : full;
        if (d && budget-- <= 0) { d.used = this.frame; behind = true; continue; }
        if (!d && !t.complete && fresh < Infinity) {
            // A new tile whose data is still on its way: for a short time, the picture of a coarser tile shows in its
            // place. Most tiles are complete in that time, and their picture is then made once, not twice.
            const since = this.drapeWaits.get(t.key) ?? now;
            this.drapeWaits.set(t.key, since);
            if (now - since < 300 && !t.labels && coarserDrape.call(this, t.id)) { behind = true; continue; }
        }
        // (Ground with no picture of its own and none of a coarser tile is a hole in the map: it does not wait its turn.)
        if (!d && coarserDrape.call(this, t.id) && fresh-- <= 0) { behind = true; continue; }
        if (!d || d.size !== size) {
            if (d) freeDrape.call(this, d);
            // A texture of this size that is not in use is taken again: to make and delete large textures in each
            // frame of a movement is slow, and on a phone it uses up the memory of the GPU.
            let tex = this.sparePictures.get(size)?.pop();
            if (!tex) {
                tex = this.newTexture();
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
                // The largest anisotropy, as MapLibre GL JS sets on its drape at any pitch: the far ground is sharper
                // (#2017). (0x84FE is TEXTURE_MAX_ANISOTROPY_EXT.)
                if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, 0x84FE, this.aniso);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            }
            d = {tex, size, signature: '', used: this.frame};
            this.drapes.set(t.key, d);
        }
        d.rough = rough;
        d.signature = t.signature + custom; d.labels = t.labels; d.light = t.light; d.shift = t.shift; d.used = this.frame; d.at = now;
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, d.tex, 0);
        // (The picture can still be bound from the mesh of the last frame or from its mipmaps. A draw into it is then a
        // feedback loop, which WebGL refuses, and the picture stays empty; #2747.)
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.viewport(0, 0, size, size);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        this.around = t.around; this.groundTile = t.id;
        const next = this.gridNext;
        this.gridNext = Infinity;
        this.drawLayers(s, t.view, t.items, [size, size], 'ground');
        d.grid = this.gridNext < Infinity ? this.gridNext : undefined;
        this.gridNext = Math.min(next, this.gridNext);
        this.around = this.groundTile = undefined;
        gl.bindTexture(gl.TEXTURE_2D, d.tex);
        gl.generateMipmap(gl.TEXTURE_2D);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // Pictures that are out of view are kept for a short time (the view often comes back), but not many of them:
    // each one is some megabytes on the GPU. Those used last are kept first (a coarser picture that stands in for a
    // tile, see drawTerrain, was used in the last frame), up to the pixels of 16 pictures of 1024 (#4892).
    const spare = this.drapes.size - s.terrain!.tiles.length, age = spare > 24 ? 10 : 90;
    for (const key of keptToFree(this.drapes, this.frame, age)) { freeDrape.call(this, this.drapes.get(key)); this.drapes.delete(key); }
    // Spare textures of a size that no picture of the view has (the size follows the fraction of the zoom, see
    // pictureSize) are deleted: after a zoom they would wait for a view at that fraction again.
    const sizes = new Set([512, 1024, 2048, ...s.terrain!.tiles.map(t => t.size)]);
    for (const [size, list] of this.sparePictures) if (!sizes.has(size)) { for (const tex of list) gl.deleteTexture(tex); this.sparePictures.delete(size); }
    return behind;
}

/** 3D terrain, step two: draw the ground tiles as raised meshes, with depth so near slopes hide far ones. */
export function drawTerrain(this: any, s: Scene) {
    const gl = this.gl, grid = terrainGrid.call(this), u = this.use('terrain', s.tr);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
    gl.bindVertexArray(grid.vao);
    gl.enableVertexAttribArray(1);
    this.setInt(u.u_drape, 0);
    this.set(u.u_exag, s.terrain!.exaggeration);
    // (The fog comes with the part `sky`, as the fog without 3D terrain does.)
    const m = this.globe?.m, tr = s.tr, w = tr.width / 2, h = tr.height / 2, d = tr.cameraDistance;
    if (this.fogAt >= 0) s.skyCode!.setFog.call(this, s, u, m && Math.hypot(m[3], m[7], m[11])); else this.set(u.u_fog, 0, 0, 0);
    this.set(u.u_lens, w / d, h / d, (w - tr.cx) / d, (tr.cy - h) / d);
    // The order of MapLibre GL JS (its coveringTiles): by the distance from the center, with the tile coordinates of
    // each tile's own level against the center at the level of the view, so that the tiles of other levels come after.
    // The order shows where the ground is transparent: a skirt drawn before the nearer tile shows through it (#3073).
    const Z = Math.floor(s.tr.zoom), cx = 2 ** Z * s.tr.mx - 0.5, cy = 2 ** Z * s.tr.my - 0.5;
    const order = (t: TerrainTile) => (cx - t.id.x) ** 2 + (cy - t.id.y) ** 2;
    // The skirts hang a fifth of a tile at the zoom of the view, as with "auto" in MapLibre GL JS, and not at all with
    // terrainSkirtLength "none" of the compat entry.
    this.set(u.u_skirt, s.terrain!.noSkirt ? 0 : 40075016.686 / 2 ** Math.max(s.tr.zoom, 0) / 5);
    for (const t of [...s.terrain!.tiles].sort((a, b) => order(a) - order(b))) {
        let d = this.drapes.get(t.key), part = [0, 0, 1];
        // No picture of its own yet: show its share of the nearest ancestor's rather than a hole.
        if (!d) {
            const up = coarserDrape.call(this, t.id), k = 2 ** up;
            d = up ? this.drapes.get(`${t.id.z - up}/${t.id.x >> up}/${t.id.y >> up}|${t.id.w}`) : undefined;
            if (d) { part = [(t.id.x % k) / k, (t.id.y % k) / k, 1 / k]; d.used = this.frame; }
        }
        if (!d) continue;
        this.set(u.u_part, part[0], part[1], part[2]);
        // The tile's heights, uploaded when they change.
        let mh = this.meshHeights.get(t.key);
        if (!mh) this.meshHeights.set(t.key, mh = {buffer: gl.createBuffer()!, version: -1, used: 0});
        mh.used = this.frame;
        gl.bindBuffer(gl.ARRAY_BUFFER, mh.buffer);
        if (mh.version !== t.heightsVersion) {
            const all = new Float32Array(t.heights.length + grid.skirt.length);
            all.set(t.heights);
            grid.skirt.forEach((from: number, k: number) => { all[t.heights.length + k] = from < 0 ? 0 : t.heights[from]; });
            gl.bufferData(gl.ARRAY_BUFFER, all, gl.DYNAMIC_DRAW);
            mh.version = t.heightsVersion;
        }
        gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0);
        gl.bindTexture(gl.TEXTURE_2D, d.tex);
        this.placeTile(u, t.id, t.matrix);
        gl.drawElements(gl.TRIANGLES, grid.count, gl.UNSIGNED_SHORT, 0);
        if (this.globe && t.id.y === 0) gl.drawElements(gl.TRIANGLES, grid.pole, gl.UNSIGNED_SHORT, grid.count * 2);
        if (this.globe && t.id.y === 2 ** t.id.z - 1) gl.drawElements(gl.TRIANGLES, grid.pole, gl.UNSIGNED_SHORT, (grid.count + grid.pole) * 2);
    }
    for (const [key, mh] of this.meshHeights) if (this.frame - mh.used > 90) { gl.deleteBuffer(mh.buffer); this.meshHeights.delete(key); }
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
}

/**
 * 3D terrain with circle layers: the depth of the terrain on the screen, in a texture that the circles read (a pass of
 * the mesh into a framebuffer with only a depth texture; the depth of the canvas cannot be read).
 */
export function terrainDepth(this: any, s: Scene) {
    const gl = this.gl, w = this.canvas.width, h = this.canvas.height, z = s.tr.zoom;
    if (!s.layers.some(L => L.type === 'circle' && L.visible && z >= L.minzoom && z < L.maxzoom)) return;
    if (!this.depthTex || this.depthSize !== w + 'x' + h) {
        if (this.depthTex) gl.deleteTexture(this.depthTex);
        this.depthTex = this.newTexture(); this.depthSize = w + 'x' + h;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.depthFbo ??= gl.createFramebuffer()!);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depthTex, 0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.depthFbo!);
    drawTerrain.call(this, s);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
