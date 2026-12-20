// The edits of the plugin `minify-shaders` of build.mjs, in a module of their own so that test/unit can check them.
import {templates} from './template-scan.mjs';

/**
 * Finds the template literals of `code` that hold GLSL and gives, for each, its place and its shorter text. Comments (line
 * comments and block comments) and whitespace go, and a preprocessor line (`#ifdef GLOBE`, `#define`) keeps a line of its own, as GLSL requires. A
 * line that starts with `${` also keeps a line of its own, because the piece may start with a preprocessor line (#4920), and `#define N (x)` keeps the space after the name, because without it the line defines a macro with an argument. A
 * backtick in a comment or a string, or a template inside a `${...}` part, does not end the template (#902, #4938). A template holds GLSL when it has `void main`,
 * `uniform `, `float ` or `discard;`: the last is a piece of a shader that a shader includes (`FS_CLIP_SCREEN`, #2861).
 * @returns `[start, end, text]` for each template, in the order of `code`.
 */
export function minifyShaders(code) {
    const out = [];
    for (const m of templates(code)) if (/void main|uniform |\bfloat |\bdiscard;/.test(m.text))
        // (Spaces also go from around the operators. Around + and - they stay when the other side is + or - too: `a - -b`
        // must not become `a--b`. A number loses the zero that it does not need: `1.0` is `1.`, and `0.5` is `.5`.)
        out.push([m.start, m.end, '`' + m.text.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '').split(/\n(?=[ \t]*(?:#|\$\{))|(?<=^[ \t]*#[^\n]*)\n/m)
            .map(part => part.replace(/\s+/g, ' ').replace(/(?<!^ ?#define \w+) ?([{};,()=*\/<>?:!&|]) ?/g, '$1').replace(/(?<![+-]) ?([+-]) (?![+-])|(?<![+-]) ([+-]) ?(?![+-])/g, '$1$2')
                .replace(/(?<![\w.])(\d+)\.0(?![\w.])/g, '$1.').replace(/(?<![\w.])0\.(?=\d)/g, '.').trim().replace(DECLARATIONS, mergeDeclarations)
                // (`L(n)` is the macro of `HEAD` in src/engine/gl.ts that every shader starts with.)
                .replace(/(?<![\w.])layout\(location=(\d+)\)in /g, 'L($1)')).filter(Boolean).join('\n')
            // (Text that ends with a preprocessor line keeps the end of that line: the shader that includes it goes on after it.)
            .replace(/(^|\n)(#[^\n]*)$/, '$1$2\n') + '`']);
    return out;
}

/**
 * A run of declarations of uniforms, inputs and outputs, one after the other (`uniform vec4 a;uniform float b;uniform vec4 c;`).
 * A declaration with `layout`, a value or a `${...}` part of JavaScript ends the run.
 */
const DECLARATIONS = /(?<=^|[;}])(?:(?:uniform|in|out|flat in|flat out) (?:(?:highp|mediump|lowp) )?\w+ \w+(?:\[\d+\])?;){2,}/g;

/**
 * The declarations of a run with the same qualifier and type become one (`uniform vec4 a,c;uniform float b;`). Their
 * order does not matter in GLSL ES 3.00: a program matches the outputs of the vertex shader to the inputs of the
 * fragment shader by name, and the page finds a uniform by its name.
 */
function mergeDeclarations(run) {
    const byType = new Map();
    for (const [, type, name] of run.matchAll(/(\D[\w ]*?) (\w+(?:\[\d+\])?);/g)) byType.set(type, [...byType.get(type) ?? [], name]);
    return [...byType].map(([type, names]) => `${type} ${names.join(',')};`).join('');
}
