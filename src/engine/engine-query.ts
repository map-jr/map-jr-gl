// The part `query` of the library (src/engine/parts.ts, #2342), which loads on demand: the queries of features
// (`queryRenderedFeatures`, `querySourceFeatures`). The tile workers use `queryTile` of query.ts, and the engine the
// functions below. The engine starts to load the part after the first `idle` of a map, so that it does not delay the
// first picture. A query that comes before the part has loaded waits for it. (The page's GeoJSON queries of the compat
// entry, sync-query.ts, use query.ts alone.)
//
// The functions below run as methods of the engine (src/engine/engine.ts): each is called with `fn.call(this, ...)` and reads
// the members of the engine, as the functions of 3D terrain do (src/engine/terrain.ts). The build gives each `this.name` the
// same short name in every file (scripts/private-names.mjs). They answer from tile data, independent of what is drawn.
import {EXTENT, GEOJSON_PREFIX, clamp, latFromMerc, lngFromMerc, type TileID} from '../geo/geo.ts';
import {compileFilter, own as ownProperty, pickImage, textOf, type Feature} from '../style/expr.ts';
import {overlaps, type LabelSrc} from '../tiles/tile.ts';
import {isGeometrySource, mapTranslate, tileURL, type CompiledLayer, type SourceInfo} from '../style/style.ts';
import {VARIANT} from '../style/markers.ts';
import {boxAround, CollisionGrid, eastAngle, flatSize, frameAt, groundSteps, liftOf, moveLabel, padBy, placeLabels, stretchAt, type Placed, type PlacedIcon} from '../labels/placement.ts';
import {EM, type Shaped} from '../labels/text.ts';
import {boxOf, circleCenters, circleRadius, circleTouches, featureKey, fromWorld, meets, moveReach, movedCenter, pitchedCircles, queryTile, setReach, shiftBox, tileShift, tilesUnderBox, typed, type FoundFeature, type QueriedFeature, type TileQuery} from '../tiles/query.ts';
import {buildingDepth, groundBehind, inTile, place} from '../tiles/query-buildings.ts';
import type {Command} from './engine.ts';
import type {LiveShown} from './animate.ts';
import type {Parts} from './parts.ts';
import {sampleElevation} from '../tiles/elevation.ts';
import {imagePixels} from '../tiles/exact-pixels.ts';
import {fetchTile} from '../tiles/tile-fetch.ts';

export * from '../tiles/query.ts';
export {groundBehind, place};

/**
 * Queries a tile's raw features, in the tile worker (`TileBuilder.query`).
 */
export async function queryURL(this: any, url: string, q: TileQuery): Promise<QueriedFeature[]> {
    // (A filter of the question can use them where the style does not.)
    if (!this.geo && /"(within|distance)"/.test(JSON.stringify(q.filter ?? null))) this.geo = this.loadGeo();
    if (this.geo) await this.geo;
    if (url.startsWith(GEOJSON_PREFIX)) { const t = await this.slice(url, true), boxes = t.again ? t.boxes : undefined; t.again = true; return this.find(queryTile, t.layers, q, boxes); }
    if (url.startsWith('contour://')) return this.find(queryTile, (await this.contour(url)).layers, q);
    const key = q.source + '|' + url, n = this.forgotten;
    let bytes = this.recent.get(key);
    if (!bytes) {
        // A load that is canceled or fails does not answer the query: the query then fetches the tile itself. A tile that this fetch cannot get has no features (the map reports its own load of the tile, and one failed tile does not reject a query over many: #3983).
        const shared = this.loading.get(key), fetched = shared && await shared.catch(() => undefined) || await fetchTile(url, this.fetchFn, undefined, undefined, undefined, undefined, this.pm).catch(() => undefined);
        if (!fetched) return [];
        bytes = fetched;
        if (bytes.length) await this.imagesFirst();
        if (n === this.forgotten) this.remember(key, bytes);
    }
    if (!bytes.length) return [];
    let entry;
    // (Bytes that are not a tile, such as a page of HTML, have no features either: the map reports the tile when it loads it, and the other tiles answer the query, #5487.)
    try { entry = q.cut ? await this.cutEntry(key, bytes, q.source, q.cut, [q.z, q.x, q.y]) : this.decoded(key, bytes, q.source, await this.decoderFor(q.source)); } catch { return []; }
    return this.find(queryTile, entry.layers, q, entry.boxes);
}

/**
 * The tile worker that answers a query about a tile: the one that loaded the tile, because it has the bytes that
 * the map shows. A tile of a GeoJSON source goes to the one worker that has the data of the source (`geoHome`, #962),
 * and another tile that the map does not have to the next worker in turn.
 */
function queryBackend(this: any, source: string, z: number, x: number, y: number) {
    return this.backends[this.style.sources[source]?.type === 'geojson' ? this.geoHome(source) : this.tiles.get(`${source}|${z}/${x}/${y}`)?.backend ?? this.nextBackend++ % this.backends.length];
}

/**
 * Asks the tile worker of a tile (see `queryBackend`). A tile of a `sparse` source that the server does not have is asked
 * from the ancestor that it is cut from (see `standIn` in engine.ts).
 */
export function askTile(this: any, src: SourceInfo, q: TileQuery) {
    const at: [number, number, number] = this.tiles.get(`${q.source}|${q.z}/${q.x}/${q.y}`)?.from ?? [q.z, q.x, q.y];
    return queryBackend.call(this, q.source, q.z, q.x, q.y).query(tileURL(src, at[0], at[1], at[2], this.dpr, this.tr.proj.c?.tileMatrixSet), at[0] < q.z ? {...q, cut: at} : q);
}

/**
 * The points of a live source (animate.ts) that the sets of a query touch in a rectangle of the screen. They are in no tile,
 * so they are tested here, where the map draws them now. A point on its way has the properties of its newest data, and not
 * numbers between the old and the new ones: the map does not know which number is an angle (#5346). A set that names no
 * layer (`querySource`) takes the point itself.
 */
function liveFound(this: any, source: string, box: number[], sets: {layer: string; also?: unknown; pitch?: [boolean, boolean]}[], geometry?: boolean, m?: Self, air?: Parts['raised']): QueriedFeature[] {
    const out: QueriedFeature[] = [], zoom = this.tr.zoom;
    for (const s of sets) {
        const L: CompiledLayer | undefined = this.layers.find((l: CompiledLayer) => l.id === s.layer), test = compileFilter(s.also);
        if (s.layer && (!L || L.type !== 'circle' && L.type !== 'symbol' || L.visible === false)) continue;
        const ctx = {zoom, f: null as Feature | null};
        if (L?.type === 'symbol') {
            // (A live symbol is found on the boxes of its icon and its text of the last frame, where it is drawn: see `liveLabels`.)
            for (const {layer, f, x, y, boxes} of this.liveShown as LiveShown[] ?? []) {
                ctx.f = f;
                if (layer !== L.id || test && !test(ctx) || !boxes.some(b => touches(b, box))) continue;
                out.push({source, sourceLayer: '', id: f.id, type: 'Point', layer: s.layer, properties: f.properties!, ...geometry ? {geometry: {type: 'Point', coordinates: [lngFromMerc(x), latFromMerc(y)]}} : {}} as QueriedFeature);
            }
            continue;
        }
        for (const {x, y, z, f, ends} of this.anim.livePoints.call(this, source)) {
            const now = ends?.[1] ?? f;
            ctx.f = f;
            if (L?.filter && !L.filter(ctx) || test && !test({zoom, f: now})) continue;
            // (The size is that of `drawLive`: the radius and the stroke at the zoom of the map, for this point.)
            const r = L ? L.p.radius.eval(zoom, f) + L.p.strokeWidth.eval(zoom, f) : 0;
            if (L && (L.raised || this.tr.globeness) ? !air!.liveTouches.call(this, m!, L, s as any, x, y, z, box, r)
                : !circleTouches(this.tr, ...movedCenter(this.tr, s as any, x, y), box, r, s.pitch ?? [false, true])) continue;
            out.push({source, sourceLayer: '', id: f.id, type: 'Point', layer: s.layer || undefined, properties: now.properties!, ...geometry ? {geometry: {type: 'Point', coordinates: [lngFromMerc(x), latFromMerc(y)]}} : {}} as QueriedFeature);
        }
    }
    return out;
}

/** This module, for the part `raised` (src/engine/query-raised.ts), which uses its functions and does not import them: the part would have its own copy. */
type Self = typeof import('./engine-query.ts');

/**
 * The features that the given style layers draw in a rectangle of the screen, from the tiles that the map draws. `m` is this
 * module, and `air` the part `raised` when the map is a globe or has a circle or line layer of a source with `heightMode`.
 */
export async function queryRendered(this: any, c: Extract<Command, {type: 'queryRendered'}>, m: Self, air?: Parts['raised']): Promise<QueriedFeature[]> {
    c = {...c, sets: c.sets.map(s => {
        if (!s.size) return s;
        const most = [0, 0, 0];
        for (const t of this.tiles.values()) this.most.get(t.gl!)?.[s.layer]?.forEach((v: number, i: number) => most[i] = Math.max(most[i], v));
        return {...s, most};
    })};
    const jobs: Promise<QueriedFeature[]>[] = [];
    // (The symbol layers of the question whose features are tested with their icon, and the distance in pixels for their text.)
    const radii = new Map<string, number>(), shown = new Map<string, Shown[]>();
    // (The places in their tiles of the features whose labels are in the rectangle: see `QuerySet.at`.)
    const wants = new Map<string, Map<string, number[]>>();
    // (The layers whose features are tested on the screen: see query-raised.ts.)
    const up = new Set(air && c.sets.filter(s => { const L = this.layers.find((l: CompiledLayer) => l.id === s.layer); return L && (L.raised || air.bySight(this.tr, s, c.box)); }));
    // (The circle layers of a tilted map, whose features are tested on the screen with `circleTouches`.)
    const pitched = pitchedCircles(this.tr, c.box, c.sets.filter(s => !up.has(s))), circles = new Map([...pitched?.circles ?? []].map(s => [s.layer, s]));
    const live: QueriedFeature[] = [];
    for (const [name, src] of Object.entries<SourceInfo>(this.style.sources)) {
        const mine = c.sets.filter(s => s.source === name && this.layers.find((l: CompiledLayer) => l.id === s.layer)?.visible !== false);
        if (!mine.length || !isGeometrySource(src)) continue;
        if (this.live?.has(name)) { live.push(...liveFound.call(this, name, c.box, mine, c.geometry, m, air)); continue; }
        // A feature of a symbol layer is found where its icon is drawn. The tiles are asked with a rectangle that
        // has grown by the farthest reach of an icon of the layer there (see `iconReach`). Each feature that
        // comes back is then tested with its own icon (`underIcon`). Sets with the same rectangle are asked together.
        const tall = mine.filter(s => s.kind === 'fill-extrusion' && this.layers.some((l: CompiledLayer) => l.id === s.layer));
        if (tall.length) jobs.push(...buildings.call(this, src, c, tall));
        const seen = mine.filter(s => up.has(s)), high = (s: typeof mine[number]) => this.layers.find((l: CompiledLayer) => l.id === s.layer).raised;
        for (const sets of [...seen.filter(high).map(s => [s]), seen.filter(s => !high(s))]) if (sets.length) jobs.push(...air!.raised.call(this, m, src, c, sets));
        const boxes = new Map<string, {box: number[]; pad: number; move?: number[]; sets: typeof mine; exact: boolean}>();
        for (const s of mine) {
            if (s.kind === 'fill-extrusion' || up.has(s)) continue;
            const L = this.layers.find((l: CompiledLayer) => l.id === s.layer), r = s.radius;
            // (`reach`: the rectangle that the points of the icons under the question lie in. A symbol layer with no icon and no shown
            // text has one too: its features are still tested with `underIcon`, so that a line whose label is hidden is not found along its geometry, #1916.)
            let reach = L?.type === 'symbol' ? iconReach.call(this, L, c.box, r) : null;
            if (reach) {
                const texts = labelBoxes.call(this, L, c.box);
                radii.set(s.layer, r), shown.set(s.layer, texts);
                // (A label with a box in the rectangle names its feature, as it does in MapLibre GL JS, and the tile gives that
                // feature whether or not its geometry is near.)
                const want = new Map<string, number[]>(), add = (of: string) => { const i = of.lastIndexOf('/'), k = of.slice(0, i); (want.get(k) ?? want.set(k, []).get(k)!).push(+of.slice(i + 1)); };
                // (The rectangle also has the point of that label: a polygon that has the point and the same text is found too, see `labelInPolygon`.)
                for (const t of texts) if (hits(t, c.box)) {
                    add(t.of);
                    if (!t.line) reach = boxOf([...reach!, t.x, t.y]);
                }
                wants.set(s.layer, want);
            }
            const circle = circles.get(s.layer) === s;
            const box = reach ?? (circle ? pitched!.box : c.box), pad = reach || circle ? 0 : setReach(s) + moveReach(this.tr, c.box, s);
            // (A fill, line or extrusion that is drawn moved is asked in each tile with the tile's rectangle moved back, in tile units: #2438.)
            const move = reach || circle ? undefined : tileShift(this.tr, s), key = box.join() + ',' + pad + ',' + move;
            const group = boxes.get(key) ?? {box, pad, move, sets: [], exact: !!reach || circle};
            // (A tilted circle whose size depends on the feature is asked with its size grown as `pitchedCircles` grows the rectangle.)
            group.sets.push(circle && s.size ? {...s, radius: 0, size: {...s.size, scale: pitched!.k}} : reach || circle ? {...s, radius: 0} : s);
            boxes.set(key, group);
        }
        for (const {box, pad, move, sets, exact} of boxes.values()) {
            const asked = new Set<string>(), tiles = tilesUnderBox(this.tr, box, src, pad, exact, this.lod[name], circles.has(sets[0].layer!) ? pitched!.near : undefined);
            for (const t of tiles) asked.add(`${t.z}/${t.x}/${t.y}`);
            // (A label can belong to a tile of another zoom than the tiles under the rectangle, as on a tilted map or on the globe.
            // The features of that tile that the label names are asked from it, with a rectangle that touches nothing.)
            for (const s of sets) for (const [key, at] of wants.get(s.layer) ?? []) {
                if (asked.has(key)) continue;
                const [z, x, y] = key.split('/').map(Number);
                jobs.push(askTile.call(this, src, {
                    source: name, proj: this.tr.proj.c ? 'world' : this.tr.proj.name, z, zoom: Math.max(z, Math.floor(this.tr.zoom)), x, y, px: 0, py: 0, radius: 0, box: [-1e6, -1e6, -1e6 + 1, -1e6 + 1], geometry: true,
                    sets: [{at, layer: s.layer, sourceLayer: s.sourceLayer, filter: s.filter, also: s.also, radius: 0, ring: s.ring, kind: s.kind}],
                }));
            }
            for (const t of tiles) jobs.push(askTile.call(this, src, {
                source: name, proj: this.tr.proj.c ? 'world' : this.tr.proj.name, z: t.z, zoom: t.z < src.maxzoom ? t.z : Math.max(t.z, Math.floor(this.tr.zoom)), x: t.x, y: t.y, px: 0, py: 0, radius: 0, box: shiftBox(t.box, move, t.scale), geometry: c.geometry || exact,
                sets: sets.map(s => ({at: wants.get(s.layer)?.get(`${t.z}/${t.x}/${t.y}`) ?? (wants.has(s.layer) ? [] : undefined), layer: s.layer, sourceLayer: s.sourceLayer, filter: s.filter, also: s.also, radius: s.radius * t.scale, ring: s.ring, kind: s.kind, size: s.size && (s.radius || s.size.scale) ? {...s.size, scale: t.scale * (s.size.scale ?? 1)} : undefined})),
            }));
        }
    }
    // A feature that is in two tiles is given one time, when it has an id or comes from a GeoJSON source.
    const seen = new Set<string>();
    // (The tile workers give the geometry in a projection of `addProjection` as world positions: see `fromWorld`.)
    const found = (await Promise.all(jobs)).flat() as FoundFeature[];
    // (The piece of a building that is nearest to the camera is the one that is given.)
    found.sort((a, b) => (a.depth ?? 0) - (b.depth ?? 0));
    return (this.tr.proj.c ? fromWorld(this.tr.proj, found) : found).filter(f => {
        const L = radii.has(f.layer!) && this.layers.find((l: CompiledLayer) => l.id === f.layer);
        if (L && !underIcon.call(this, L, f, c.box, shown.get(f.layer!)!)) return false;
        const circle = circles.get(f.layer!);
        if (circle && !circleCenters(f.geometry!).some(([lng, lat]) => circleTouches(this.tr, ...movedCenter(this.tr, circle, this.tr.proj.x(lng, lat), this.tr.proj.y(lng, lat)), c.box, circleRadius(circle, f, this.states.f[f.source]), circle.pitch!))) return false;
        if ((L || circle) && !c.geometry) delete f.geometry;
        const key = featureKey(f);
        return !key || (seen.has(key) ? false : (seen.add(key), true));
    }).concat(live);
}

/**
 * The buildings of the fill-extrusion layers `sets` of a source that are drawn in the rectangle of a question, each with its
 * distance from the camera (see `buildingDepth`). A building can stand in another tile than the ground under the pointer, so the
 * tiles are those of the view that the line of sight passes over.
 */
function buildings(this: any, src: SourceInfo, c: Extract<Command, {type: 'queryRendered'}>, sets: Extract<Command, {type: 'queryRendered'}>['sets']): Promise<QueriedFeature[]>[] {
    const tr = this.tr, zoom = tr.zoom, jobs: Promise<QueriedFeature[]>[] = [], source = sets[0].source;
    const asked = sets.map(s => {
        const {height, base, roofShape} = this.layers.find((l: CompiledLayer) => l.id === s.layer).p;
        // (Whether the tiles have the heights, found at the zoom that they were built for. The shader reads others at the zoom of the map: see `Batch.lift`.)
        return {s, height, base, built: height.dd || base.dd || roofShape.dd || roofShape.eval(zoom) !== 'flat', ground: groundBehind(tr, c.box, s)};
    });
    for (const t of tr.tileCover(src.minzoom, src.maxzoom, src.tileSize, false, this.lod[source]) as TileID[]) {
        const band = (this.tiles.get(`${source}|${t.key}`)?.band ?? this.buildZoom(source, t)) % 64, at = (a: typeof asked[number]) => a.built ? band : zoom;
        // (The tiles get the present value of a height in a transition, which they do not know.)
        const q = inTile(asked, t, a => ({a: a.height.dd ? a.s.size!.a : a.height.eval(at(a)), b: a.base.dd ? a.s.size!.b : a.base.eval(at(a)), zoom: at(a)}));
        if (q) jobs.push(askTile.call(this, src, {
            source, proj: tr.proj.c ? 'world' : tr.proj.name, z: t.z, zoom: t.z < src.maxzoom ? t.z : Math.max(t.z, Math.floor(zoom)), x: t.x, y: t.y, px: 0, py: 0, radius: 0, ...q, geometry: true,
        }).then((found: QueriedFeature[]) => (found as FoundFeature[]).filter(f => {
            const g = typed(f, this.states.f[source]), a = asked.find(a => a.s.layer === f.layer)!;
            f.depth = buildingDepth(tr, a.s, f, a.height.eval(at(a), g), a.base.eval(at(a), g), c.box, t);
            if (!c.geometry) delete f.geometry;
            return f.depth;
        })));
    }
    return jobs;
}

/** The tile of zoom `z` at a position, and the position in it (0 to 1). */
function tileAt(this: any, lng: number, lat: number, z: number) {
    const n = 2 ** z, mx = ((this.tr.proj.x(lng, lat) % 1) + 1) % 1 * n, my = clamp(this.tr.proj.y(lng, lat), 0, 1 - 1e-9) * n;
    return {x: Math.floor(mx), y: Math.floor(my), u: mx - Math.floor(mx), v: my - Math.floor(my)};
}

/** `queryElevation()`: the height in meters at a position, read from a tile of a `raster-dem` source that this map fetches for it (the last 16 stay). */
export async function queryElevation(this: any, c: Extract<Command, {type: 'elevation'}>): Promise<number | null> {
    const entry = Object.entries<SourceInfo>(this.style.sources).find(([name, src]) => src.type === 'raster-dem' && (!c.source || c.source === name));
    if (!entry) throw new Error(c.source
        ? `[map-jr-gl] E1214 queryElevation(): the style has no "raster-dem" source "${c.source}". Name a source of type "raster-dem".`
        : '[map-jr-gl] E11214 queryElevation(): the style has no "raster-dem" source. Add a source of type "raster-dem" to the style.');
    const src = entry[1], z = clamp(Math.floor(c.zoom ?? src.maxzoom), src.minzoom, src.maxzoom), t = tileAt.call(this, c.lng, c.lat, z);
    const url = tileURL(src, z, t.x, t.y, this.dpr, this.tr?.proj.c?.tileMatrixSet);
    const dem: Map<string, Promise<{width: number; height: number; data: Uint8ClampedArray} | null>> = this.dem;
    let pixels = dem.get(url);
    if (!pixels) {
        pixels = (async () => {
            const bytes = await fetchTile(url, this.fetchAs('Tile'), undefined, undefined, true, undefined, this.pm);
            if (!bytes) return null;
            const image = 'length' in bytes ? await createImageBitmap(new Blob([bytes as BlobPart]), {premultiplyAlpha: 'none', colorSpaceConversion: 'none'}) : bytes;
            const {width, height} = image, data = imagePixels(image, width, height);
            image.close();
            return {width, height, data};
        })();
        dem.set(url, pixels);
        pixels.catch(() => dem.delete(url));
        if (dem.size > 16) dem.delete(dem.keys().next().value!);
    }
    const p = await pixels;
    return p ? sampleElevation(p.data, p.width, p.height, t.u, t.v, src.encoding ?? 'mapbox') : null;
}

export async function queryFeatures(this: any, c: Extract<Command, {type: 'query'}>): Promise<QueriedFeature[]> {
    const zoom = c.zoom ?? this.tr.zoom;
    const jobs = Object.entries<SourceInfo>(this.style.sources).filter(([name, src]) => isGeometrySource(src) && (!c.sources || c.sources.includes(name))).map(([name, src]) => {
        const z = clamp(Math.floor(zoom), src.minzoom, src.maxzoom), t = tileAt.call(this, c.lng, c.lat, z);
        // The tolerance is given in screen pixels at the queried zoom.
        const radius = c.radius * EXTENT / (512 * 2 ** (zoom - z));
        return askTile.call(this, src, {
            source: name, proj: this.tr.proj.c ? 'world' : this.tr.proj.name, z, x: t.x, y: t.y, px: t.u * EXTENT, py: t.v * EXTENT, radius,
            sourceLayers: c.sourceLayers, filter: c.filter, geometry: c.geometry,
        });
    });
    const found = (await Promise.all(jobs)).flat(), [px, py] = this.tr.project(c.lng, c.lat);
    // (The points of a live source: see `liveFound`.)
    return (this.tr.proj.c ? fromWorld(this.tr.proj, found) : found).concat(...[...this.live?.keys() ?? []].filter((n: string) => !c.sources || c.sources.includes(n)).map((n: string) => liveFound.call(this, n, [px - c.radius, py - c.radius, px + c.radius, py + c.radius], [{layer: '', also: c.filter}], c.geometry)));
}

/** The image with a name, or (for the name of a template) one of its variants: they all have one size. */
function imageNamed(this: any, name: string) {
    // An image of the style (`own`) takes the place of the sprite image of the same name: the page gives it on demand (#1199).
    const found = this.images.get(name) ?? (this.sprite && Object.hasOwn(this.sprite.icons, name) && !this.style?.own?.includes(name) ? this.sprite.icons[name] : undefined);
    if (found) return found;
    for (const [key, image] of this.images) if (key.startsWith(name + VARIANT)) return image;
}

/** The feature of a label, as `QueriedFeature.at` of a query tells it: the tile and the place of the feature in it. */
const labelOf = (p: {tile: {z: number; x: number; y: number}; src: {at: number}}) => `${p.tile.z}/${p.tile.x}/${p.tile.y}/${p.src.at}`;

/** A collision box of a shown label, or the drawn shape of its icon (see `labelBoxes`). */
type Shown = {x: number; y: number; box: number[]; line?: boolean; icon?: boolean; text?: string; of: string; m?: number[]; /** The corners of an icon that is found where it is drawn: see `drawnIcon`. */ quad?: number[][]};

/**
 * Whether the box `b` and the rectangle `box` of a question touch. A rectangle of no width (or no height), such as a
 * point, is in the box from its left edge up to and without its right edge (from the top edge up to and without the
 * bottom edge), as MapLibre GL JS tests a point in a collision box (`polygonContainsPoint`): a point on the right or
 * the bottom edge is not in the box (#2507). A wider rectangle that touches an edge touches the box.
 */
const touches = (b: number[], box: number[]) => (box[0] === box[2] ? b[0] <= box[0] && box[0] < b[2] : b[0] <= box[2] && b[2] >= box[0])
    && (box[1] === box[3] ? b[1] <= box[1] && box[1] < b[3] : b[1] <= box[3] && b[3] >= box[1])
    && (b[4] === undefined || circleTouchesRect(b, box));

/** Whether a shown label is found in the rectangle `box` of a question: by its drawn icon when it has the corners of that, and else by its box. */
const hits = (t: Shown, box: number[]) => t.quad ? meets(t.quad, box) : touches(t.box, box);

/**
 * Whether the circle of a box that has a radius (`b[4]`, one circle of text along a line) touches the rectangle `box`, as
 * MapLibre GL JS tests the circles of its collision grid before it tests their boxes (`_circleAndRectCollide`): a point
 * in the corner of the box of a circle is not in the circle (#2571).
 */
function circleTouchesRect(b: number[], box: number[]) {
    const r = b[4], hw = (box[2] - box[0]) / 2, hh = (box[3] - box[1]) / 2, dx = Math.abs((b[0] + b[2]) / 2 - (box[0] + hw)), dy = Math.abs((b[1] + b[3]) / 2 - (box[1] + hh));
    if (dx > hw + r || dy > hh + r) return false;
    return dx <= hw || dy <= hh || (dx - hw) ** 2 + (dy - hh) ** 2 <= r * r;
}

/**
 * The collision boxes of the shown labels of the symbol layer `L`, in pixels of the screen, for a question about the rectangle `q`: the
 * box of the text (or of each circle of text along a line) and the box of the icon (`icon`), with `text-padding`, `icon-padding`,
 * `icon-text-fit`, the translate properties and the perspective. They are the boxes that a placement at the camera of the question
 * makes (`boxesNow`), so they are where the labels are drawn while the map moves (#5858) and in a transition of a translate (#5989); at rest
 * they are those of the last placement.
 * MapLibre GL JS asks the boxes of its last placement, at their places on the screen of that placement. A label far from `q`, or one
 * that has no place at this camera, keeps the boxes of its placement, moved with its point.
 * Text on a line that turns over has its circles where it is drawn, and not where it takes space (#5787).
 * An icon that is fitted to text with another alignment, or that turns with a line, has the shape in which it is drawn, and not its collision box (see `drawnIcon`).
 * `x`, `y`: the point of the label on the screen now; `of`: its feature (see `labelOf`); `line`: a label along a line.
 */
export function labelBoxes(this: any, L: CompiledLayer, q: number[]) {
    const out: Shown[] = [], all: [Placed, number, number, number[][] | undefined][] = [], at: [number, number, number] = [0, 0, 0], tiles = new Map<TileID, Map<LabelSrc, Placed>>(), now = new Map<Placed, Placed | null>(), tr = this.tr;
    // (The layers of a unit have the boxes of its lowest layer: see `inUnits` of placement.ts.)
    const lead: CompiledLayer = this.layers.find((l: CompiledLayer) => l.type === 'symbol' && l.group === L.group) ?? L;
    /** The values of `text-translate` and `icon-translate` of a layer now, each with its anchor. */
    const moves = ({p}: CompiledLayer) => [[p.translate.eval(tr.zoom), p.translateAnchor.eval(tr.zoom)], [p.iconTranslate.eval(tr.zoom), p.iconTranslateAnchor.eval(tr.zoom)]];
    /** How far the translate `t` moves the label `p`, whose point is at (x, y), on the screen. */
    const offset = (p: Placed, t: unknown[], x: number, y: number) => {
        const [mx, my] = mapTranslate(t[0], t[1], tr.bearing), k = 2 ** p.tile.z * EXTENT / tr.worldSize;
        if (!mx && !my) return [0, 0];
        const s = tr.projectTile(p.tile, p.src.x + mx * k, p.src.y + my * k, liftOf(tr, p.tile, p.src));
        return [s[0] - x, s[1] - y];
    };
    // (At the camera of the last placement, when no other is due and no translate is in a transition, the boxes of that placement are those of the question.)
    const still = !(lead.p.translate as any).to && !(lead.p.iconTranslate as any).to && !this.placeDirty && !this.placeJob && this.tr.cameraKey(this.exaggeration) === this.lastCamera;
    const leads = still ? [] : moves(lead), mine = moves(L);
    for (const [key, {placed: p, target}] of this.labels) {
        if (!target || !key.startsWith(L.id + '|')) continue;
        const [x, y, depth] = this.tr.projectTile(p.tile, p.src.x, p.src.y, liftOf(this.tr, p.tile, p.src), at);
        all.push([p, x, y, p.iconBox && drawnIcon.call(this, p, x, y, depth, mine, q)]);
        // (Text on a line that turned over takes space elsewhere than where it is drawn, as in MapLibre GL JS, so its boxes for a query are made here, once
        // for each placement (`drawn`): #5787.)
        if (still && (!p.over || p.drawn)) continue;
        // (A label is near when `q` is within twice the farthest reach of its boxes from its point, or from where a translate
        // moves that point now, and 32 pixels: a label does not grow more between two placements. Text on one side of its anchor on a line can turn over,
        // to the other end of its `text-offset`: that is within four times the reach. To place a label again takes about 10 µs, and a hover asks for each move of the pointer.)
        const times = p.curve && /left|right/.test(p.src.anchor) ? 4 : 2;
        let far = 32;
        for (const b of [...p.boxes ?? [], p.iconBox ?? []]) for (let i = 0; i < b.length; i++) if (i < 4) far = Math.max(far, 32 + times * Math.abs(b[i] - (i % 2 ? p.ay : p.ax)));
        // (The boxes of text with several rows on a line do not reach to the ends of its longest row: #6069.)
        if (p.curve && p.shaped!.lines[1]) far += p.shaped!.width * p.size / EM;
        const near = ([mx, my]: number[]) => x + mx >= q[0] - far && x + mx <= q[2] + far && y + my >= q[1] - far && y + my <= q[3] + far;
        if (!near([0, 0]) && !leads.some(t => near(offset(p, t, x, y)))) continue;
        now.set(p, null);
        if (!tiles.has(p.tile)) tiles.set(p.tile, new Map());
        tiles.get(p.tile)!.set(p.src, p);
    }
    for (const [id, list] of tiles) boxesNow.call(this, L, lead, id, list, now);
    for (const [p, x, y, quad] of all) {
        const of = labelOf(p), line = p.src.angle !== null, n = now.get(p), dx = x - p.ax, dy = y - p.ay;
        // (A label near `q` with no place now, such as an icon that is fitted to text that has no room, also moves with its translate `t`. `was`: its offset at the placement.)
        const move = (b: number[], t: unknown[], was?: number[]) => {
            const [mx, my] = was && n === null ? offset(p, t, x, y).map((v, i) => v - was[i]) : [0, 0];
            return dx || dy || mx || my ? b.map((v, i) => i > 3 ? v : v + (i % 2 ? dy + my : dx + mx)) : b;
        };
        if (still && n) p.drawn = n.boxes;
        if (p.shaped) for (const box of (still ? p.drawn : n?.boxes) ?? p.boxes?.map(b => move(b, mine[0], p.move)) ?? []) out.push({x, y, line, text: p.src.text, of, box});
        if (p.iconBox) out.push({x, y, line, icon: true, of, quad, box: n?.iconBox ?? move(p.iconBox, mine[1], p.icon?.tt && p.icon.move), m: p.src.lift === undefined ? [(p.tile.x + p.src.x / EXTENT) / 2 ** p.tile.z, (p.tile.y + p.src.y / EXTENT) / 2 ** p.tile.z] : undefined});
    }
    return out;
}

/**
 * The corners on the screen of the icon of the shown label `p` as it is drawn at the camera of the question, when it is fitted to text
 * and does not turn or lie on the ground as that text does. Its collision box follows the text, as in MapLibre GL JS, and misses a part
 * of the icon (#5807). So does that of an icon that turns with a line, which its box does not do (#5787, #6051). (x, y) is the point of the label and `depth` its distance from the camera, and `now` is that of `moveLabel`.
 * An icon far from the rectangle `q` of the question has no corners, and is not found: `moveLabel` takes some µs, and a hover asks for each move of the pointer.
 */
function drawnIcon(this: any, p: Placed, x: number, y: number, depth: number, now: any[][], q: number[]): number[][] | undefined {
    const tr = this.tr, l = p.src, c = l.icon!;
    if (!l.text || c.fit === 'none' || c.upright === l.upright && c.flat === l.flat && (p.line === undefined || c.upright)) return;
    const o = p.icon!, t = now[0][0], e = now[1][0], far = 32 + o.w + o.h + Math.abs(o.x - p.ax) + Math.abs(o.y - p.ay) + Math.abs(t[0]) + Math.abs(t[1]) + Math.abs(e[0]) + Math.abs(e[1]);
    if (!touches([x - far, y - far, x + far, y + far], q)) return [];
    // (`moveLabel` writes into the lists of the copy, and those of the placement stay as they are.)
    const i: PlacedIcon = {...o, gx: undefined, gy: undefined};
    moveLabel(tr, p, {icon: i} as Placed, x, y, depth, -tr.turn * Math.PI / 180 - this.placeAngle, false, now);
    const m = tr.globeness && i.merc, f = i.frame ?? groundSteps(undefined, Math.cos(i.angle), Math.sin(i.angle));
    return [0, 1, 2, 3].map(k => {
        const u = (k & 1 ? i.w : -i.w) / 2, v = (k & 2 ? i.h : -i.h) / 2;
        // (On the globe a flat icon is drawn between its corners on the ground: see `groundCorners` of globe.ts.)
        if (m) return tr.projectTile({z: 0, x: 0, y: 0, w: 0, key: ''}, (m[0] + u * m[2] + v * m[4]) * EXTENT, (m[1] + u * m[3] + v * m[5]) * EXTENT, liftOf(tr, p.tile, l));
        const a = frameAt(f, u, v);
        return [i.x + a[1], i.y + a[2]];
    });
}

/** A grid in which no label is in the way of another, for the boxes of a query (`drawn`). */
class NoGrid extends CollisionGrid { drawn = true; hitsBox() { return false; } insertBox() {} }

/**
 * Places the shown labels `list` of the tile `id` of the layer `L` again, at the camera of the question: each alone, with the text and the
 * anchor that it shows. The result goes into `out`, by the label of the last placement. Nothing is drawn, and the glyph atlas does not change.
 */
function boxesNow(this: any, L: CompiledLayer, lowest: CompiledLayer, id: TileID, list: Map<LabelSrc, Placed>, out: Map<Placed, Placed | null>) {
    const tr = this.tr, gl = this.tiles.get(L.source + '|' + id.key)?.gl;
    // (A filter that reads the camera has chosen already.)
    const lead: CompiledLayer = Object.create(lowest, {camera: {value: false}});
    const of = new Map<LabelSrc, Placed>();
    for (const [l, p] of list) {
        // (An icon that is fitted to text that has no room has its box from that text.)
        if (l.text && !p.shaped && l.icon && l.icon.fit !== 'none') continue;
        of.set(l.writing ? {...l, writing: p.shaped?.columns ? [1] : undefined} : l, p);
    }
    let p!: Placed;
    const shape = () => p.shaped as Shaped;
    const items = [{id, scale: tr.tileScale(id.z), clip: [-Infinity, -Infinity, Infinity, Infinity], tile: {labels: {[lead.id]: [...of.keys()]}, z: gl?.z, cut: gl?.cut}}] as unknown as Parameters<typeof placeLabels>[1];
    // (`before` gives a function that is called before each label.)
    for (const n of placeLabels(tr, items, [lead], {measures: NaN, shape, vertical: shape}, new NoGrid(), this.icon, () => (_, l) => { if (l) p = of.get(l)!; }, () => p.anchor)) {
        const was = of.get(n.src)!;
        if (n.anchor === was.anchor) out.set(was, n);
    }
}

/** Whether the icons of a layer lie on the ground for the query: `text-pitch-alignment` is `map`, or `auto` with `text-rotation-alignment` `map`. */
const groundIcon = (L: CompiledLayer, f: Feature, z: number) => { const pitch = L.p.textPitch.eval(z, f); return pitch === 'map' || pitch !== 'viewport' && L.p.textAlign.eval(z, f) === 'map'; };

/**
 * Whether a feature of a symbol layer that a question found is drawn in the rectangle of the question (in pixels of
 * the screen). A feature with a shown label is found on the collision boxes of its label (see `labelBoxes`) and only
 * there, as in MapLibre GL JS, where each box belongs to the one feature that made it: the tile and the place of the
 * feature in the tile are the same (`LabelSrc.at`). A feature without a shown label is not found, as is a feature with no icon and no text (#2688), except in these cases:
 * - a polygon whose label lies in it with its text (#1969);
 * - an icon without text at a point that may overlap, which the tiles can draw apart from the labels, on its own box.
 */
function underIcon(this: any, L: CompiledLayer, q: FoundFeature, box: number[], shown: Shown[]): boolean {
    const own = shown.filter(t => t.of === q.at), where = `layer "${L.id}"`, tr = this.tr, z = tr.zoom, g = q.geometry, f: Feature = {type: 1, id: q.id, properties: q.properties};
    if (own.some(t => hits(t, box) && !(t.icon && !t.line && t.m && groundIcon(L, f, z)))) return true;
    // (The icon of a label at a point with `text-pitch-alignment` `map` is found on the box that MapLibre GL JS projects from the ground
    // (`groundIconBox`), which differs by a few pixels from the box that placement keeps: #2336. An icon that `symbol-height-offset` raises
    // has no `m`, and is found on the box of the placement: #6070.)
    for (const t of own) if (t.icon && !t.line && t.m && groundIcon(L, f, z)) {
        const img = imageNamed.call(this, textOf(L.p.icon.eval(z, f), where, true).trim().split(VARIANT)[0]);
        // (An icon that `icon-text-fit` stretches around text is found on the box that placement made on the ground (#2505): its size is not the size of the image. #3036.)
        if (!img || L.p.iconFit.eval(z, f) !== 'none') { if (hits(t, box)) return true; continue; }
        const depth = tr.pitch || tr.globeness ? tr.projectTile({z: 0, x: 0, y: 0, w: 0, key: ''}, t.m[0] * EXTENT, t.m[1] * EXTENT)[2] : 0;
        const [x0, y0, x1, y1] = groundIconBox.call(this, L, f, img.width / img.pixelRatio, img.height / img.pixelRatio, L.p.iconRotate.eval(z, f) * Math.PI / 180, t.m[0], t.m[1], depth, L.p.textAlign.eval(z, f) === 'map'), [mx, my] = this.iconMove(L, t.m[0], t.m[1], t.x, t.y);
        if (touches([x0 + mx, y0 + my, x1 + mx, y1 + my], box)) return true;
    }
    if (own.length) return false;
    const points = g?.type === 'Point' ? [g.coordinates as number[]] : g?.type === 'MultiPoint' ? g.coordinates as number[][] : null;
    // (A `{name}` token of the text is replaced as the tiles replace it, so that the text is the one that is drawn: a name that
    // every object has, such as `constructor`, is a property only when the feature has it. #4268. A text of only whitespace is no text,
    // as in the tiles, which can draw its icon apart from the labels: #6065.)
    const field = textOf(L.p.field.eval(z, f), where), text = (L.p.field.tokens ? field.replace(/\{([^}]+)\}/g, (_, k) => textOf(ownProperty(f.properties, k), where, true)) : field).trim();
    const name = pickImage(textOf(L.p.icon.eval(z, f), where, true), n => imageNamed.call(this, n.split(VARIANT)[0])).split(VARIANT)[0];
    const image = imageNamed.call(this, (L.p.icon.tokens ? name.replace(/\{([^}]+)\}/g, (_, k) => textOf(ownProperty(f.properties, k), where, true)) : name).trim());
    // (A line or a polygon with an icon and no text is found only on its shown labels, as in MapLibre GL JS: its icon is always
    // placed among the labels (see `batchedIcon`). #2243, #3509.)
    if (!points) return !!g && !!text && labelInPolygon.call(this, g, box, shown, text.toLowerCase().replace(/\s/g, ''));
    // (A label that collision hid is not found, as in MapLibre GL JS: #1968, #2181.)
    if (!image && !text) return false;
    if (text || overlaps(L.p.iconOverlapMode.eval(z, f), L.p.iconOverlap.eval(z, f)) !== 1) return false;
    const turn = L.p.iconRotate.eval(z, f) * Math.PI / 180;
    return points.some(([lng, lat]) => {
        // (An icon behind the horizon of the globe is not drawn, and MapLibre GL JS does not place it: #5279.)
        if (tr.globeness && tr.globe!.hidden(tr, tr.proj.x(lng, lat), tr.proj.y(lng, lat))) return false;
        const [x, y] = tr.project(lng, lat);
        // (On a tilted map or the globe a near icon is larger and a far icon is smaller, as it is drawn.)
        const depth = tr.pitch || tr.globeness ? tr.projectTile({z: 0, x: 0, y: 0, w: 0, key: ''}, tr.proj.x(lng, lat) * EXTENT, tr.proj.y(lng, lat) * EXTENT)[2] : 0;
        // (`iconMove` takes the `icon-translate` of this layer, so the icon is found where it is drawn. MapLibre GL JS takes that of the
        // lowest layer with the same layout, and finds the icon of another layer beside its picture: our result stays, #5712.)
        const pitch = L.p.textPitch.eval(z, f), align = L.p.textAlign.eval(z, f);
        if (pitch === 'map' || pitch !== 'viewport' && align === 'map') {
            const [x0, y0, x1, y1] = groundIconBox.call(this, L, f, image.width / image.pixelRatio, image.height / image.pixelRatio, turn, tr.proj.x(lng, lat), tr.proj.y(lng, lat), depth, align === 'map'), [mx, my] = this.iconMove(L, tr.proj.x(lng, lat), tr.proj.y(lng, lat), x, y);
            return touches([x0 + mx, y0 + my, x1 + mx, y1 + my], box);
        }
        // (The box has the perspective ratio also for a layer with `icon-offset`, whose icon is drawn without it, as the
        // collision box of MapLibre GL JS has: see `CompiledLayer.fixedSize` (#2168).)
        const k = depth > 0 ? Math.min(4, 0.5 + 0.5 * tr.cameraDistance / depth) : 1, size = L.p.iconSize.eval(z, f) * k * tr.symbolScale;
        // (An icon is found on its collision box, with `icon-padding` times the ratio, as in MapLibre GL JS.)
        const [x0, y0, x1, y1] = this.iconBox(L, image.width / image.pixelRatio, image.height / image.pixelRatio, size, turn, padBy(L.p.iconPadding.eval(z, f), k), f, this.iconMove(L, tr.proj.x(lng, lat), tr.proj.y(lng, lat), x, y), tr, eastAngle(tr, {z: Math.floor(z), x: 0, y: 0, w: 0, key: ''}, tr.proj.x(lng, lat) * EXTENT * 2 ** Math.floor(z), tr.proj.y(lng, lat) * EXTENT * 2 ** Math.floor(z)));
        return touches([x + x0, y + y0, x + x1, y + y1], box);
    });
}

/**
 * The box on the screen of the icon of a symbol layer at a point whose `text-pitch-alignment` is `map`, as in MapLibre
 * GL JS (`_projectCollisionBox`): the box of the icon, with `icon-rotate` and `icon-padding`, lies on the ground at the
 * point (mx, my) in Mercator, at the distance `depth` from the camera, and the corners and the middles of its sides are
 * projected each on its own. The box turns with the map when `text-rotation-alignment` is `map` (`turns`), and is
 * upright on the screen otherwise. Its size on the ground is as in `flatSize`. Left, top, right and bottom in pixels.
 */
function groundIconBox(this: any, L: CompiledLayer, f: Feature, w: number, h: number, turn: number, mx: number, my: number, depth: number, turns: boolean): number[] {
    const tr = this.tr, z = tr.zoom, size = L.p.iconSize.eval(z, f) * tr.symbolScale, anchor = L.p.iconAnchor.eval(z, f) as string, offset = L.p.iconOffset.eval(z, f) as number[];
    const ox = (offset[0] + (anchor.includes('left') ? 0.5 : anchor.includes('right') ? -0.5 : 0) * w) * size, oy = (offset[1] + (anchor.includes('top') ? 0.5 : anchor.includes('bottom') ? -0.5 : 0) * h) * size;
    const [l, t, r, b] = boxAround(ox * Math.cos(turn) - oy * Math.sin(turn), ox * Math.sin(turn) + oy * Math.cos(turn), w * size, h * size, turn, L.p.iconPadding.eval(z, f));
    // (A pixel on the ground is longer on the globe away from the center, as in `groundFrame` of placement.ts.)
    const k = flatSize(tr, depth) / tr.worldSize * (1 + tr.globeness * (Math.cosh(Math.PI * (1 - 2 * my)) * Math.cos(Math.min(Math.abs(tr.scaleLat()), 85.051129) * Math.PI / 180) - 1));
    // (In a flat projection the box keeps its shape on the plane, as the icon does: see `groundSteps`.)
    const a = turns ? 0 : tr.turn * Math.PI / 180, [ux, uy, vx, vy] = groundSteps(stretchAt(tr, mx, my), Math.cos(a), Math.sin(a)).map(v => v * k), out = [Infinity, Infinity, -Infinity, -Infinity];
    for (const u of [l, (l + r) / 2, r]) for (const v of [t, (t + b) / 2, b]) {
        const [px, py] = tr.projectTile({z: 0, x: 0, y: 0, w: 0, key: ''}, (mx + u * ux + v * vx) * EXTENT, (my + u * uy + v * vy) * EXTENT);
        out[0] = Math.min(out[0], px); out[1] = Math.min(out[1], py); out[2] = Math.max(out[2], px); out[3] = Math.max(out[3], py);
    }
    return out;
}

/**
 * Whether a shown label at a point, whose text without case and spaces is `field`, lies in the polygon `g` (a feature
 * that a question found) and has its box in the rectangle `box`. The point is tested on the screen, with the even-odd
 * rule over all rings.
 */
function labelInPolygon(this: any, g: NonNullable<QueriedFeature['geometry']>, box: number[], texts: {x: number; y: number; box: number[]; line?: boolean; text?: string}[], field: string): boolean {
    const polygons = (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []) as number[][][][];
    const hit = texts.filter(t => !t.line && t.text?.toLowerCase().replace(/\s/g, '') === field && touches(t.box, box));
    if (!hit.length || !polygons.length) return false;
    return polygons.some(rings => {
        const screen = rings.map(ring => ring.map(([lng, lat]) => this.tr.project(lng, lat)));
        return hit.some(t => {
            let inside = false;
            for (const ring of screen) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
                const [ax, ay] = ring[i], [bx, by] = ring[j];
                if ((ay > t.y) !== (by > t.y) && t.x < ax + (bx - ax) * (t.y - ay) / (by - ay)) inside = !inside;
            }
            return inside;
        });
    });
}

/**
 * The rectangle of the screen that has the point of each feature whose icon in the symbol layer can touch the rectangle `box`
 * of a question: a question asks the tiles with it, and tests each feature that comes back with its own icon. It is at
 * least `least` pixels larger than `box` on each side.
 *
 * The largest icon that the tiles of the layer use now gives the reach. On a tilted map or the globe an icon near the
 * camera is up to four times larger, and one near the horizon is smaller. The reach on each side of `box` is therefore
 * the one of the nearest ground on that side, and not one reach for the whole view, which had most of the tiles of the view in
 * it for a point in the middle of the screen (#5735).
 */
export function iconReach(this: any, L: CompiledLayer, box: number[], least: number): number[] {
    const tr = this.tr, z = tr.zoom, p = L.p;
    // (The size of the icons is kept while the tiles, the images and the zoom are the same: a question comes with each move of the pointer.)
    const at = `${this.tilesVersion}|${this.tiles.size}|${this.styleVersion}|${this.iconsRev}|${z}|${tr.symbolScale}`;
    let kept: {at: string; /** The distance to the farthest corner of an icon, in each direction: an icon can turn with the map. */ far: number} = this.reaches.get(L.id);
    if (kept?.at !== at) {
        const names = new Set<string>();
        // (`icon-padding` is taken as its largest side on every side. `off`: the longest `icon-offset` of a label.)
        let size = p.iconSize.dd ? 0 : p.iconSize.eval(z), pad = p.iconPadding.dd ? 0 : Math.max(...p.iconPadding.eval(z)), off = 0, w = 0, h = 0;
        for (const [key, t] of this.tiles) {
            if (!t.gl || !key.startsWith(L.source + '|')) continue;
            const b = t.gl.icons?.[L.id]?.src;
            if (b) { for (const name of b.names) names.add(name); if (b.size) for (const s of b.size) if (s > size) size = s; }
            for (const {icon} of t.gl.labels[L.id] ?? []) if (icon) { names.add(icon.name); size = Math.max(size, icon.size, icon.size1); pad = Math.max(pad, ...icon.padding); off = Math.max(off, Math.hypot(...icon.offset as [number, number])); }
        }
        size *= tr.symbolScale;
        for (const name of names) { const m = imageNamed.call(this, name); if (m) { w = Math.max(w, m.width / m.pixelRatio); h = Math.max(h, m.height / m.pixelRatio); } }
        const b = this.iconBox(L, w, h, size, p.iconRotate.dd ? 0 : p.iconRotate.eval(z) * Math.PI / 180, pad, undefined, [0, 0], tr, 0);
        // (An anchor, an offset or a turn that comes from the data is not in that box.)
        const far = Math.hypot(Math.max(b[2], -b[0]), Math.max(b[3], -b[1])) + (p.iconAnchor.dd || p.iconOffset.dd || p.iconRotate.dd ? (Math.hypot(w, h) + off) * size : 0);
        this.reaches.set(L.id, kept = {at, far});
    }
    const {far} = kept, {cp, sp, d, ppm, ws} = tr.terms;
    // (`icon-translate` moves an icon along Mercator, and on the globe such a step is longest at the equator, which is 4.01e7 meters long.)
    // (It is not kept: it changes in a transition, #5989.)
    const move = Math.hypot(...p.iconTranslate.eval(z) as [number, number]) * (tr.globeness ? 4.01e7 * ppm / ws : 1);
    // (The height of the camera above the highest ground in view. The perspective of flat ground at that height is the
    // largest one along a line of sight: other ground and the sphere of the globe are behind it.)
    const high = Math.max(1e-6, d * cp - ((tr.groundRange?.[1] ?? tr.ground) - tr.elevation) * ppm);
    // (How much deeper in the view a step along the ground can go: not at all on a flat map without pitch.)
    const lean = (tr.globeness || tr.heightAt ? 1 : sp) / d;
    // Each side takes the largest perspective in the part of `out` on its side of `box`, which is at a corner of that part.
    // With a smaller `out` the parts are smaller, so a few rounds come near the smallest rectangle.
    let out = [-1e9, -1e9, 1e9, 1e9];
    for (let n = 0; n < 5; n++) out = box.map((side, i) => {
        const part = [...out];
        part[(i + 2) % 4] = side;
        let p = 0, away = 1;
        for (let c = 0; c < 4; c++) {
            const [sx, sy] = tr.rolled(part[c & 2] - tr.cx, part[c % 2 * 2 + 1] - tr.cy, true);
            p = Math.max(p, (d * cp + sy * sp) / high); away = Math.max(away, 1 + Math.hypot(sx, sy) * lean);
        }
        // (An icon that lies on the ground, and a move by `icon-translate`, also grow toward the camera and away from the center of
        // the view. An upright icon grows less. Without pitch an icon has its own size at each height of the ground.)
        const g = move * p + far * (tr.pitch ? 0.5 + 0.5 * p : Math.max(1, p)), r = Math.min(12 * (far + move), g * away / Math.max(0, 1 - g * lean));
        return side + (i < 2 ? -1 : 1) * Math.max(least, r);
    });
    return out;
}
