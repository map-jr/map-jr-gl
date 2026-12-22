// The table "Behaviour tests" of the README of the branch bench-results (#4550).
// Usage: node scripts/browsers-readme.mjs <results file>...
// A results file ends with the line "DONE" when the suites ran to their end (workflow "Browsers"). A job that was
// cancelled at its limit has no such line, and its counts are partial, so its row says "not complete".
import fs from 'node:fs'

/** The rows of the table (without its heading) for the results files `[name, text]`. */
export function behaviorRows(files) {
  return files.map(([name, text]) => {
    const lines = text.split('\n')
    const pass = lines.filter((l) => l.startsWith('PASS')).length
    const fail = lines.filter((l) => l.startsWith('FAIL')).length
    const done = lines.includes('DONE')
    const stopped = lines.find((l) => l.startsWith('STOPPED '))
    return done
      ? `| ${name} | ${pass} | ${fail} |`
      : `| ${name} | not complete (${pass} passed, ${fail} failed before the job stopped${stopped ? `; ${stopped.replace(/^STOPPED /, '').replace(/\|/g, '/')}` : ''}) | not complete |`
  })
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:').href) {
  const files = process.argv
    .slice(2)
    .map((f) => [f.replace(/^.*[\\/]/, '').replace(/-tests\.txt$/, ''), fs.readFileSync(f, 'utf8')])
  console.log(behaviorRows(files).join('\n'))
}
