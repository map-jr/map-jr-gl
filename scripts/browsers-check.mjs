// Fails when a run of the behavior tests of the workflow "Browsers" has a failure that is not in
// test/browsers-known-failures.txt, or has no results (#704).
// Usage: node scripts/browsers-check.mjs <browser> <file of results>... (the files have the lines "PASS" and "FAIL")
import fs from 'node:fs'
import path from 'node:path'

const [browser, ...files] = process.argv.slice(2)
if (!browser || !files.length) {
  console.error(
    'usage: node scripts/browsers-check.mjs <browser> <results file>...',
  )
  process.exit(2)
}
const known = fs
  .readFileSync(
    new URL('../test/browsers-known-failures.txt', import.meta.url),
    'utf8',
  )
  .split('\n')
  .filter((l) => l.trim() && !l.startsWith('#'))
  .map((l) => l.split('|').map((s) => s.trim()))
  // The first field is "<browser>", "<browser>@<system>" (the name of the results file starts with the system, such as
  // darwin), and " [main]" or " [worker]" after it limits the line to the checks of that renderer.
  .map(([where, prefix, reason]) => {
    const m = /^(\w+)(?:@(\w+))?(?: \[(main|worker)\])?$/.exec(where)
    if (!m || !prefix || !/^#\d+$/.test(reason ?? '')) {
      console.log(
        `::error::test/browsers-known-failures.txt: the line "${where} | ${prefix}" is not "browser[@system][ [renderer]] | start of the name | #issue"`,
      )
      process.exit(2)
    }
    return { browser: m[1], system: m[2], renderer: m[3], prefix }
  })
  .filter((e) => e.browser === browser)

let bad = 0
let passed = 0
let knownCount = 0
for (const f of files) {
  if (!fs.existsSync(f)) {
    console.log(
      `::error::${f}: no results file, the test run did not start or did not print`,
    )
    bad++
    continue
  }
  const lines = fs.readFileSync(f, 'utf8').split('\n')
  const pass = lines.filter((l) => l.startsWith('PASS')).length
  passed += pass
  if (!pass) {
    console.log(`::error::${f}: no check passed, the test run did not work`)
    bad++
  }
  for (const l of lines.filter((l) => l.startsWith('FAIL'))) {
    const [, renderer, name] = /^FAIL\s+(?:\[(main|worker)\] )?(.*)$/.exec(l)
    const isKnown = (e) =>
      name.startsWith(e.prefix) &&
      (!e.system || path.basename(f).startsWith(e.system + '-')) &&
      (!e.renderer || e.renderer === renderer)
    if (known.some(isKnown)) knownCount++
    else {
      bad++
      console.log(`::error::${browser}: new failure: ${name.slice(0, 200)}`)
    }
  }
}
console.log(
  `${browser}: ${passed} passed, ${knownCount} known failures (test/browsers-known-failures.txt), ${bad} new`,
)
process.exit(bad ? 1 : 0)
