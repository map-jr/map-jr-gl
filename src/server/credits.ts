/**
 * Returns HTML of credits that is safe to put into a page: the text, escaped, and links to http and https URLs. Every other tag is removed.
 * @returns The cleaned HTML.
 * It is a file of its own, so that the Nitro plugin of `<MapJrImage>` has it without the rest of the server renderer (#3395).
 * @internal Used by the server renderer and the image route of the module for Nuxt; not exported from any entry.
 */
export function cleanCredits(html: string): string {
    const text = (t: string) => t.replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    let out = '', open = 0;
    for (const [part] of html.matchAll(/<a\b[^>]*>|<\/a\s*>|<[^>]*>?|[^<]+/gi)) {
        if (part[0] !== '<') out += text(part);
        else if (/^<\/a/i.test(part)) { if (open) { open--; out += '</a>'; } }
        else if (/^<a\b/i.test(part) && part.endsWith('>')) {
            const href = /href\s*=\s*(?:"(https?:\/\/[^"]*)"|'(https?:\/\/[^']*)')/i.exec(part);
            if (href) { open++; out += `<a href="${text(href[1] ?? href[2])}">`; }
        }
    }
    return out + '</a>'.repeat(open);
}
