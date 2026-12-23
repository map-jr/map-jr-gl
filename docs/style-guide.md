# Style guide for the docs

For everyone who writes `docs/guide/`, `docs/examples/`, `docs/reference/`, `docs/migrate/`, the README, the comments
of `examples/` or a TSDoc comment. `node scripts/docs-prose.mjs` and `node scripts/docs-lint.mjs` check most
of it on the pages of those four folders.

## The reader

A developer who wants one thing now. They skip to the code, copy it, change it and leave. They have not seen the
source and do not want to.

## Show how to use it

Write what the reader types and what they get. Leave out how the library does it.

For each sentence, ask: **would the reader write different code without it?** If not, delete it. Keep the
reason for a choice and the situation in which someone needs it: they are how the reader decides.

These never go into the user docs, however true they are:

- how the library works inside: tiles, workers, buffers, frames, comparisons, what loads when
- a case that one application in a hundred meets
- the warning or error for a mistake (the message already explains itself)
- history, measurements, test evidence, issue numbers
- what MapLibre GL JS does or lacks, except in `docs/migrate/`, in `docs/reference/maplibre-*.md` and in the introduction of
  a guide (see "Voice")
- how the types are built ("extends", "is a union of")
- how to do something that works the same on a page without a map, such as a service worker
- what every developer assumes: an unknown key does nothing, a required field is required
- Nuxt auto-imports
- anything another page already says: link to it

A limit or a cost stays only when a correct program can hit it. Write it as what the user sees.

| Before | After |
|---|---|
| The map compares each value by identity. To change the data, pass a new object: a change inside the old object has no effect. | To change the data, pass a new object. |
| `getSource` returns the source, or `undefined` for an id that the style does not have, as in MapLibre GL JS. | Returns the source with this id, or `undefined`. |
| Yes, in one app: old pages can stay on the compat entry while new ones use the main API. | Both entries can run in the same app, so you can move an existing app one page at a time. |
| When the user asks for reduced motion (`prefers-reduced-motion: reduce`), the layer keeps the first of the two values, unless the item has `essential: true`. | With reduced motion on, the layer stays at the first value. Set `essential: true` to animate anyway. |

## Voice

The docs sound like someone who knows the library well and is explaining it to a colleague. State facts plainly, and give
the reason when it helps the reader choose. [Markers and popups](guide/markers-and-popups.md) is the model for a guide.

**Plan the page before you write it.** Do not edit the old page sentence by sentence. List what a reader comes to do, put
the most common task first, and start with the least code that does it. Leave out what is not a step to one of those tasks.

**Start from MapLibre.** When a guide is about a feature of MapLibre, its introduction says that the feature works as it
does in MapLibre, and then names what Map Jr. adds. The rest of the page does not compare the two:

> Map Jr. supports all the terrain features of MapLibre. […] Map Jr. also has built-in support for contour lines, which it
> draws from the same elevation data.

**Explain the code.** Most of a page is code, and the text exists to make it clear. Say what the reader is about to add.
After the code, explain only the names that a newcomer cannot guess, and what happens without an option:

> The default pin is 41 pixels tall, so an `offset` of `[0, -41]` places the popup above it.

The reader sees one tab of a group. The text explains the code of the main API. When another variant works in another way,
put that fact into a comment in the code of that variant, next to the line that it explains. The code of an example has the
comment in `examples/`. Where the variant has no tab, name its API in the text: "With the MapLibre compat entry, …". Do not
write "in the MapLibre code".

A reference entry has less room. It says what the option sets, when to use it, the default, and what the other value
changes.

- Write complete sentences, without contractions. Only a reference entry can start with its verb: "Sets…", "Returns…".
- One idea in each sentence, at most 25 words. Connect sentences with "so", "because" and "when", and do not leave the
  reader to guess how two facts belong together.
- Say what a thing is for before you say how to set it. Give the default, and what the other value changes.
- Do not coach ("Think of the map as…"), ask questions ("Starting something new?") or give an opinion.
- Do not cut a sentence to a label ("Supports 100,000 markers."). If a sentence is worth its place, finish it.
- Use "you" for the reader. People who look at the map are "people" or "the user".
- Let the subject be what the sentence is about: the pin, the popup, the reader. When every sentence starts with "The
  map", rewrite some of them. The passive is fine when nobody cares who acts: "a label is hidden".
- Use the word that developers search for: attribution, popup, pitch, hash, render.
- Repeat the name of a thing instead of "it", "one" or "there" when the reader has to look back. Write "Without
  `anchor: 'bottom'`, the center of the pin is at the position", and not "Without it, the center of the pin is there".
- Name a value by what it is ("an SVG string"), not by how the code recognizes it.
- When two settings conflict, say which one wins: "`view` overrides `initialView`".
- When you say that something does not happen, say how to get it.
- Put a link on the words that it explains. To send the reader to another page, write "See [Render on the server](guide/server-rendering.md)
  to set the size of the picture", and not "[Render on the server](guide/server-rendering.md) has the size of the picture".
- US spelling.

## Length

| | Whole page | Opening | One section |
|---|---:|---:|---:|
| Guide | 1000 words | 80 | 220 |
| Example page | 400 | 80 | 150 |
| Migration | 1000 | 80 | 150 |
| Reference | – | 80 | 150 |

These are limits and not targets. A page that is clear at half the length is done, and a page that lost its reasons is
too short. The opening ends at the first code, table or heading. Code and generated tables do not count. The comments of one
code block have at most 40 words.

`docs/prose-debt.json` lists the pages that are older than these limits. Such a page has a cap: to add a sentence,
cut one. Raising a limit or a cap needs the owner.

## Pages

- **Guide:** how to do the usual tasks of one topic, from the simplest to the most complete. Each task is a short snippet
  with a few sentences. The page ends with a complete example that has every step.
- **Example page** (`docs/examples/`): one goal, in one or two sentences that say what the feature is for. Then the complete
  code, a short text on the lines that are not obvious, and a section for each change that a reader often wants.
- **Reference:** what each member is, its type and its default. Start with what it is for. Show the shape of a value
  as code. No advice.
- **Migration:** numbered steps with code before and after, and tables from the old name to the new one.

Start with the content. No "This page shows…", no list of rules first, no "Overview".

A heading names the task ("Open a popup on click"), the member, or what an example builds ("Example: museums and parks
with a filter"). Do not use a heading that fits every page, such as "Complete example" or "How it works". No level below
`###`.

## Code

- An example runs as pasted: imports, a real URL, setup. The first block of a guide and its complete example are examples,
  and so is the code of an example page.
- Between those two, and after the code of an example page, use snippets: only the lines that the step adds. A snippet names what it takes from an
  earlier block (` ```js uses=map [Map Jr] `), and it must run after that block.
- Show the smallest program that does the job. Leave out the panel, the styling and the error handling that the
  topic does not need.
- Comment only what would surprise the reader. A comment never repeats the line below it or explains the library.
- Use real names (`stations`, `selectedTrail`) and the styles at `https://styles.map-jr.org/1/`: `elevation-zero.json`
  by default, `elevation.json` for terrain.
- The text above a complete example says how its parts work together and what to try. Leave the text out when it would only
  repeat what the example shows ("Each button moves the map to its store.").
- The code of an example page comes from `examples/`. `node scripts/docs-examples.mjs` writes it into the page.

Write one fence for each variant whose code differs, in this order, with the label in bold before it:
`Map Jr`, `MapLibre`, `Vue`, `Nuxt`, `React`, `Svelte`, `<map-jr>`. On the page of a framework, `first=Vue` in the mark of an
example puts that framework first. Install commands use `npm`, `pnpm`, `yarn`, `bun`.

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
   one. It gets a section, a guide or an example page only when it is a task of its own.
2. **A fix of the library usually changes no page.** Do not document the edge case that you just fixed.
3. Run `node scripts/docs-prose.mjs` and `pnpm test:consistency`.
4. Get a review from the agent `docs-editor`. It cuts what the reader does not need, and it completes a sentence that is
   too clipped. It does not add facts or caveats.
5. Check what is left against the source or by running it.
6. Put one before and after of each changed page into the pull request, so that the owner can judge the voice.

When the API needs a paragraph to explain it, the API is the problem. Write the shortest text that is clear, and file an
issue with the label `area: dx`.
