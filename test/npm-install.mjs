// The npm install of test/nuxt.mjs and test/frameworks.mjs, with at most three tries. npm can answer a request with an error for a
// few minutes after the release of a package (a 404 for its tarball, #5777). The last failure is thrown, after the output of npm.
// npm also leaves out an optional dependency that it does not find and reports success. A release that is half published then has no
// binary for this platform (#5957), and the next try takes the releases of one hour ago (`--before`). The try after that takes the
// newest releases again, because the hour can end between a package and its binary. A release that still lacks its binary an hour
// later is not replaced by an older one, so the checks of the caller find it.
import {execFileSync} from 'node:child_process';
import {existsSync, readdirSync, readFileSync, rmSync} from 'node:fs';
import path from 'node:path';

const musl = process.platform === 'linux' && !process.report.getReport().header.glibcVersionRuntime;
const abi = process.platform === 'linux' ? (musl ? 'musl' : 'gnu|glibc|gnueabihf') : 'msvc';
// The end of the name of a binary for this platform, as in `@rollup/rollup-linux-x64-gnu` and `@img/sharp-linuxmusl-x64`. The
// name is all that tells: the `package.json` of a package that is left out is not there to give its `os`, `cpu` and `libc`.
const platform = new RegExp(`[-/](${process.platform}${musl ? '(-musl|musl)?' : ''})-${process.arch}(-(${abi}))?$`);

/** The binaries for this platform that a package in `dir/node_modules` names in `optionalDependencies` and that are not installed. */
function missingBinaries(dir, from = dir) {
    const modules = path.join(from, 'node_modules');
    if (!existsSync(modules)) return [];
    return readdirSync(modules).flatMap(entry => entry.startsWith('@') ? readdirSync(path.join(modules, entry)).map(n => `${entry}/${n}`) : [entry]).flatMap(name => {
        const folder = path.join(modules, name), file = path.join(folder, 'package.json');
        if (name.startsWith('.') || !existsSync(file)) return [];
        const lacks = Object.entries(JSON.parse(readFileSync(file, 'utf8')).optionalDependencies ?? {}).filter(([binary, version]) => {
            if (!platform.test(binary)) return false;
            // The folder that Node.js finds: the nearest `node_modules` from the package up to `dir`.
            for (let at = folder; ; at = path.dirname(at)) {
                const found = path.join(at, 'node_modules', binary, 'package.json');
                if (existsSync(found)) return /^\d/.test(version) && JSON.parse(readFileSync(found, 'utf8')).version !== version;
                if (at === dir) return true;
            }
        }).map(([binary, version]) => `${binary}@${version}`);
        return [...lacks, ...missingBinaries(dir, folder)];
    });
}

export async function npmInstall(packages, cwd, wait = 30000) {
    for (let attempt = 1, older = false; ; attempt++) {
        const before = older ? [`--before=${new Date(Date.now() - 3600000).toISOString()}`] : [];
        let problem;
        try {
            execFileSync('npm', ['install', '--no-package-lock', ...before, ...packages], {cwd, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', timeout: 480000});
            const lacks = missingBinaries(cwd);
            if (!lacks.length) return;
            problem = `npm left out ${lacks.join(', ')}`;
            // The caller goes on after the last try: its checks fail when it needs the binary.
            if (attempt === 3) return console.log(`${problem} in each of 3 tries.`);
            older = !older;
            // npm does not add a left out package to a tree that it has installed.
            rmSync(path.join(cwd, 'node_modules'), {recursive: true, force: true});
        } catch (error) {
            console.log(error.stdout ?? '');
            if (attempt === 3) throw error;
            problem = 'npm install failed';
            older = false;
        }
        console.log(`${problem} (try ${attempt} of 3). The next try comes in ${attempt * wait / 1000} s${older ? ' and takes the releases of one hour ago' : ''}.`);
        await new Promise(r => setTimeout(r, attempt * wait));
    }
}
