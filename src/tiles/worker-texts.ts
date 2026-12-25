/**
 * The texts of the messages of the workers, for the development build (#5354). The worker file is the same in both builds:
 * it sends the code, the link and the values of a message, and the page of the development build puts the text back.
 */

/**
 * The texts by code: the text, with \0<index>\0 for each value, and the names of the values in the order of the message.
 * The development build fills them in (`developmentTexts` of scripts/message-codes.mjs). They are empty in the standalone
 * files, whose worker has the full texts.
 */
const texts: Record<string, string[]> = {};

/** `message` with the text of each code in place of its link and values. A code or values that `list` does not have stay as they are. */
export function fullText(message: string, list = texts): string {
    const head = /\bE(\d+) https:\/\/map-jr\.org\/e\/\1(?!\d)/.exec(message), [text, ...names] = head && list[head[1]!] || [];
    if (!head || !text) return message;
    // (A string is in quotes, as JSON. The text of a message that another one follows ends with a space.)
    const values = new RegExp('^' + names.map(n => ` ${n}=("(?:[^"\\\\]|\\\\.)*"|(?!")[^]*?)`).join('') + (text.endsWith(' ') ? ' ' : '$')).exec(message.slice(head.index + head[0].length));
    if (!values) return message;
    const shown = values.slice(1).map(v => { try { return v[0] === '"' ? fullText(JSON.parse(v), list) : v; } catch { return v; } });
    return message.slice(0, head.index) + `E${head[1]} ` + text.replace(/\0(\d+)\0/g, (_, i) => shown[i]!)
        + fullText(message.slice(head.index + head[0].length + values[0].length), list);
}

/** Puts the full texts into a message of a worker: a warning (`msg`), an error event (`message`) or a failed request (`error`). */
export function fullTexts(data: Record<string, unknown> | null): void {
    for (const k of ['msg', 'message', 'error']) if (typeof data?.[k] === 'string') data[k] = fullText(data[k]);
}
