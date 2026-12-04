// The projections of the test page (index.html): each one is a function of the unit sphere, written twice, as a function
// of JavaScript (`f`, the converter of addProjection) and as the body of GLSL (`glsl`, the body of the function that
// addProjection takes). EXPERIMENTAL, on branch exp/interrupted-projections. The formulas follow d3-geo-projection (ISC)
// and the lobes of its interrupted projections (d3's `interrupt`), with the rotation of d3 left out.
//
// An interrupted projection takes the longitude of the place itself (`absolute: true`): its lobes stay at fixed
// longitudes while the view pans. Its converter is periodic: a copy of the world 360 degrees away is one world width
// further on in x. A projection without lobes takes the longitude from the center of the view, as the built-in ones do.

export const R = 6371008.8;
const PI = Math.PI, RAD = PI / 180, D = 180 / PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fl = n => n.toFixed(1);
// A GLSL float literal: an integral number needs its point, or the multiplication with a float does not compile.
const glslFloat = v => Number.isInteger(v) ? `${v}.0` : `${v}`;

// The Newton step of Mollweide's auxiliary angle t, as the GLSL below: 2t + sin 2t = π sin p, from t = p.
const mollTheta = p => {
    let t = p;
    for (let i = 0; i < 30; i++) {
        const d = 2 + 2 * Math.cos(2 * t);
        if (d < 1e-6) break;
        const s = (2 * t + Math.sin(2 * t) - PI * Math.sin(p)) / d;
        t -= s;
        if (Math.abs(s) < 1e-7) break;
    }
    return t;
};
const MOLL_X = 2 * Math.SQRT2 / PI, MOLL_Y = Math.SQRT2;
const GLSL_MOLL = `float t = p;
for (int i = 0; i < 30; i++) {
  float d = 2.0 + 2.0 * cos(2.0 * t);
  if (d < 1e-6) break;
  float s = (2.0 * t + sin(2.0 * t) - 3.141592653589793 * sin(p)) / d;
  t -= s;
  if (abs(s) < 1e-7) break;
}`;

const K = [[0.9986, -0.062], [1.0, 0.0], [0.9986, 0.062], [0.9954, 0.124], [0.99, 0.186], [0.9822, 0.248], [0.973, 0.31], [0.96, 0.372], [0.9427, 0.434], [0.9216, 0.4958], [0.8962, 0.5571], [0.8679, 0.6176], [0.835, 0.6769], [0.7986, 0.7346], [0.7597, 0.7903], [0.7186, 0.8435], [0.6732, 0.8936], [0.6213, 0.9394], [0.5722, 0.9761], [0.5322, 1.0]];
const KGLSL = `const vec2 K[20] = vec2[20](${K.map(([x, y]) => `vec2(${x.toFixed(4)}, ${y.toFixed(4)})`).join(', ')});`;

// The base projections: `f(l, p)` takes radians from the central meridian of the base and gives [x, y] on the unit
// sphere; `body` is the GLSL that sets x and y from l and p; `offset` is x of the base at latitude 0 divided by the
// longitude, which an interrupted projection adds back for the center of each lobe (d3's `interrupt`).
const BASE = {
    sinusoidal: {
        f: (l, p) => [l * Math.cos(p), p], offset: 1,
        body: 'x = l * cos(p); y = p;',
    },
    mollweide: {
        f: (l, p) => { const t = mollTheta(p); return [MOLL_X * l * Math.cos(t), MOLL_Y * Math.sin(t)]; }, offset: MOLL_X,
        body: `${GLSL_MOLL}\nx = ${MOLL_X} * l * cos(t); y = ${MOLL_Y} * sin(t);`,
    },
    // Goode's homolosine: a sinusoidal projection between 40°44′ and the poles, a Mollweide projection beyond, with the shift of d3.
    homolosine: {
        f: (l, p) => {
            if (Math.abs(p) <= 0.7109889596207567) return [l * Math.cos(p), p];
            const t = mollTheta(p);
            return [MOLL_X * l * Math.cos(t), MOLL_Y * Math.sin(t) - Math.sign(p) * 0.0528035274542];
        }, offset: 1,
        body: `if (abs(p) <= 0.7109889596207567) { x = l * cos(p); y = p; } else {
${GLSL_MOLL}
  x = ${MOLL_X} * l * cos(t); y = ${MOLL_Y} * sin(t) - sign(p) * 0.0528035274542; }`,
    },
    boggs: {
        f: (l, p) => {
            const psi = (() => { let q = p; for (let i = 0; i < 30; i++) { const s = (q + Math.sin(q) - PI * Math.sin(p)) / (1 + Math.cos(q)); q -= s; if (Math.abs(s) < 1e-7) break; } return q; })();
            const th = psi / 2, K = 2.00276, W = 1.11072;
            return [K * l / (1 / Math.max(Math.cos(p), 1e-9) + W / Math.max(Math.cos(th), 1e-9)), (p + Math.SQRT2 * Math.sin(th)) / K];
        }, offset: 2.00276 / (1 + 1.11072),
        body: `float q = p;
for (int i = 0; i < 30; i++) {
  float s = (q + sin(q) - 3.141592653589793 * sin(p)) / (1.0 + cos(q));
  q -= s;
  if (abs(s) < 1e-7) break;
}
float th = q / 2.0;
x = 2.00276 * l / (1.0 / max(cos(p), 1e-9) + 1.11072 / max(cos(th), 1e-9));
y = (p + 1.4142135623730951 * sin(th)) / 2.00276;`,
    },
    eckert3: {
        f: (l, p) => { const k = Math.sqrt(PI * (4 + PI)); return [2 / k * l * (1 + Math.sqrt(Math.max(0, 1 - 4 * p * p / (PI * PI)))), 4 / k * p]; },
        body: `float k = sqrt(3.141592653589793 * (4.0 + 3.141592653589793));
x = 2.0 / k * l * (1.0 + sqrt(max(0.0, 1.0 - 4.0 * p * p / (3.141592653589793 * 3.141592653589793))));
y = 4.0 / k * p;`,
    },
    eckert4: {
        f: (l, p) => {
            const k = (2 + PI / 2) * Math.sin(p); let t = p / 2;
            for (let i = 0; i < 10; i++) { const c = Math.cos(t), d = (t + Math.sin(t) * (c + 2) - k) / Math.max(2 * c * (1 + c), 1e-9); t -= d; if (Math.abs(d) < 1e-7) break; }
            return [2 / Math.sqrt(PI * (4 + PI)) * l * (1 + Math.cos(t)), 2 * Math.sqrt(PI / (4 + PI)) * Math.sin(t)];
        },
        body: `float k = (2.0 + 1.5707963267948966) * sin(p), t = p / 2.0;
for (int i = 0; i < 10; i++) {
  float c = cos(t);
  float d = (t + sin(t) * (c + 2.0) - k) / max(2.0 * c * (1.0 + c), 1e-9);
  t -= d;
  if (abs(d) < 1e-7) break;
}
x = 2.0 / sqrt(3.141592653589793 * (4.0 + 3.141592653589793)) * l * (1.0 + cos(t));
y = 2.0 * sqrt(3.141592653589793 / (4.0 + 3.141592653589793)) * sin(t);`,
    },
    eckert5: {
        f: (l, p) => [l * (1 + Math.cos(p)) / Math.sqrt(2 + PI), 2 * p / Math.sqrt(2 + PI)],
        body: 'x = l * (1.0 + cos(p)) / sqrt(2.0 + 3.141592653589793); y = 2.0 * p / sqrt(2.0 + 3.141592653589793);',
    },
    eckert6: {
        f: (l, p) => {
            const k = (1 + PI / 2) * Math.sin(p); let t = p;
            for (let i = 0; i < 10; i++) { const d = (t + Math.sin(t) - k) / (1 + Math.cos(t)); t -= d; if (Math.abs(d) < 1e-7) break; }
            return [l * (1 + Math.cos(t)) / Math.sqrt(2 + PI), 2 * t / Math.sqrt(2 + PI)];
        },
        body: `float k = (1.0 + 1.5707963267948966) * sin(p), t = p;
for (int i = 0; i < 10; i++) {
  float d = (t + sin(t) - k) / (1.0 + cos(t));
  t -= d;
  if (abs(d) < 1e-7) break;
}
x = l * (1.0 + cos(t)) / sqrt(2.0 + 3.141592653589793);
y = 2.0 * t / sqrt(2.0 + 3.141592653589793);`,
    },
    kavrayskiy7: {
        f: (l, p) => [3 / (2 * PI) * l * Math.sqrt(Math.max(0, PI * PI / 3 - p * p)), p],
        body: 'x = 0.477464829275686 * l * sqrt(max(0.0, 3.289868133696453 - p * p)); y = p;',
    },
    wagner6: {
        f: (l, p) => [l * Math.sqrt(Math.max(0, 1 - 3 * p * p / (PI * PI))), p],
        body: 'x = l * sqrt(max(0.0, 1.0 - 3.0 * p * p / (3.141592653589793 * 3.141592653589793))); y = p;',
    },
    miller: {
        f: (l, p) => [l, 1.25 * Math.log(Math.tan(PI / 4 + 0.4 * p))],
        body: 'x = l; y = 1.25 * log(tan(0.7853981633974483 + 0.4 * p));',
    },
    cylindricalEqualArea: {
        f: (l, p) => [l, Math.sin(p)],
        body: 'x = l; y = sin(p);',
    },
    nellHammer: {
        f: (l, p) => [l * (1 + Math.cos(p)) / 2, 2 * (p - Math.tan(p / 2))],
        body: 'x = l * (1.0 + cos(p)) / 2.0; y = 2.0 * (p - tan(p / 2.0));',
    },
    robinson: {
        f: (l, p) => {
            const i = Math.min(18, Math.abs(p) * 36 / PI), i0 = Math.floor(i), di = i - i0;
            const a = K[i0], b = K[i0 + 1], c = K[Math.min(19, i0 + 2)];
            return [l * (b[0] + di * (c[0] - a[0]) / 2 + di * di * (c[0] - 2 * b[0] + a[0]) / 2),
                Math.sign(p) * (b[1] + di * (c[1] - a[1]) / 2 + di * di * (c[1] - 2 * b[1] + a[1]) / 2)];
        }, offset: 0, pre: KGLSL,
        body: `float i = min(18.0, abs(p) * 36.0 / 3.141592653589793);
int i0 = int(floor(i));
float di = i - float(i0);
vec2 a = K[i0], b = K[i0 + 1], c = K[min(19, i0 + 2)];
x = l * (b.x + di * (c.x - a.x) / 2.0 + di * di * (c.x - 2.0 * b.x + a.x) / 2.0);
y = sign(p) * (b.y + di * (c.y - a.y) / 2.0 + di * di * (c.y - 2.0 * b.y + a.y) / 2.0);`,
    },
};

// The longitude of a lobe: `pick` makes the GLSL for the lobes of one hemisphere, a list of [edge, center] in degrees.
const pick = ([[e, c], ...rest]) => rest.length ? `(w <= ${fl(e)} ? ${fl(c)} : ${pick(rest)})` : fl(c);
const IGH_N = [[-40, -100], [180, 30]], IGH_S = [[-100, -160], [-20, -60], [80, 20], [180, 140]];
const SINU_N = [[-40, -110], [40, 0], [180, 110]];
const HEMI_N = [[0, -90], [180, 90]];

// The lobes, as the flat projections of addProjection: `north` and `south` are lists of [edge, center], and the
// interrupted projections keep the lobe of a longitude w (from -180 to 180) by `w <= edge`, as d3's `interrupt` does.
const INTERRUPTED = {
    'interrupted-goode-homolosine': {base: 'homolosine', north: IGH_N, south: IGH_S, label: 'Interrupted Goode homolosine'},
    'interrupted-sinusoidal': {base: 'sinusoidal', north: SINU_N, south: SINU_N, label: 'Interrupted sinusoidal'},
    'interrupted-mollweide': {base: 'mollweide', north: IGH_N, south: IGH_S, label: 'Interrupted Mollweide'},
    'interrupted-mollweide-hemispheres': {base: 'mollweide', north: HEMI_N, south: HEMI_N, label: 'Interrupted Mollweide, hemispheres'},
    'interrupted-boggs': {base: 'boggs', north: IGH_N, south: IGH_S, label: 'Interrupted Boggs'},
};

const solve = (f, u, v, starts) => {
    for (const l0 of starts) {
        let l = l0, p = clamp(v, -PI / 2, PI / 2), ok = false;
        for (let i = 0; i < 80 && !ok; i++) {
            const [fx, fy] = f(l, p), ex = u - fx, ey = v - fy, err = Math.hypot(ex, ey);
            if (err < 1e-12) { ok = true; break; }
            const h = 1e-7, a = f(l + h, p), b = f(l, p + h);
            const j00 = (a[0] - fx) / h, j10 = (a[1] - fy) / h, j01 = (b[0] - fx) / h, j11 = (b[1] - fy) / h, det = j00 * j11 - j01 * j10;
            if (!Number.isFinite(det) || Math.abs(det) < 1e-14) break;
            const dl = (ex * j11 - ey * j01) / det, dp = (ey * j00 - ex * j10) / det;
            let s = 1, moved = false;
            for (let k = 0; k < 20; k++, s /= 2) {
                const nl = l + s * dl, np = clamp(p + s * dp, -PI / 2, PI / 2), g = f(nl, np);
                if (Math.hypot(u - g[0], v - g[1]) < err) { l = nl; p = np; moved = true; break; }
            }
            if (!moved) break;
        }
        // (The steps can stall a little above 1e-12, which is still a solution to about 1e-9.)
        const [gx, gy] = f(l, p);
        if (ok || Math.hypot(u - gx, v - gy) < 1e-9) return [l, p];
    }
    return null;
};

// A converter of the base on the unit sphere, in the units of R, for a projection with lobes or without.
function plain(base) {
    const f = BASE[base].f;
    return {
        forward([lng, lat]) { const [x, y] = f(lng * RAD, lat * RAD); return [R * x, R * y]; },
        inverse([x, y]) {
            const r = solve(f, x / R, y / R, [x / R, 0, (x / R) * 0.5]);
            if (!r || Math.abs(r[0]) > PI + 1e-9) return null;
            return [r[0] * D, r[1] * D];
        },
    };
}

function interrupted(name, spec) {
    const base = BASE[spec.base], f = base.f, off = base.offset;
    const lobesOf = lat => lat < 0 ? spec.south : spec.north;
    const pickLobe = (lobes, w) => lobes.find(([e]) => w <= e);
    const forward = ([lng0, lat]) => {
        const k = Math.floor((lng0 + 180) / 360), w = lng0 - 360 * k;
        const [, c] = pickLobe(lobesOf(lat), w);
        const [x, y] = f((w - c) * RAD, lat * RAD);
        return [R * (x + off * c * RAD + 2 * PI * k), R * y];
    };
    const inverse = ([x0, y]) => {
        const k = Math.round(x0 / (2 * PI * R)), x = x0 - 2 * PI * R * k;
        const lobes = lobesOf(y / R * D), Y = y / R, X = x / R;
        for (let i = 0; i < lobes.length; i++) {
            const [e, c] = lobes[i], from = i === 0 ? -180 : lobes[i - 1][0], cr = c * RAD;
            const u = X - off * cr;
            const r = solve(f, u, Y, [u, u / 0.5, 0]);
            if (!r) continue;
            const raw = r[0] * D + c;
            // (The solver stops within about 1e-7 degrees, so a point on a lobe edge may come out a hair past it. The
            // longitude is kept on its lobe before the check, as forward keeps it: a hair past the edge is the next lobe.)
            if (raw < from - 1e-6 || raw > e + 1e-6 || Math.abs(r[1] * D) > 90) continue;
            const lng = Math.min(Math.max(raw, from), e);
            const back = forward([lng, r[1] * D]);
            if (Math.abs(back[0] - x0) < 0.5 && Math.abs(back[1] - y) < 0.5) return [lng + 360 * k, r[1] * D];
        }
        return null;
    };
    const glsl = `float k = floor((lng + 180.0) / 360.0), w = lng - 360.0 * k;
float cm = lat < 0.0 ? ${pick(spec.south)} : ${pick(spec.north)};
float l = radians(w - cm), p = radians(lat), x, y;
${base.body}
x += ${glslFloat(off)} * radians(cm) + 6.283185307179586 * k;
return 6371008.8 * vec2(x, y);`;
    return {name: `custom:${name}`, label: spec.label, forward, inverse, glsl: `${base.pre ?? ''}${glsl}`};
}


// The labels of the base projections, in the menu.
const LABELS = {sinusoidal: 'Sinusoidal', mollweide: 'Mollweide', eckert3: 'Eckert III', eckert4: 'Eckert IV', eckert5: 'Eckert V', eckert6: 'Eckert VI', kavrayskiy7: 'Kavrayskiy VII', wagner6: 'Wagner VI', miller: 'Miller cylindrical', cylindricalEqualArea: 'Lambert cylindrical equal-area', nellHammer: 'Nell-Hammer', robinson: 'Robinson', boggs: 'Boggs (eye-shaped)'};

/** The projections of the page, in the groups of its menu. `kind` is `builtin` for a style projection, else `custom`. */
export const CATALOG = [
    {group: 'Built in', id: 'mercator', label: 'Mercator', kind: 'builtin'},
    {group: 'Built in', id: 'globe', label: 'Globe', kind: 'builtin'},
    {group: 'Built in', id: 'equal-earth', label: 'Equal Earth', kind: 'builtin'},
    {group: 'Built in', id: 'equirectangular', label: 'Equirectangular', kind: 'builtin'},
    ...Object.keys(BASE).filter(k => k !== 'homolosine' && k !== 'robinson').map(k => ({group: 'Continuous', id: `custom:${k}`, label: LABELS[k] ?? k, kind: 'custom', base: k})),
    {group: 'Continuous', id: 'custom:homolosine', label: 'Goode homolosine', kind: 'custom', base: 'homolosine'},
    ...Object.entries(INTERRUPTED).map(([k, v]) => ({group: 'Interrupted (lobes fixed in longitude)', id: `custom:${k}`, label: v.label, kind: 'custom', interrupted: k})),
];

/**
 * The GLSL of a base projection or of an interrupted one, with its prefix (the table of Robinson).
 * (A plain projection takes the longitude from the center of the view, as in `flatOf` of the library.)
 */
function plainGlsl(base) {
    return `${BASE[base].pre ?? ''}float l = radians(lng), p = radians(lat), x, y;
${BASE[base].body}
return 6371008.8 * vec2(x, y);`;
}

/** Registers every custom projection with `addProjection` (of the library) and returns the names, for the page and its tests. */
export function registerAll(addProjection) {
    for (const entry of CATALOG) {
        if (entry.kind !== 'custom') continue;
        if (entry.interrupted) {
            const crs = interrupted(entry.interrupted, INTERRUPTED[entry.interrupted]);
            addProjection({name: crs.name, absolute: true, projection: {forward: crs.forward, inverse: crs.inverse}, glsl: crs.glsl});
        } else {
            addProjection({name: entry.id, absolute: false, projection: plain(entry.base), glsl: plainGlsl(entry.base)});
        }
    }
}
