// The edits of the plugin `minify-css` of build.mjs, in a module of their own so that test/unit can check them.

/**
 * The style sheets of the controls (`CONTROL_CSS` and `LAST_CSS` of src/controls/controls.ts, `GLASS_CSS` of src/controls/glass-css.ts) have
 * one rule on each line, for the reader. The page scripts do not need the line breaks: a line break and the spaces after it
 * go where they follow `{`, `}`, `;` or `,` or start a template, and become one space anywhere else, where a line break can
 * separate two parts of a selector (#2342). server.js keeps the lines.
 * @returns `[start, end, text]` for each template literal of each `export const <NAME>_CSS =` of `code`, in the order of `code`.
 */
export function minifyControlCss(code) {
    const out = [];
    for (const m of code.matchAll(/\nexport const \w+_CSS =\s/g)) {
        const start = m.index, end = code.slice(start).search(/\n`;\r?\n/) + start;
        if (end < start) throw new Error(`scripts/minify-css.mjs: "${m[0].trim()}" does not end with a line "\`;".`);
        for (const t of code.slice(start, end + 2).matchAll(/`([^`$\\]*)`/g)) {
            const text = t[1].replace(/\r?\n[ \t]*/g, (_, at, all) => at === 0 || '{};,'.includes(all[at - 1]) ? '' : ' ');
            out.push([start + t.index, start + t.index + t[0].length, '`' + text + '`']);
        }
    }
    if (!out.length) throw new Error('scripts/minify-css.mjs: the file has no "export const <NAME>_CSS =" that ends with a line "`;".');
    return out;
}
