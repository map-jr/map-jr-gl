// The npm install of test/nuxt.mjs and test/frameworks.mjs, with at most three tries. It takes the releases that are some hours old
// (`--before`), which holds for the dependencies of the dependencies too, and not for a package from a file. npm can name a release
// before it serves it, and it then answers with ETARGET or with a 404 for the tarball (#5777, #6050). The last failure is thrown,
// after the output of npm. When a range starts at a release that is younger, npm fails (ETARGET, "with a date before") instead of
// taking an older one. When the second try fails, the third takes the newest releases, so a pull request that raises a range to a
// release of today passes.
// npm also leaves out an optional dependency that it does not find and reports success. A release that is half published at that
// time then has no binary for this platform (#5957), and the next try takes releases that are one hour older. The try after that
// goes back, because the hour can end between a package and its binary. A release that still lacks its binary hours later is not
// replaced by an older one, so the checks of the caller find it.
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

// A release is complete on npm within minutes (the failures of #6050 came 2 to 4 minutes after one), so 3 hours is a wide margin.
const HOURS = 3;

/** The arguments of `npm` for the releases that are `hours` old at the time `now`, or for the newest releases when `hours` is 0. */
export const installArgs = (packages, hours, now = Date.now()) =>
    ['install', '--no-package-lock', ...hours ? [`--before=${new Date(now - hours * 3600000).toISOString()}`] : [], ...packages];

export async function npmInstall(packages, cwd, wait = 30000) {
    for (let attempt = 1, hours = HOURS; ; attempt++) {
        let problem;
        try {
            execFileSync('npm', installArgs(packages, hours), {cwd, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', timeout: 480000});
            const lacks = missingBinaries(cwd);
            if (!lacks.length) return;
            problem = `npm left out ${lacks.join(', ')}`;
            // The caller goes on after the last try: its checks fail when it needs the binary.
            if (attempt === 3) return console.log(`${problem} in each of 3 tries.`);
            hours = hours === HOURS ? HOURS + 1 : HOURS;
            // npm does not add a left out package to a tree that it has installed.
            rmSync(path.join(cwd, 'node_modules'), {recursive: true, force: true});
        } catch (error) {
            console.log(error.stdout ?? '');
            if (attempt === 3) throw error;
            problem = 'npm install failed';
            hours = attempt === 2 ? 0 : HOURS;
        }
        console.log(`${problem} (try ${attempt} of 3). The next try comes in ${attempt * wait / 1000} s and takes ${hours ? `releases that are ${hours} hours old` : 'the newest releases'}.`);
        await new Promise(r => setTimeout(r, attempt * wait));
    }
}
