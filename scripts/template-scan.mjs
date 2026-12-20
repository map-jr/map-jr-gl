// Finds the template literals of a source file for the build scripts (minify-shaders.mjs, private-names.mjs). A regular
// expression cannot do it: a backtick inside a comment, a string or a regular expression is not a template, and a
// template inside the `${...}` part of another template is a part of it (#4938).

/**
 * Gives each template literal that is not inside another template (a template in a `${...}` part belongs to its outer
 * template), in the order of `code`. `start` is the index of the opening backtick and `end` is the index after the closing
 * one; `text` is what is between them.
 * @returns {{start: number, end: number, text: string, parts: string[]}[]}
 * `parts` splits `text` at its own `${...}` parts: the text pieces are at the even indexes and the parts, with their `${` and
 * `}`, at the odd ones (as `text.split(/(\$\{...\})/)` would, if a regular expression could find the end of a part).
 */
export function templates(code) {
    const out = [], n = code.length;
    // `stack` has one entry for each open `${`: the number of `{` that are open inside it. A `}` that closes the entry goes
    // back to the text of the template.
    const stack = [];
    let i = 0, outer = -1, holes = [], holeStart = 0, last = '', lastWord = '';
    // A `/` starts a regular expression when the token before it cannot end an operand.
    const regexAllowed = () => !last || (/[(,=:[!&|?{};+\-*%<>~^]/.test(last)) || ['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'yield', 'await'].includes(lastWord);
    const split = (from, to, cuts) => {
        const parts = [];
        let at = from;
        for (const [a, b] of cuts) { parts.push(code.slice(at, a), code.slice(a, b)); at = b; }
        parts.push(code.slice(at, to));
        return parts;
    };
    const template = () => { // i is just after a backtick or a `}` that closes a hole: reads the text up to `${` or the closing backtick
        while (i < n) {
            const c = code[i];
            if (c === '\\') i += 2;
            else if (c === '`') { i++; if (!stack.length) { out.push({start: outer, end: i, text: code.slice(outer + 1, i - 1), parts: split(outer + 1, i - 1, holes)}); outer = -1; holes = []; } last = '`'; lastWord = ''; return true; }
            else if (c === '$' && code[i + 1] === '{') { if (!stack.length) holeStart = i; i += 2; stack.push({depth: 0, template: true}); last = '{'; lastWord = ''; return false; }
            else i++;
        }
        return true;
    };
    // `stack` entries are holes; the text of the template that a hole belongs to continues after the hole closes.
    while (i < n) {
        const c = code[i];
        if (c === '/' && code[i + 1] === '/') { i = code.indexOf('\n', i); if (i < 0) break; }
        else if (c === '/' && code[i + 1] === '*') { const e = code.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; }
        else if (c === '\'' || c === '"') {
            i++;
            while (i < n && code[i] !== c && code[i] !== '\n') i += code[i] === '\\' ? 2 : 1;
            i++; last = c; lastWord = '';
        } else if (c === '`') {
            if (!stack.length) outer = i;
            i++;
            template();
        } else if (c === '/' && regexAllowed()) {
            let inClass = false;
            i++;
            while (i < n && code[i] !== '\n' && (inClass || code[i] !== '/')) {
                if (code[i] === '\\') i++; else if (code[i] === '[') inClass = true; else if (code[i] === ']') inClass = false;
                i++;
            }
            i++; last = '/'; lastWord = 'x'; // after a regular expression comes an operator, not a regular expression
            while (/[a-z]/.test(code[i] ?? '')) i++;
            last = ')';
        } else if (c === '{') { if (stack.length) stack[stack.length - 1].depth++; last = c; lastWord = ''; i++; }
        else if (c === '}') {
            const top = stack[stack.length - 1];
            i++;
            if (top && top.depth === 0) { stack.pop(); if (!stack.length) holes.push([holeStart, i]); template(); } else { if (top) top.depth--; last = c; lastWord = ''; }
        } else if (/\s/.test(c)) i++;
        else if (/[\w$]/.test(c)) {
            const m = /^[\w$]+/.exec(code.slice(i, i + 64))[0];
            i += m.length; last = m[m.length - 1]; lastWord = m;
        } else { last = c; lastWord = ''; i++; }
    }
    return out;
}

/** Replaces the text of each template of `code` with `change(text, parts)`, and keeps the rest of `code`. */
export function rewriteTemplates(code, change) {
    let out = '', at = 0;
    for (const t of templates(code)) { out += code.slice(at, t.start) + '`' + change(t.text, t.parts) + '`'; at = t.end; }
    return out + code.slice(at);
}
