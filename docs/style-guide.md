# Style guide for the docs

For everyone who writes `docs/guide/`, `docs/recipes/`, `docs/reference/`, `docs/migrate/`, the README, the comments
of `examples/` or a TSDoc comment. `node scripts/docs-prose.mjs` and `node scripts/docs-lint.mjs` check most of it on the pages of
those four folders.

## The reader

A developer who wants one thing now. They skip to the code, copy it, change it and leave. They have not seen the
source and do not want to.

## Show how to use it

Write what the reader types and what they get. Leave out how the library does it.

For each sentence, ask: **would the reader write different code without it?** If not, delete it. When in doubt,
delete it. A question that nobody asks needs no answer in the docs.

These never go into the user docs, however true they are:

- how the library works inside: tiles, workers, buffers, frames, comparisons, what loads when
- a case that one application in a hundred meets
- the warning or error for a mistake (the message already explains itself)
- history, measurements, test evidence, issue numbers
- what MapLibre GL JS does or lacks, except in `docs/migrate/` and `docs/reference/maplibre-*.md`
- how the types are built ("extends", "is a union of")
- what every developer assumes: an unknown key does nothing, a required field is required
- Nuxt auto-imports
- anything another page already says: link to it

A limit or a cost stays only when a correct program can hit it. Write it as what the user sees.

| Before | After |
|---|---|
| The map compares each value by identity. To change the data, pass a new object: a change inside the old object has no effect. | To change the data, pass a new object. |
| `getSource` returns the source, or `undefined` for an id that the style does not have, as in MapLibre GL JS. | Returns the source with this id, or `undefined`. |
| When the user asks for reduced motion (`prefers-reduced-motion: reduce`), the layer keeps the first of the two values, unless the item has `essential: true`. | With reduced motion on, the layer stays at the first value. Set `essential: true` to animate anyway. |

## Voice

- Talk to the reader: "you", "your map", "Pass…", "Set…". "The user" is the person who looks at their map.
- Short sentences, one idea each, at most 25 words. Contractions are fine.
- Say what to do, then what happens. Skip "in order to", "note that", "it is possible to".
- Use the word that developers search for, and use it every time: attribution, popup, pitch, hash, render.
- Name a value by what it is ("an SVG string"), not by how the code recognizes it.
- When two settings conflict, say which one wins: "`view` overrides `initialView`".
- When you say that something does not happen, say how to get it.
- Put a link on the words that it explains. A sentence that only points somewhere is a "See also" item.
- US spelling.

## Length

| | Whole page | Opening | One section |
|---|---:|---:|---:|
| Guide | 1000 words | 50 | 150 |
| Recipe | 300 | 50 | 150 |
| Migration | 1000 | 80 | 150 |
| Reference | – | 80 | 120 |

The opening ends at the first code, table or heading. Code and generated tables do not count. The comments of one code block have at most 40 words.

`docs/prose-debt.json` lists the pages that are older than these limits. Such a page has a cap: to add a sentence,
cut one. Raising a limit or a cap needs the owner.

## Pages

- **Guide:** how to do the usual tasks of one topic. One line, code, then the one thing that trips people up.
- **Recipe:** one goal and complete code. Then up to five points on the lines that are not obvious, and variations.
- **Reference:** what each member is, its type and its default. Start with what it is for. Show the shape of a value
  as code. No advice.
- **Migration:** numbered steps with code before and after, and tables from the old name to the new one.

Start with the content. No "This page shows…", no list of rules first, no "Overview".

A heading names the task ("Open a popup on click") or the member. No level below `###`.

## Code

- An example runs as pasted: imports, a real URL, setup. Only a block under "Variations" of a recipe is a fragment,
  and it changes the example above it.
- Show the smallest program that does the job. Leave out the panel, the styling and the error handling that the
  topic does not need.
- Comment only what would surprise the reader. A comment never repeats the line below it or explains the library.
- Use real names (`stations`, `selectedTrail`) and the styles at `https://styles.map-jr.org/1/`: `elevation-zero.json`
  by default, `elevation.json` for terrain.
- The code of a recipe comes from `examples/`. `node scripts/recipes.mjs` writes it into the page.

Write one fence for each variant whose code differs, in this order, with the label in bold before it:
`Map Jr`, `MapLibre`, `Vue`, `Nuxt`, `React`, `Svelte`, `<map-jr>`. Install commands use `npm`, `pnpm`, `yarn`, `bun`.

````markdown
**Vue**

```vue [Vue]
````

## Tables and callouts

- A table cell holds a value or one sentence, at most 200 characters.
- Use `> [!WARNING]` for what breaks code or loses data, `> [!NOTE]` for what changes the code that you write, and
  `> [!TIP]` for a shortcut. At most two on a page.

## TSDoc

The first sentence of a comment is a row of the reference and the text that an editor shows. Say what the member
does for the user, in one sentence. Add `@default`, and `@param` where the name is not enough.

## Changing the docs

1. **A new feature gets the smallest text that lets someone use it:** its reference row, and an example when it needs
   one. It gets a section, a guide or a recipe only when it is a task of its own.
2. **A fix of the library usually changes no page.** Do not document the edge case that you just fixed.
3. Run `node scripts/docs-prose.mjs` and `pnpm test:consistency`.
4. Get a review from the agent `docs-editor`. It only cuts. A reviewer who finds a sentence unclear deletes it or
   replaces it with a shorter one, and never adds an explanation.
5. Check what is left against the source or by running it.
6. Put one before and after of each changed page into the pull request, so that the owner can judge the voice.

When the API needs a paragraph to explain it, the API is the problem. Write the shortest true sentence, and file an
issue with the label `area: dx`.
