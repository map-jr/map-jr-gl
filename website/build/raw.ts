// The markdown of a page with the code of one variant (/raw/<page>.<variant>.md, #5363), for an agent that writes for one
// framework. A group of labeled fences keeps the fence that the site shows for the variant, with its label, so a group
// without the variant shows its nearest or its first one and no example is lost. All other text stays as it is.
import {codeSet, shownVariant, variantOfLabel} from './variants.ts';

/** The code variant that a line names (`**Vue**`, or **`<map-jr>`**), or undefined for any other line. */
const named = (line: string | undefined) => {
    const variant = variantOfLabel(line?.trim().match(/^\*\*`?([^*`]+)`?\*\*$/)?.[1]);
    return variant?.set === codeSet ? variant.slug : undefined;
};

/** The index after the fence that opens at the line `at`, or `at` when no fence opens there. */
function afterFence(lines: string[], at: number) {
    const mark = lines[at]?.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (!mark) return at;
    let end = at + 1;
    while (end < lines.length && !(lines[end]!.trim().startsWith(mark) && !lines[end]!.trim().replaceAll(mark[0]!, ''))) end++;
    return end + 1;
}

/** The index of the first line from `at` that is not blank. */
const skipBlank = (lines: string[], at: number) => { while (at < lines.length && !lines[at]!.trim()) at++; return at; };

export function rawOfVariant(markdown: string, choice: string): string {
    const lines = markdown.split('\n'), out: string[] = [];
    for (let i = 0; i < lines.length;) {
        // A group: a line with a label and then its fence, again and again, with only blank lines between.
        const group: {slug: string; start: number; end: number}[] = [];
        for (let at = i; ;) {
            const start = skipBlank(lines, at), slug = named(lines[start]), fence = skipBlank(lines, start + 1), end = afterFence(lines, fence);
            if (!slug || end === fence) break;
            group.push({slug, start, end});
            at = end;
        }
        if (group.length) {
            const shown = shownVariant(group.map(part => part.slug), choice), part = group.find(part => part.slug === shown)!;
            out.push(...lines.slice(i, group[0]!.start), ...lines.slice(part.start, part.end));
            i = group.at(-1)!.end;
        } else {
            const end = Math.max(afterFence(lines, i), i + 1);
            out.push(...lines.slice(i, end));
            i = end;
        }
    }
    return out.join('\n');
}
