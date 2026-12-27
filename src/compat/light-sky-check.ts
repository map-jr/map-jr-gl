// The checks of the values that `setLight` and `setSky` of the compat entry get, as MapLibre GL JS makes them. Only the
// development build has them: the production build takes each value (the decision of the owner on #2861, 2026-12-27).
import {operators} from '../style/style-spec-values.ts';

// The properties of `sky`: those of the style specification, and `space-color`, `star-intensity` and `milky-way-intensity`
// of this library. Group 1 is set for a transition.
export const skyProperty = /^(?:(?:sky|horizon|fog|space)-color|(?:fog-ground|horizon-fog|sky-horizon|atmosphere)-blend|(?:star|milky-way)-intensity)(-transition)?$/;
// Whether `v` is a color that the sky takes. It asks the browser, because `parseColor` of expr.ts would add the expression
// compiler to the page script (9.8 KB). The keywords and the syntaxes that MapLibre GL JS does not read are refused first.
const isColor = (v: unknown) => typeof v == 'string' && /^\s*(#[\da-f]+|[a-z]+|(rgba?|hsla?|oklab|oklch|color)\(.*\))\s*$/i.test(v)
    && !/text$|^\s*(accent|active|appworkspace|background|button|canvas|currentcolor|field|highlight|inactive|info|inherit|initial|mark|menu|revert|scrollbar|selecteditem|threed|unset|window)/i.test(v) && CSS.supports('color', v);
// The properties of `light`. Group 1 is set for a transition, which `anchor` does not have.
export const lightProperty = /^(?:anchor|(?:position|(?:ambient-)?color|(?:(?:ambient|shadow)-)?intensity)(-transition)?)$/;
// Whether the operators of an expression exist and none reads a feature (#5421). `get` and `has` with an object read that object.
// (The labels of `match` and the kind of an `interpolate` are arrays that are no expressions.)
const known = (op: unknown) => operators.split(' ').includes(op as string);
const isConstant = (e: any): boolean => !Array.isArray(e) || e[0] == 'literal' || known(e[0]) && !/^(id|properties|geometry-type|feature-state|within|distance)$/.test(e[0])
    && (e.length > 2 || !/^(get|has)$/.test(e[0])) && e.every((a, i) => !i || (e[0] == 'match' ? i % 2 == 0 && i < e.length - 1 : i == 1 && /^interpolate/.test(e[0])) || isConstant(a));
// Whether `e` reads the zoom, and whether it does so only where MapLibre GL JS accepts it: as the input of one `step` or `interpolate`
// at the top, or in a top-level `let` or `coalesce`. MapLibre GL JS converts the result of a `coalesce` when one of its arguments has
// another type than the property `k` (a color as text, a `global-state`), and the zoom is then not at the top (#5480).
const zooms = (e: any): boolean => Array.isArray(e) && e[0] != 'literal' && (e[0] == 'zoom' || operands(e).some(zooms));
// (The labels of a `match` are arrays that are no expressions.)
const operands = (e: any[]) => e[0] == 'match' ? e.filter((_, i) => i % 2 || i == e.length - 1) : e;
const zoomsAtTop = (k: string, e: any): boolean => {
    const inner = Array.isArray(e) ? operands(e).filter(zooms) : [], at = e[0] == 'step' ? 1 : /^interpolate/.test(e[0]) ? 2 : 0;
    return !zooms(e) || inner.length == 1 && (at ? inner[0] === e[at] && inner[0].length == 1 : e[0] == 'coalesce' ? typed(k, e) : e[0] == 'let' && inner[0] === e[e.length - 1]) && (!!at || zoomsAtTop(k, inner[0]));
};
// Whether `e`, in a `coalesce`, has the type of the property `k` with no conversion. (A `var` and an `at` count as if they have it.)
const typed = (k: string, e: any): boolean => {
    const color = k.endsWith('color'), op = Array.isArray(e) ? e[0] : 'literal', v = Array.isArray(e) ? e[1] : e;
    return op == 'coalesce' ? e.slice(1).every((a: any) => typed(k, a))
        : op == 'literal' ? !color && (k == 'position' ? Array.isArray(v) : typeof v == (k == 'anchor' ? 'string' : 'number'))
        : color ? /^(rgba?|to-color|step|case|match|interpolate.*|let|var|at)$/.test(op)
        : op != 'global-state' && (k == 'anchor' || !/^(string|concat|(up|down)case|to-string|typeof|join|number-format)$/.test(op));
};
export const isObject = (v: any): v is object => !!v && typeof v == 'object' && !Array.isArray(v);
// Whether the property `k` of the light or of the sky takes `v`, as in MapLibre GL JS. (The type of an expression is not
// checked, except that `["literal", …]` has three numbers for the position and a value of the type of the property for another one.)
const takes = (k: string, v: any): boolean => {
    if (Array.isArray(v) && typeof v[0] == 'string') return v[0] != 'literal' ? isConstant(v) && zoomsAtTop(k, v) : k == 'position' ? Array.isArray(v[1]) && typeof v[1][0] != 'string' && takes(k, v[1]) : k.endsWith('color') ? isColor(v[1]) : typeof v[1] == (k == 'anchor' ? 'string' : 'number');
    // (A function of the zoom. One with a `property` would read a feature.)
    if (isObject(v)) { const {property, stops} = v as any; return property === undefined && Array.isArray(stops) && stops.every((stop: any) => takes(k, stop?.[1])); }
    if (k == 'anchor') return v === 'map' || v === 'viewport';
    if (k == 'position') return Array.isArray(v) && v.length == 3 && v.every(n => typeof n == 'number' && !Number.isNaN(n));
    return k.endsWith('color') ? isColor(v) : typeof v == 'number' && v >= 0 && v <= 1;
};
const isTransition = (v: unknown) => isObject(v)
    && Object.entries(v).every(([k, n]) => (k == 'duration' || k == 'delay') && (n === undefined || typeof n == 'number' && n >= 0));
// The first property of the light or the sky `v` that `names` does not have or that does not take its value.
export const wrongIn = (names: RegExp, v: any) => Object.keys(v).find(k => { const found = names.exec(k); return !found || !(found[1] ? isTransition(v[k]) : takes(k, v[k])); });
