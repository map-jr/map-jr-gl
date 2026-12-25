// Writes src/style/style-types.ts: the TypeScript types of the layers of the style specification that MapLibre GL JS of the
// devDependencies uses, with the properties that only this library has (#5353). Run it after an update of maplibre-gl:
// `node scripts/style-types.mjs`. test/unit/style-types.test.ts fails when the file differs from what this script writes.
import {createRequire} from 'node:module';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const require = createRequire(createRequire(import.meta.url).resolve('maplibre-gl/package.json'));
const spec = JSON.parse(readFileSync(require.resolve('@maplibre/maplibre-gl-style-spec/package.json').replace(/package\.json$/, 'dist/latest.json'), 'utf8'));

/** The properties that the specification does not have, by group and layer type. */
const own = {paint_line: {'line-dash-offset': {type: 'number', expression: {}}}};

const names = list => list.map(n => `'${n}'`).join(' | ');
/** The TypeScript type of the values of a property. A list of numbers of a fixed length is a `readonly number[]`, so that a list that is declared apart from the layer fits. */
const plain = v => {
    switch (v.type) {
        case 'number': case 'boolean': return v.type;
        case 'color': case 'resolvedImage': case 'formatted': case 'string': return 'string';
        case 'enum': return names(Object.keys(v.values));
        case 'padding': case 'numberArray': return 'number | readonly number[]';
        case 'colorArray': return 'string | readonly string[]';
        case 'variableAnchorOffsetCollection': return 'readonly (string | readonly number[])[]';
        case 'array': return `readonly ${v.value === 'enum' ? `(${names(Object.keys(v.values))})` : v.value}[]`;
        default: throw new Error(`scripts/style-types.mjs: the specification has a property of the type "${v.type}". Add it to plain().`);
    }
};
const title = type => type.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join('');

export function source() {
    const types = Object.keys(spec.layer.type.values);
    const group = (g, type) => Object.entries({...spec[`${g}_${type}`], ...own[`${g}_${type}`]}).flatMap(([k, v]) => [
        `    ${/\W/.test(k) ? `'${k}'` : k}?: ${v.expression ? `Value<${plain(v)}>` : plain(v)};`,
        ...v.transition ? [`    '${k}-transition'?: TransitionSpecification;`] : [],
    ]).join('\n');
    return `// Written by scripts/style-types.mjs from the style specification ${spec.$version} of @maplibre/maplibre-gl-style-spec. Do not edit.
import type {TransitionSpecification, Value} from '../compat/compat-types.ts';

/** The operators of the expressions of the style specification. */
export type ExpressionOperator = ${names(Object.keys(spec.expression_name.values))};
${types.map(t => `export type ${title(t)}Paint = {\n${group('paint', t)}\n};\nexport type ${title(t)}Layout = {\n${group('layout', t)}\n};`).join('\n')}
`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(new URL('../src/style/style-types.ts', import.meta.url), source());
