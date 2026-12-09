// The page of the messages (docs/reference/messages.md) has its sections in the order of the last two digits of the code,
// so that two pull requests that each add a code do not conflict in git (scripts/messages.mjs, #3257). The site shows
// them in the order of the codes, so this puts the sections between the marks of the page in that order.
const START = '<!-- messages:start -->\n', END = '<!-- messages:end -->';

export function sortMessageSections(markdown: string): string {
    const start = markdown.indexOf(START), end = markdown.indexOf(END);
    if (start < 0 || end < start) return markdown;
    const from = start + START.length;
    const code = (section: string) => +section.match(/^## E(\d+)/)![1]!;
    const sections = markdown.slice(from, end).split(/^(?=## E\d+$)/m).map(part => part.trim()).filter(Boolean);
    sections.sort((a, b) => code(a) - code(b));
    return markdown.slice(0, from) + sections.join('\n\n') + '\n' + markdown.slice(end);
}
