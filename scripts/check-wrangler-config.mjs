// Refuses a configuration of wrangler that names a script ("main") or a build command ("build") at any level, because
// the jobs "deploy" and "preview" of .github/workflows/site.yml run no code of the commit. The file is JSONC: the
// check removes comments and trailing commas, parses it, and reads the keys, so a key that is written with JSON
// escapes (as "main") is found too. Usage: node scripts/check-wrangler-config.mjs <file>...
import {readFileSync} from 'node:fs';

const forbidden = new Set(['main', 'build']);

/** Removes comments and trailing commas from JSONC text and leaves strings as they are. */
export function stripJsonc(text) {
  let out = '';
  for (let i = 0; i < text.length; ) {
    const c = text[i];
    if (c === '"') {
      let j = i + 1;
      while (j < text.length && text[j] !== '"') j += text[j] === '\\' ? 2 : 1;
      out += text.slice(i, j + 1);
      i = j + 1;
    } else if (c === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i++;
    } else if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      i = end < 0 ? text.length : end + 2;
    } else {
      out += c;
      i++;
    }
  }
  return out.replace(/,(\s*[}\]])/g, '$1');
}

/** Returns the paths of the forbidden keys in the JSONC text. */
export function forbiddenKeys(text) {
  const found = [];
  const walk = (value, path) => {
    if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${path}[${i}]`));
    else if (value && typeof value === 'object') {
      for (const [key, v] of Object.entries(value)) {
        if (forbidden.has(key)) found.push(path ? `${path}.${key}` : key);
        walk(v, path ? `${path}.${key}` : key);
      }
    }
  };
  walk(JSON.parse(stripJsonc(text)), '');
  return found;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  let failed = false;
  for (const file of process.argv.slice(2)) {
    try {
      const keys = forbiddenKeys(readFileSync(file, 'utf8'));
      if (keys.length) {
        console.log(`::error::${file} has "main" or "build" (${keys.join(', ')}): the jobs deploy and preview do not run code of the commit.`);
        failed = true;
      }
    } catch (error) {
      console.log(`::error::${file} cannot be read as JSONC: ${error.message}`);
      failed = true;
    }
  }
  process.exit(failed ? 1 : 0);
}
