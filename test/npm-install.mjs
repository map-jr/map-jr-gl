// The npm install of test/nuxt.mjs and test/frameworks.mjs, with at most three tries: npm can answer a request with an error for a
// few minutes after the release of a package (a 404 for its tarball, #5777). The last failure is thrown, after the output of npm.
import {execFileSync} from 'node:child_process';

export async function npmInstall(packages, cwd, wait = 30000) {
    for (let attempt = 1; ; attempt++) {
        try {
            execFileSync('npm', ['install', '--no-package-lock', ...packages], {cwd, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', timeout: 480000});
            return;
        } catch (error) {
            console.log(error.stdout ?? '');
            if (attempt === 3) throw error;
            console.log(`npm install failed (try ${attempt} of 3). The next try comes in ${attempt * wait / 1000} s.`);
            await new Promise(r => setTimeout(r, attempt * wait));
        }
    }
}
