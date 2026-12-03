// Fails when a run of the behavior tests of the workflow "Browsers" has a failure that is not in
// test/browsers-known-failures.txt, or has no results (#704).
// Usage: node scripts/browsers-check.mjs <browser> <file of results>... (the files have the lines "PASS" and "FAIL")
import fs from 'node:fs'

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
  .filter(([b]) => b === browser)
  .map(([, prefix, reason]) => ({ prefix, reason }))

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
    const name = l.replace(/^FAIL\s+/, '').replace(/^\[(main|worker)\] /, '')
    if (known.some((e) => name.startsWith(e.prefix))) knownCount++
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
