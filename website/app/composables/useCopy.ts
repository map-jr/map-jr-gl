// Copies a text to the clipboard from a click. `copied` names the last copy for two seconds, so that its button can show
// "Copied". The home page uses it for the install command and for the migration prompt (components/home/HomeCopyPrompt.vue).
//
// The write starts inside the click and takes the text as a promise, as the docs pages do (pages/[...slug].vue): Safari
// refuses a write that starts after an `await` of a fetch. When the copy fails, `fallback` (a URL) opens in a new tab.
export function useCopy() {
    const copied = ref('');
    async function copy(name: string, text: () => Promise<string>, fallback?: string) {
        try {
            if (typeof ClipboardItem !== 'undefined' && navigator.clipboard.write) {
                await navigator.clipboard.write([new ClipboardItem({'text/plain': text().then(value => new Blob([value], {type: 'text/plain'}))})]);
            } else {
                await navigator.clipboard.writeText(await text());
            }
            copied.value = name;
            setTimeout(() => { if (copied.value === name) copied.value = ''; }, 2000);
        } catch (error) {
            console.warn(`[map-jr site] "${name}": the copy failed${fallback ? `, so the page opens ${fallback}` : ''}.`, error);
            if (fallback) window.open(fallback, '_blank');
        }
    }
    return {copied, copy};
}

// The migration prompt: the `text` block of docs/migrate/from-maplibre.md, which /raw/ serves, without its page.
export const migrationPromptUrl = '/raw/migrate/from-maplibre.md';
export async function migrationPrompt() {
    const text = await $fetch<string>(migrationPromptUrl, {responseType: 'text'});
    return /^```text\n([\s\S]*?)\n```$/m.exec(text)?.[1] ?? text;
}
