// The markdown of a page with the code of one variant, /raw/<page>.<variant>.md (website/build/raw.ts, #5363).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {rawOfVariant} from '../../website/build/raw.ts';
import {shownVariant, variantOfLabel, variants} from '../../website/build/variants.ts';

const slugs = variants.map(variant => variant.slug);
/** The labels of the fences of a page, by group: a group ends at any other text. (Written apart from rawOfVariant.) */
function groups(markdown: string) {
    const found: string[][] = [];
    let open = '', group: string[] | undefined;
    for (const line of markdown.split('\n')) {
        const mark = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
        if (open) { if (mark && mark[1]!.startsWith(open) && !mark[2]!.trim()) open = ''; continue; }
        if (mark) {
            open = mark[1]!;
            const variant = variantOfLabel(mark[2]!.match(/\[(.+)\]\s*$/)?.[1]);
            if (variant?.set.id !== 'code') group = undefined;
            else if (group) group.push(variant.slug);
            else found.push(group = [variant.slug]);
        } else if (line.trim() && !/^\*\*.+\*\*$/.test(line.trim())) group = undefined;
    }
    return found;
}

test('a page keeps the code of the variant, its label and all text', () => {
    const page = '# Title\n\nText.\n\n**Map Jr**\n\n```js [Map Jr]\nmain\n```\n\n**Vue**\n\n```vue [Vue]\nvue\n```\n\nMore.\n\n```sh\nnpm install\n```\n';
    assert.equal(rawOfVariant(page, 'vue'), '# Title\n\nText.\n\n**Vue**\n\n```vue [Vue]\nvue\n```\n\nMore.\n\n```sh\nnpm install\n```\n');
    // Nuxt shows the code of Vue, and Svelte the first one of the group.
    assert.equal(rawOfVariant(page, 'nuxt'), rawOfVariant(page, 'vue'));
    assert.match(rawOfVariant(page, 'svelte'), /\*\*Map Jr\*\*\n\n```js \[Map Jr\]\nmain\n```\n\nMore\./);
});

test('a label inside code is code, and a group of package managers stays', () => {
    const code = '````markdown\n**Vue**\n\n```vue [Vue]\nx\n```\n````\n', managers = '**npm**\n\n```sh [npm]\na\n```\n\n**pnpm**\n\n```sh [pnpm]\nb\n```\n';
    assert.equal(rawOfVariant(code + '\n' + managers, 'react'), code + '\n' + managers);
});

test('each group of each page of the docs keeps exactly one block, the one that the site shows', () => {
    const docs = new URL('../../docs/', import.meta.url);
    let seen = 0;
    for (const folder of ['guide', 'reference', 'examples', 'migrate']) for (const file of readdirSync(new URL(folder, docs)).filter(name => name.endsWith('.md'))) {
        const page = readFileSync(new URL(`${folder}/${file}`, docs), 'utf8'), all = groups(page);
        seen += all.length;
        for (const slug of slugs) assert.deepEqual(groups(rawOfVariant(page, slug)), all.map(group => [shownVariant(group, slug)]), `${folder}/${file}, ${slug}`);
    }
    assert.ok(seen > 50, `${seen} groups`);
});
