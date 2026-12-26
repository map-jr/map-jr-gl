// The layers of the type "custom" of the entry `@map-jr/map-jr-gl/maplibre-compat` (`CustomLayerInterface` of
// MapLibre GL JS), and the images that draw themselves with WebGL (`StyleImageWebGLData`). The compat map loads this
// file with its first custom layer or such image, after it has moved to the main-thread renderer, because the code of
// the user draws into the WebGL context of the map.
import {clamp, mercX, mercY, EARTH_CIRCUMFERENCE as EARTH, type TileID} from '../geo/geo.ts';
import {type EngineTransform as Transform} from '../geo/engine-transform.ts';
import type {GLRenderer, Scene} from '../engine/gl.ts';
import type {Map} from './compat-map.ts';
import type {CustomLayerInterface, CustomRenderMethodInput, ProjectionData, StyleImageInterface, StyleImageWebGLData, TerrainHeightMapTarget} from './compat-types.ts';

/** The units of a tile in MapLibre GL JS (`getProjectionData`) for each unit of a tile here (`tileMatrix4`). */
const UNIT = 4096 / 8192;
// The prelude of MapLibre GL JS for the Mercator projection has these functions under these names; the code is new.
// (Strings and not a template: scripts/private-names.mjs reads the words of a template as names.)
const PRELUDE = 'const float PI = 3.141592653589793;\n' +
    'uniform mat4 u_projection_matrix;\n' +
    'float projectLineThickness(float tileY) { return 1.0; }\n' +
    'float projectCircleRadius(float tileY) { return 1.0; }\n' +
    'vec4 projectTileWithElevation(vec2 p, float elevation) { return u_projection_matrix * vec4(p, elevation, 1.0); }\n' +
    'vec4 projectTileFor3D(vec2 p, float elevation) { return projectTileWithElevation(p, elevation); }\n' +
    'vec4 projectTile(vec2 p) { return projectTileWithElevation(p, 0.0); }\n' +
    'vec4 projectTile(vec2 p, vec2 rawPos) { return projectTileWithElevation(p, 0.0); }\n';
// The prelude for the globe: the functions and uniforms of `_projection_globe.vertex.glsl` of MapLibre GL JS 6.23
// (BSD-3-Clause), translated closely and shortened (no antimeridian varying, no animation of the poles).
// `u_projection_tile_origin` (see `tileRelative`) makes the positions relative to a point of the tile: sin and exp of the
// absolute coordinates in 32 bits are many pixels off from zoom 10 (#5314). It is zero when a layer does not set it.
const GLOBE = 'const float PI = 3.141592653589793;\n' +
    'uniform mat4 u_projection_matrix;\n' +
    '#define GLOBE_RADIUS 6371008.8\n' +
    'uniform highp vec4 u_projection_tile_mercator_coords;\n' +
    'uniform highp vec4 u_projection_clipping_plane;\n' +
    'uniform highp vec4 u_projection_tile_origin;\n' +
    'uniform highp vec2 u_projection_tile_origin_position;\n' +
    'uniform highp float u_projection_transition;\n' +
    'uniform mat4 u_projection_fallback_matrix;\n' +
    'float circumferenceRatioAtTileY(float tileY) { float e = exp(PI - (u_projection_tile_mercator_coords.y + u_projection_tile_mercator_coords.w * tileY) * 2.0 * PI); return 2.0 * e / (e * e + 1.0); }\n' +
    'float projectLineThickness(float tileY) { return mix(1.0, 1.0 / circumferenceRatioAtTileY(tileY), min(u_projection_transition, 1.0)); }\n' +
    'vec3 projectToSphere(vec2 p, vec2 rawPos) {\n' +
    '  vec2 m = u_projection_tile_mercator_coords.xy + u_projection_tile_mercator_coords.zw * p;\n' +
    '  float a = m.x * 2.0 * PI + PI, e = exp(PI - m.y * 2.0 * PI), c = 2.0 * e / (e * e + 1.0);\n' +
    '  if (rawPos.y < -32767.5) return vec3(0.0, 1.0, 0.0);\n' +
    '  if (rawPos.y > 32766.5) return vec3(0.0, -1.0, 0.0);\n' +
    '  return vec3(sin(a) * c, (e * e - 1.0) / (e * e + 1.0), cos(a) * c);\n' +
    '}\n' +
    'vec3 projectToSphere(vec2 p) { return projectToSphere(p, vec2(0.0)); }\n' +
    // (Series for small angles, because sin and exp of a GPU are not precise enough.)
    'float globeSinSmall(float x) { float q = x * x; return x * (1.0 - q / 6.0 * (1.0 - q / 20.0 * (1.0 - q / 42.0 * (1.0 - q / 72.0 * (1.0 - q / 110.0 * (1.0 - q / 156.0)))))); }\n' +
    'float globeExpm1Small(float x) { return abs(x) >= 0.5 ? exp(x) - 1.0 : x * (1.0 + x / 2.0 * (1.0 + x / 3.0 * (1.0 + x / 4.0 * (1.0 + x / 5.0 * (1.0 + x / 6.0 * (1.0 + x / 7.0 * (1.0 + x / 8.0))))))); }\n' +
    'vec3 globeTileOrigin() {\n' +
    '  vec4 o = u_projection_tile_origin;\n' +
    '  return o.w < 0.5 ? vec3(0.0) : vec3(o.x * 2.0 * o.z, o.z * o.z - 1.0, o.y * 2.0 * o.z) / (o.z * o.z + 1.0);\n' +
    '}\n' +
    // The point on the sphere from the origin of the tile. Each term has a small factor near the origin.
    'vec3 projectToSphereOffset(vec2 p, vec2 rawPos) {\n' +
    '  vec4 o = u_projection_tile_origin;\n' +
    '  vec2 a = u_projection_tile_mercator_coords.zw * (p - u_projection_tile_origin_position) * (PI * 2.0);\n' +
    '  if (o.w < 0.5 || max(abs(a.x), abs(a.y)) > PI * 0.5 || rawPos.y < -32767.5 || rawPos.y > 32766.5) return projectToSphere(p, rawPos) - globeTileOrigin();\n' +
    '  float e = globeExpm1Small(-a.y), t = o.z + o.z * e, k = o.z * o.z + 1.0, d = (t * t + 1.0) * k;\n' +
    '  float dc = 2.0 * o.z * e * (1.0 - t * o.z) / d, c = 2.0 * o.z / k + dc;\n' +
    '  float s = globeSinSmall(a.x), h = globeSinSmall(a.x * 0.5), n = -2.0 * h * h;\n' +
    '  return vec3(o.x * dc + (o.x * n + o.y * s) * c, 2.0 * o.z * o.z * e * (2.0 + e) / d, o.y * dc + (o.y * n - o.x * s) * c);\n' +
    '}\n' +
    'vec3 projectToSphereOffset(vec2 p) { return projectToSphereOffset(p, vec2(0.0)); }\n' +
    'float globeComputeClippingZ(vec3 s) { return 1.0 - min(dot(s, u_projection_clipping_plane.xyz) + u_projection_clipping_plane.w, 0.5); }\n' +
    'vec3 globeElevated(vec3 s, float elevation) { return s * (1.0 + elevation / GLOBE_RADIUS) + globeTileOrigin() * (elevation / GLOBE_RADIUS); }\n' +
    'vec4 interpolateProjection(vec2 p, vec3 s, float elevation) {\n' +
    '  vec3 e = globeElevated(s, elevation);\n' +
    '  vec4 g = u_projection_matrix * vec4(e, 1.0);\n' +
    '  g.z = globeComputeClippingZ(e) * g.w;\n' +
    '  if (u_projection_transition > 0.999) return g;\n' +
    '  vec4 f = u_projection_fallback_matrix * vec4(p, elevation, 1.0), r = g;\n' +
    '  r.z = g.z * clamp((u_projection_transition - 0.2) / 0.8, 0.0, 1.0);\n' +
    '  r.xyw = mix(f.xyw, g.xyw, u_projection_transition);\n' +
    '  return r;\n' +
    '}\n' +
    'vec4 interpolateProjectionFor3D(vec2 p, vec3 s, float elevation) {\n' +
    '  vec4 g = u_projection_matrix * vec4(globeElevated(s, elevation), 1.0);\n' +
    '  if (u_projection_transition > 0.999) return g;\n' +
    '  return mix(u_projection_fallback_matrix * vec4(p, elevation, 1.0), g, u_projection_transition);\n' +
    '}\n' +
    'vec4 projectTile(vec2 p) { return interpolateProjection(p, projectToSphereOffset(p), 0.0); }\n' +
    'vec4 projectTile(vec2 p, vec2 rawPos) { return interpolateProjection(p, projectToSphereOffset(p, rawPos), 0.0); }\n' +
    'vec4 projectTileWithElevation(vec2 p, float elevation) { return interpolateProjection(p, projectToSphereOffset(p), elevation); }\n' +
    'vec4 projectTileFor3D(vec2 p, float elevation) { return interpolateProjectionFor3D(p, projectToSphereOffset(p, p), elevation); }\n';

// The prelude for a flat projection (`equal-earth`, `equirectangular`, `addProjection` with `glsl`): the same names and
// uniforms as the globe prelude, on the plane. `projectToSphere` gives the point of the plane (x and y in radii of the
// sphere, and in z the longitude from the central meridian in half turns, which the clip space cuts at the opposite
// meridian). The central meridian in radians is `u_projection_clipping_plane.x`. `flatCode` is the GLSL of the projection.
const flatPrelude = (flatCode: string) => 'const float PI = 3.141592653589793;\n' +
    'uniform mat4 u_projection_matrix;\n' +
    '#define GLOBE_RADIUS 6371008.8\n' +
    'uniform highp vec4 u_projection_tile_mercator_coords;\n' +
    'uniform highp vec4 u_projection_clipping_plane;\n' +
    'uniform highp float u_projection_transition;\n' +
    'uniform mat4 u_projection_fallback_matrix;\n' + flatCode +
    'float projectLineThickness(float tileY) { return 1.0; }\n' +
    'float projectCircleRadius(float tileY) { return 1.0; }\n' +
    'vec3 projectToSphere(vec2 p, vec2 rawPos) {\n' +
    '  vec2 m = u_projection_tile_mercator_coords.xy + u_projection_tile_mercator_coords.zw * p;\n' +
    '  float l = (m.x - 0.5) * 2.0 * PI - u_projection_clipping_plane.x;\n' +
    '  float q = rawPos.y < -32767.5 ? PI / 2.0 : rawPos.y > 32766.5 ? -PI / 2.0 : atan(sinh(PI * (1.0 - 2.0 * m.y)));\n' +
    '  return vec3(flatOf(l, q), l / PI);\n' +
    '}\n' +
    'vec3 projectToSphere(vec2 p) { return projectToSphere(p, vec2(0.0)); }\n' +
    'vec4 interpolateProjection(vec2 p, vec3 s, float elevation) {\n' +
    '  vec4 g = u_projection_matrix * vec4(s.xy, elevation / GLOBE_RADIUS, 1.0);\n' +
    '  vec4 r = mix(u_projection_fallback_matrix * vec4(p, elevation, 1.0), g, u_projection_transition);\n' +
    '  r.z = s.z * r.w;\n' +
    '  return r;\n' +
    '}\n' +
    'vec4 interpolateProjectionFor3D(vec2 p, vec3 s, float elevation) {\n' +
    '  vec4 g = u_projection_matrix * vec4(s.xy, elevation / GLOBE_RADIUS, 1.0);\n' +
    '  return mix(u_projection_fallback_matrix * vec4(p, elevation, 1.0), g, u_projection_transition);\n' +
    '}\n' +
    'vec4 projectTile(vec2 p) { return interpolateProjection(p, projectToSphere(p), 0.0); }\n' +
    'vec4 projectTile(vec2 p, vec2 rawPos) { return interpolateProjection(p, projectToSphere(p, rawPos), 0.0); }\n' +
    'vec4 projectTileWithElevation(vec2 p, float elevation) { return interpolateProjection(p, projectToSphere(p), elevation); }\n' +
    'vec4 projectTileFor3D(vec2 p, float elevation) { return interpolateProjectionFor3D(p, projectToSphere(p, p), elevation); }\n';

/** a × b of two column-major 4×4 matrices, in 64 bits. */
function multiply(a: ArrayLike<number>, b: ArrayLike<number>) {
    const m = new Float64Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) m[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return m;
}
const scale = (x: number, y: number, z: number) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
/** The origin of a matrix that starts from the center of the globe, and of the Mercator matrices (new arrays: the layer can write into them). */
const fromCenter = (): Pick<ProjectionData, 'tileOrigin' | 'tileOriginPosition'> => ({tileOrigin: [0, 0, 0, 0], tileOriginPosition: [0, 0]});
const projection = (mainMatrix: Float32Array | Float64Array, tileMercatorCoords: ProjectionData['tileMercatorCoords']): ProjectionData =>
    ({mainMatrix, fallbackMatrix: mainMatrix, tileMercatorCoords, clippingPlane: [0, 0, 0, 0], ...fromCenter(), projectionTransition: 0, clipAntimeridian: false});

/**
 * The matrix `m` and the plane of the horizon of the globe, moved in 64 bits to the point of the tile `c` that is nearest
 * to the map center, on a whole tile unit, as `getTileRelativeMatrix` of MapLibre GL JS 6.23 does. `tileOrigin` has the
 * sine and the cosine of the longitude of that point, tan(45° + half its latitude) and 1. The plane is scaled to give 1 on
 * the ground below the camera: in radii it is less than a millionth there at a high zoom, which 32 bits lose.
 */
function tileRelative(tr: Transform, m: Float64Array, plane: number[], c: {z: number; x: number; y: number}): Partial<ProjectionData> {
    const n = 2 ** c.z, dx = mercX(tr.lng) * n - c.x, place = (v: number) => Math.round(clamp(v, 0, 1) * 8192);
    const x = place(dx - n * Math.round((dx - 0.5) / n)), y = place(mercY(tr.lat) * n - c.y);
    const o = tr.globe!.sphere((c.x + x / 8192) / n, (c.y + y / 8192) / n), cos = Math.hypot(o[0], o[2]), below = 1 + plane[3];
    return {
        mainMatrix: Float32Array.from(multiply(m, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...o, 1])),
        clippingPlane: [plane[0] / below, plane[1] / below, plane[2] / below, (plane[3] + plane[0] * o[0] + plane[1] * o[1] + plane[2] * o[2]) / below],
        tileOrigin: [o[0] / cos, o[2] / cos, (1 + o[1]) / cos, 1], tileOriginPosition: [x, y],
    };
}

/**
 * What `render` gets, from the transform of the frame. `mainMatrix` is the matrix of the tile under the map center at
 * the zoom below (whose values are small, so they are exact in 32 bits), times the step from Mercator coordinates to
 * the units of that tile in 64 bits: a model the size of a building does not shake at a high zoom.
 */
function inputs(tr: Transform, globeness: number): CustomRenderMethodInput {
    const z = Math.max(0, Math.floor(tr.zoom)), n = 2 ** z, ws = tr.worldSize, metres = EARTH * Math.cos(tr.lat * Math.PI / 180);
    const x = Math.min(n - 1, Math.floor(mercX(tr.lng) * n)), y = Math.min(n - 1, Math.floor(mercY(tr.lat) * n)), k = n * 4096;
    const tile = tr.tileMatrix4({z, x, y, w: 0, key: ''});
    // (x and y: Mercator to tile units; z: Mercator units to meters, as MapLibre GL JS reckons them at the map center.)
    const main = multiply(tile, [k, 0, 0, 0, 0, k, 0, 0, 0, 0, metres, 0, -x * 4096, -y * 4096, 0, 1]);
    // The depth runs from -1 to 1 between the near and the far plane: Z = A·W + B. (Read from the tile matrix, whose
    // translation is small: in `main` it is large, and the rounding of its 32-bit values would show.)
    const A = tile[10] / tile[11], B = tile[14] - A * tile[15], near = -B / (1 + A), far = B / (1 - A), f = 1 / Math.tan(tr.fov / 2);
    const perspective = (near: number, far: number) => Float64Array.from([f * tr.height / tr.width, 0, 0, 0, 0, f, 0, 0, (tr.width - 2 * tr.cx) / tr.width, (2 * tr.cy - tr.height) / tr.height, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
    const tileMatrix = (c: {z: number; x: number; y: number}, wrap?: number) => Float32Array.from(multiply(tr.tileMatrix4({z: c.z, x: c.x, y: c.y, w: wrap ?? 0, key: ''}), scale(UNIT, UNIT, 1)));
    const mercatorCoords = (c: {z: number; x: number; y: number}): ProjectionData['tileMercatorCoords'] => { const n = 2 ** c.z; return [c.x / n, c.y / n, 1 / n / 8192, 1 / n / 8192]; };
    if (globeness > 0 && tr.globe) {
        // On the globe (also while it turns into Mercator) MapLibre GL JS gives the matrix from the unit sphere to clip
        // space, the plane of the horizon, and the globeness; the Mercator matrices are the fallback. The depth is that
        // of the fill-extrusion layers on the globe (toClip3D in gl.ts), so that a '3d' layer and the buildings below it
        // hide each other: z = w - `near` of GlobeFrame. That is a projection with no far plane whose near plane is half
        // that distance (#1431). `farZ` is a finite number, which deck.gl needs, and so far away that a layer that builds its
        // matrix from the two numbers gets the same depth, to less than a step of a depth buffer of 24 bits (#5391). The far
        // plane of MapLibre GL JS goes with its own near plane: with this one it would put the layer behind the buildings.
        const g = tr.globe.frame(tr), m = Float64Array.from(g.m), k = g.near, gNear = k / 2, gFar = gNear * 2 ** 25;
        // (The Mercator matrices get that depth too: the prelude mixes them with `m` during the change.)
        const deep = <T extends Float32Array | Float64Array>(m: T) => { for (let c = 0; c < 4; c++) m[c * 4 + 2] = m[c * 4 + 3] - (c === 3 ? k : 0); return m; };
        deep(m);
        // (In a flat projection `clippingPlane` has the central meridian in radians, and the prelude is that of the plane.)
        const flatCode = tr.flat ? tr.globe.FLAT_GLSL : undefined;
        const m32 = Float32Array.from(m), plane = (flatCode ? [g.horizon[0], 0, 0, 0] : [...g.horizon]) as ProjectionData['clippingPlane'];
        const data = (fallbackMatrix: Float32Array | Float64Array, tileMercatorCoords: ProjectionData['tileMercatorCoords'], projectionTransition: number, clipAntimeridian: boolean): ProjectionData =>
            ({mainMatrix: m32, fallbackMatrix, tileMercatorCoords, clippingPlane: plane, ...fromCenter(), projectionTransition, clipAntimeridian});
        return {
            nearZ: gNear, farZ: gFar, fov: tr.fov, modelViewProjectionMatrix: m, projectionMatrix: perspective(gNear, gFar),
            shaderData: {variantName: 'globe', vertexShaderPrelude: flatCode ? flatPrelude(flatCode) : GLOBE, define: '#define GLOBE'},
            defaultProjectionData: data(deep(main), [0, 0, 1, 1], globeness, true),
            getProjectionData: ({tileID: {canonical: c, wrap}, applyGlobeMatrix}) => ({
                ...data(deep(tileMatrix(c, wrap)), mercatorCoords(c), applyGlobeMatrix ? globeness : 0, c.z === 0),
                // (As in MapLibre GL JS: not on the `globe`, which turns into Mercator at zoom 12, and not in `defaultProjectionData`.)
                ...applyGlobeMatrix && !flatCode && tr.zoom >= 10 && !(tr.globeStops!.length > 2) && tileRelative(tr, m, plane, c),
            }),
        };
    }
    return {
        nearZ: near, farZ: far, fov: tr.fov,
        modelViewProjectionMatrix: multiply(main, scale(1 / ws, 1 / ws, 1 / metres)),
        // (The padding moves the center of the perspective, as `m[8]` and `m[9]` do in MapLibre GL JS.)
        projectionMatrix: perspective(near, far),
        shaderData: {variantName: 'mercator', vertexShaderPrelude: PRELUDE, define: '#define PROJECTION_MERCATOR'},
        defaultProjectionData: projection(main, [0, 0, 1, 1]),
        getProjectionData: ({tileID: {canonical: c, wrap}}) => projection(tileMatrix(c, wrap), mercatorCoords(c)),
    };
}

/**
 * Sets the GL state that the renderer relies on (gl.ts), with `UNPACK_ALIGNMENT` set to `align`. Before the code of a
 * custom layer it also gives the defaults that MapLibre GL JS gives (`setCustomLayerDefaults`): no vertex array,
 * `TEXTURE0`, no culling, an alignment of 4, and images that are not flipped and not premultiplied.
 */
function base(gl: WebGL2RenderingContext, align: number) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.bindVertexArray(null);
    gl.useProgram(null);
    for (const cap of [gl.DEPTH_TEST, gl.STENCIL_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.POLYGON_OFFSET_FILL, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.SAMPLE_COVERAGE, gl.RASTERIZER_DISCARD]) gl.disable(cap);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.colorMask(true, true, true, true);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);
    gl.depthRange(0, 1);
    gl.stencilMask(255);
    gl.frontFace(gl.CCW);
    gl.cullFace(gl.BACK);
    gl.clearDepth(1);
    gl.clearStencil(0);
    // (The engine reads the units 0 to 5: see TEXTURE5 in gl.ts. A depth texture with a compare mode that stays on one of them,
    // as a shadow map of three.js does, makes each draw fail whose program has a sampler for that unit, also one it does not read, #5390.)
    for (let i = 0; i < 6; i++) { gl.bindSampler(i, null); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, align);
    gl.pixelStorei(gl.PACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
    for (const name of [gl.UNPACK_ROW_LENGTH, gl.UNPACK_IMAGE_HEIGHT, gl.UNPACK_SKIP_ROWS, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_IMAGES, gl.PACK_ROW_LENGTH, gl.PACK_SKIP_ROWS, gl.PACK_SKIP_PIXELS]) gl.pixelStorei(name, 0);
}

// The program of `renderTerrainHeightMap`: a square for each ground tile at its place in the texture, whose fragments
// read the height from the elevation tile under it as the shaders of the engine do (`TERRAIN_GLSL` of gl.ts, whose
// names the build shortens). `t` is the place of the tile (x, y, width and height, as parts of the texture), `r` the
// part of the elevation image (`DemRef.rect`), `k` its unpacking and `e` the exaggeration. (Written without spaces:
// the build does not minify the GLSL of this file.)
const HEIGHT_VS = '#version 300 es\nuniform vec4 t;out vec2 v;' +
    'void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1);vec2 p=t.xy+v*t.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);}';
const HEIGHT_FS = '#version 300 es\nprecision highp float;uniform highp sampler2D d;uniform vec4 r,k;uniform float e;in vec2 v;out vec4 o;' +
    'float h(ivec2 p){return dot(texelFetch(d,clamp(p,ivec2(0),ivec2(int(r.w)+3)),0).rgb*255.,k.rgb)-k.a;}' +
    'void main(){vec2 p=(r.xy+v*r.z)*r.w+1.5,f=fract(p);ivec2 i=ivec2(floor(p)),x=ivec2(1,0),y=ivec2(0,1);' +
    'o=vec4(mix(mix(h(i),h(i+x),f.x),mix(h(i+y),h(i+x+y),f.x),f.y)*e,0,0,1);}';
type HeightMapGL = {gl?: WebGL2RenderingContext; p?: WebGLProgram; f?: WebGLFramebuffer | null; a?: WebGLVertexArrayObject | null};

/**
 * Draws the heights of the ground tiles of the frame into the texture of a custom layer, as `drawTerrainHeightMap` of
 * MapLibre GL JS 6.21 does for `renderTerrainHeightMap`: red is the height in meters with the exaggeration, alpha is 1
 * where a tile has heights, and the first row is the south edge of `bounds`. `made` keeps the program, the framebuffer
 * and the vertex array of one context.
 */
function heightMap(gl: WebGL2RenderingContext, s: Scene, target: TerrainHeightMapTarget, made: HeightMapGL) {
    if (made.gl !== gl) {
        const p = gl.createProgram()!;
        for (const [type, source] of [[gl.VERTEX_SHADER, HEIGHT_VS], [gl.FRAGMENT_SHADER, HEIGHT_FS]] as const) { const sh = gl.createShader(type)!; gl.shaderSource(sh, source); gl.compileShader(sh); gl.attachShader(p, sh); }
        gl.linkProgram(p);
        Object.assign(made, {gl, p, f: gl.createFramebuffer(), a: gl.createVertexArray()});
    }
    const p = made.p!, [x0, y0, x1, y1] = target.bounds, at = (name: string) => gl.getUniformLocation(p, name);
    base(gl, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, made.f!);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
    gl.viewport(0, 0, target.width, target.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.useProgram(p);
    gl.bindVertexArray(made.a!);
    gl.uniform1i(at('d'), 0);
    gl.uniform1f(at('e'), s.terrain!.exaggeration);
    for (const {id, dem} of s.terrain!.tiles) {
        if (!dem) continue;
        const n = 2 ** -id.z;
        gl.uniform4f(at('t'), (id.x * n + id.w - x0) / (x1 - x0), (id.y * n - y0) / (y1 - y0), n / (x1 - x0), n / (y1 - y0));
        gl.uniform4fv(at('r'), dem.rect);
        gl.uniform4fv(at('k'), dem.unpack);
        gl.bindTexture(gl.TEXTURE_2D, dem.tex);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
    base(gl, 4);
}

/**
 * Starts the custom layers of one map. `connect` gives the engine the function that draws them and answers with the
 * WebGL context; it is called again after the map has restored a lost context.
 */
export function customLayers(map: Map, connect: (draw: NonNullable<GLRenderer['custom']>) => Promise<WebGL2RenderingContext>) {
    let gl: WebGL2RenderingContext | undefined, removed = false, added = new globalThis.Map<string, CustomLayerInterface>();
    let scene: Scene | undefined, args: CustomRenderMethodInput, cleared = false;
    const made: HeightMapGL = {};
    const report = (error: unknown) => map.fire('error', {error});
    /** Calls `onAdd` for the custom layers that are new in the style, and `onRemove` for those that left it. */
    const sync = () => {
        if (!gl) return;
        const now = new globalThis.Map<string, CustomLayerInterface>();
        if (!removed) for (const id of map.getLayersOrder()) { const layer = (map.getLayer(id) as {implementation?: CustomLayerInterface} | undefined)?.implementation; if (layer) now.set(id, layer); }
        let ran = false;
        for (const [id, layer] of added) if (now.get(id) !== layer) try { ran = true; layer.onRemove?.(map, gl); } catch (error) { report(error); }
        const before = added;
        added = now;
        for (const [id, layer] of now) if (before.get(id) !== layer) try { ran = true; layer.onAdd?.(map, gl); } catch (error) { report(error); }
        // The GL state that `onAdd` and `onRemove` leave (`new THREE.WebGLRenderer` enables culling and the depth test)
        // must not reach the next frame: with 3D terrain it emptied the pictures of the ground tiles (#4151). MapLibre GL
        // JS sets its base state at the start of each frame.
        if (ran) base(gl, 1);
    };
    const draw = (id: string, s: Scene, tile?: TileID, size?: number, sphere?: () => void) => {
        const layer = added.get(id), drape = !!s.terrain && !!layer?.renderToTerrainTile;
        if (!layer || !gl || (tile && !drape)) return;
        if (tile) {
            // Into the picture of a ground tile, as `drawCustomTerrainTile` of MapLibre GL JS: with no depth and no
            // stencil test, and with the framebuffer and the viewport of the picture before and after.
            const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
            try {
                base(gl, 4);
                gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
                gl.viewport(0, 0, size!, size!);
                layer.renderToTerrainTile!(gl, {tileID: {canonical: {x: tile.x, y: tile.y, z: tile.z}, wrap: tile.w}, width: size!, height: size!});
            } catch (error) { report(error); } finally { base(gl, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, size!, size!); }
            return;
        }
        // (The layers of one frame share the values of that frame.)
        if (s !== scene) { scene = s; args = inputs(s.tr, s.globe?.t ?? 0); cleared = false; }
        try {
            base(gl, 4);
            // (With 3D terrain, `prerender` gets `renderTerrainHeightMap` and `render` does not, as in MapLibre GL JS.)
            const g = gl;
            if (layer.prerender) { layer.prerender(gl, s.terrain ? {...args, renderTerrainHeightMap: target => heightMap(g, s, target, made)} : args); base(gl, 4); }
            // (With 3D terrain, a layer that draws into the ground tiles does not draw on the screen.)
            if (drape) return;
            if (layer.renderingMode === '3d') {
                gl.enable(gl.DEPTH_TEST);
                // The depth buffer holds the depth of the 3D terrain, or of the fill-extrusion layers below this layer.
                // Otherwise it is cleared before the first 3D custom layer of the frame. On the globe without 3D terrain
                // the depth of the sphere is added then, as in MapLibre GL JS, so that the globe hides what is behind it (#3955).
                const below = s.layers.slice(0, s.layers.findIndex(L => L.id === id));
                if (!cleared && !s.terrain && !below.some(L => L.type === 'fill-extrusion' && L.visible && s.tr.zoom >= L.minzoom && s.tr.zoom < L.maxzoom)) gl.clear(gl.DEPTH_BUFFER_BIT);
                if (!cleared && !s.terrain && s.globe && !s.tr.flat && sphere) { sphere(); base(gl, 4); gl.enable(gl.DEPTH_TEST); }
                cleared = true;
            }
            layer.render(gl, args);
        } catch (error) { report(error); } finally { base(gl, 1); }
        // (A '3d' layer of this frame wrote the depth: a later fill extrusion keeps it, and the fog stays off what is nearer than the ground.)
        return cleared;
    };
    // (What the pictures of the ground tiles show of the custom layers, see `Renderer.custom`.)
    draw.revision = () => { let r = ''; for (const [id, layer] of added) if (layer.renderToTerrainTile) r += `|${id}:${layer.terrainTileRevision ?? 0}`; return r; };
    // (A map that is removed or loses its context rejects the question.) After a restored context, the layers get
    // `onAdd` again with the new context: what they made in the old one is gone.
    const start = (again?: unknown) => connect(draw).then(context => {
        gl = context;
        if (again) { for (const layer of added.values()) try { layer.onAdd?.(map, context); } catch (error) { report(error); } base(context, 1); }
        sync();
    }, () => {});
    map.on('styledataloading', sync);
    map.on('remove', () => { removed = true; sync(); });
    map.on('webglcontextrestored', start);
    start();
    /** `setStyle` with `diff: false`: the layers leave the map without `onRemove`, as in MapLibre GL JS. */
    return {forget() { added = new globalThis.Map(); }};
}

/** The context, the texture of the images, and the place of the image in it: x, y, width, height, and the entry of the engine (a new one for each `addImage`). */
type Slot = [WebGL2RenderingContext, WebGLTexture, number, number, number, number, object];
/**
 * Draws the images whose `data` has `renderWithWebGL` (#2784). `images` has the images with `render` or WebGL data of the
 * map, by name; `connect` answers with the function that gives the place of an image, again after a restored context.
 * The function that this returns runs before each frame with the names of the images in use. As in MapLibre GL JS
 * (`patchUpdatedImage`), an image draws when it has a new place, and when it is in use and `render()` returns true.
 */
export function webglImages(map: Map, images: globalThis.Map<string, StyleImageInterface>, connect: () => Promise<(name: string) => Slot | undefined>) {
    let slot: ((name: string) => Slot | undefined) | undefined;
    const drawn = new WeakMap<object, unknown[]>(), report = (error: unknown) => map.fire('error', {error});
    const each = (fn: (image: StyleImageInterface, name: string) => void) => { for (const [name, image] of images) if (typeof (image.data as StyleImageWebGLData).renderWithWebGL == 'function') try { fn(image, name); } catch (error) { report(error); } };
    const start = () => connect().then(s => { slot = s; map.triggerRepaint(); }, () => {});
    // (As in MapLibre GL JS, a lost context removes the images and the restored one adds them again; their GL objects are gone.)
    map.on('webglcontextlost', () => { slot = undefined; each(image => image.onRemove?.()); });
    map.on('webglcontextrestored', () => { each((image, name) => image.onAdd?.(map, name)); start(); });
    start();
    return (used: string[]) => each((image, name) => {
        const at = slot?.(name), changed = used.includes(name) && image.render?.();
        if (!at) return;
        const [gl, texture, x, y, width, height, entry] = at, last = drawn.get(entry);
        if (!changed && last?.[0] === texture && last[1] === x && last[2] === y) return;
        drawn.set(entry, [texture, x, y]);
        try { base(gl, 4); (image.data as StyleImageWebGLData).renderWithWebGL({gl, texture, x, y, width, height}); } finally { base(gl, 1); }
    });
}
