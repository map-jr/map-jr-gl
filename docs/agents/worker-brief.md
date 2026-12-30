# Brief for a worker on one issue

You are one of several workers, each in its own git worktree. `CLAUDE.md` has the rules (definition of done, writing);
this brief has the steps.

## Steps

1. Read the issue: `gh api repos/map-jr/map-jr-gl/issues/N` (and `…/N/comments`), or `mcp__github__issue_read` where
   `gh` is missing. Start at the files and lines that your prompt names; do not survey the repository. Check that the
   fault is still on `origin/main`. If it is fixed, change nothing and report the commit. For a cluster issue (one root
   cause with a list "Symptoms"), read each symptom issue too. Find the shared cause before you build, and fix the cause
   rather than each symptom on its own. For an issue with the label `unverified`, reproduce the fault before you build,
   and read what MapLibre GL JS does in `node_modules/maplibre-gl/dist/maplibre-gl-dev.mjs`: an issue can name a
   property that MapLibre GL JS declares and never reads (#1692, #1695), or the reverse of the fault (#1735). Report
   another cause; do not build to the text.
2. `git fetch origin main && git checkout -b <branch> origin/main && pnpm install --frozen-lockfile && pnpm install --frozen-lockfile --dir website`.
   The packages of `website/` take about 5 s, and without them `pnpm test` fails in `comment-reflow.test.ts` and
   `pnpm test:consistency` checks less than CI does (#1296).
3. Make the smallest change that resolves the issue, with a test that fails without it. Do the parts that your prompt
   names, and leave out a part that is large or needs the owner. For a bundle of small fixes (up to four, each of a line
   or two), make one commit and one test for each issue, run the new tests without the fixes, and write `Fixes #N` for
   each issue in the body of the pull request.
4. Run the new test against the code without the fix, and give both results in the report:
   `node scripts/agents/without-fix.mjs -- <command>`. It runs the command in a temporary copy where `src/`, `build.mjs`
   and `scripts/private-names.mjs` are as on `main` (`--paths` changes the list), builds the copy first (`--no-build`
   skips that), links the folders of `.cache/`, and removes the copy afterwards. The arguments reach the command without
   a shell, so `-- sh -c '…'` keeps its quoting. Do not use `git stash`.
5. Run `pnpm build && pnpm test`. When the change can affect a browser test, run the suite that covers it:
   `node scripts/agents/suite.mjs test/host.mjs` (or `test/interact.mjs`, `test/vue.mjs`, `test/react.mjs`,
   `test/loading.mjs`). It builds what is stale, starts its own demo server on a free port, prints the counts and the
   `FAIL` lines, and stops the server. When Playwright is missing, it prints the command that installs it. At most two
   suites run at once on one machine, over all worktrees. A suite that must wait prints
   `suite.mjs: waiting for a free slot` and starts when a slot is free. The suite has no limit of time. When it stops (a
   signal, SIGKILL), its output so far is in `.cache/agents/`, and a signal also prints the counts.
   `SUITE_LIMIT=<seconds>` stops it with that summary (exit code 124); set it only when you run the suite in the
   foreground under a Bash timeout. A demo server that you start yourself (`PORT=… node demo/serve.mjs`) gets a port of
   its own, and you stop it by its process id. Do not use `pkill -f demo/serve.mjs` or a similar pattern: it also stops
   the servers of the suites of other workers on the machine. A change of placement, of the engine or of
   `src/engine/gl.ts` runs both `test/host.mjs` and `test/interact.mjs`, because CI runs both (#1074). Before a push,
   also run `pnpm test:consistency`. It runs `scripts/messages.mjs --check`, which checks each message text of `src/`.
6. When the change can change what a map draws (a style property, placement, a shader, the building of tiles), run the
   render tests of the groups that it touches with and without the change
   (`node test/conformance/render.mjs --filter='<regex>'`), and give the counts of match, near and differ. The run
   prints `WORSE:` for a test that is worse than its line in `test/conformance/render-tests.json` and `BETTER:` for a
   test that is better, and it fails when a test is worse. To record the tests that your change moves, run the same
   command with `--write`: it rewrites the lines of the tests of that run in `render-tests.json` and leaves the other
   lines as they are. Commit that file; a full run is not needed, and no total or floor is committed (the floor is the
   count of lines `match`; #1915). A line gives the status that the render job of CI gives, and a run on another machine
   can differ for a test near a limit: check such a test alone (`--filter='^<id>$' --list` prints its percentage), and
   take its line from the `BETTER:` or `WORSE:` lines of CI when the two differ. `--write` does not write a line that is
   worse (match to near or differ, near to differ, any to error or skipped) unless `--lower=<id,id>` names the test. A
   pull request that commits a worse line lowers the floor: give the reason in it, leave it open, and write "Needs
   owner" in your report. The one exception is a line from `near` to `differ` that meets every condition of "A worse
   line of a render test that needs no owner" in `docs/development.md`: list it with its percentages on `main` and on
   the branch (three runs each) and the issue of the fault under it, and write "Needs owner: no (worse line within 0.5
   points)". Run render tests and pixel checks on the Chromium build that CI uses, which is the build that the installed
   Playwright pins. The cloud VM has an older build in `/opt/pw-browsers`, which `test/launch.mjs` takes when the pinned
   build is missing, and that build counts some tests differently (`text-local-glyphs/cjk` is a match there and near in
   CI; #1483). Install the pinned build once with
   `PLAYWRIGHT_BROWSERS_PATH=/home/user/map-jr-gl/.cache-pw pnpm exec playwright install chromium` (about a minute), and
   set the same `PLAYWRIGHT_BROWSERS_PATH` for every run. `scripts/agents/suite.mjs` and `test/launch.mjs` use the build
   in `.cache-pw` of the checkout (or of the main checkout from a worktree) when it is installed and
   `PLAYWRIGHT_BROWSERS_PATH` is not set, and `suite.mjs` prints a line `chromium: <file> (…)` that says which build
   runs and, for the image's build, how to install the pinned one. They download nothing. A full run writes the two
   result files only on the pinned build. Do not run the other conformance tools (example pages, plugins, styles) unless
   your prompt asks.
7. Commit, `git push -u origin <branch>`, and open a pull request against `main` that follows
   `.github/pull_request_template.md`, says `Fixes #N`, and ends with the attribution line that your session
   instructions give. In a cloud session use
   `gh api repos/map-jr/map-jr-gl/pulls -f title=… -f head=<branch> -f base=main -F body=@file`, because `gh pr create`
   needs GraphQL, which is blocked there. Elsewhere `gh pr create --repo map-jr/map-jr-gl --base main` works. Write
   `Part of #N` only when your prompt says that the issue is a tracking issue. For a cluster issue, the body says
   `Fixes #N` for the cluster issue and for each symptom issue that a test of the pull request shows fixed, and it names
   each symptom that the fix leaves. Then stop. The coordinator may send you a CI failure to fix on the same branch. A
   pull request does not run `render` or Safari. After you open it, add the label `run: render` when the change touches
   what a map draws, text or `src/server/`, and `run: safari` when it touches the choice of the renderer, the workers or
   the canvas ("Jobs started by a label" in `docs/development.md`), and give the result in the report.

## Rules

- Do not add a design document, or any other working document, to `docs/`. A design goes into the body of its issue, or
  into a tracking issue with one issue for each part. A worker does not edit issues: put the design into the pull
  request and write "Design for #N" in the report, and the coordinator moves it into the issue.
- The user docs show how to use the library, in the fewest words. A fix usually changes no page, and a new option
  usually gets one row. Do not document the edge case that you fixed. `docs/style-guide.md` has the rules, and
  `node scripts/docs-prose.mjs` checks them.
- The user docs, the example pages and the comments of the examples say what this library does. They do not say that a
  property or an option has no effect or fails in MapLibre GL JS; only `docs/migrate/maplibre-differences.md` and
  `docs/development/maplibre-behavior.md` compare the two.
- Put a new check of `test/host.mjs` or of `test/interact.mjs` next to the checks of the same feature, not at the end of
  a section: checks that several pull requests add at the same line conflict with each other. The checks of
  `test/interact.mjs` are in the files of `test/interact/`, one for each area; the table in "Where a check of
  `test/interact.mjs` goes" in `docs/development.md` says which file has which feature. A run of a few areas is
  `node scripts/agents/suite.mjs test/interact.mjs .cache/shots --area=<name>,<name>`; run the whole suite before a
  push.
- Do not write "close", "closes", "fix" or "fixes" before an issue number in the body of a pull request unless that pull
  request closes it: GitHub reads "does not close #N" as a closing keyword (#1602 was closed this way).
- A fault that your own change causes is not a "Found" line: fix it in your pull request, with a check (#1071).
- Measure the size before the change on `origin/main` (`pnpm test:size` in the copy of `without-fix.mjs`, or in a
  worktree of `origin/main`); do not write "not measured". For a change of less than about 1 KB, build both with
  `COMPACT=0 pnpm build`, because the step that chooses names (`scripts/compact.mjs`) moves the size of a file by
  itself.
- A file with the decision `wontfix` in `test/conformance/render-expectations/` needs the owner: write it under "Needs
  owner".
- A new text or check kind of `src/page/mistakes.ts` takes the number of its issue (the comment above `texts[30]` says
  how). Do not take the next free number: another branch takes it too.
- A test that fails locally but passes in the `checks` and `browser` jobs of `main` is load on this machine. Say so in
  the report, and do not change the test for it. A test that fails in CI too is a fault.
- Bring your branch up to date with `node scripts/agents/merge-main.mjs`, not with a bare `git merge origin/main` or a
  rebase that squashes it into one commit. The script merges `origin/main`, writes again each generated block or file
  that is in conflict (the reference tables, the example pages, the lines of `render-tests.json`), commits the merge,
  and stops with a list of the files when a conflict is outside generated text (#1863). It runs the copy of itself that
  `main` has (#1928). A branch from before that change runs the copy of `main` by hand with
  `git fetch origin main && git show origin/main:scripts/agents/merge-main.mjs | MERGE_MAIN_RUN=1 node --input-type=module -`.
  After a merge, a rebase or a force-push, check that `git diff origin/main...HEAD -- src` has only your lines.
- Four switches help to reproduce faults in Chromium: `CPU_THROTTLE=<rate>` (in `test/host.mjs` and
  `test/interact/setup.mjs`) slows the page as a loaded CI runner does, `NO_WORKER_WEBGL=1` (in `test/launch.mjs`) takes
  WebGL away from workers, as in WebKit on Linux and Windows, and `NO_OFFSCREENCANVAS=1` (in `test/launch.mjs`) removes
  `OffscreenCanvas` from the page and the workers, as in WebKit on Windows, and `SWIFTSHADER=1` (in `test/launch.mjs`)
  draws WebGL in software on macOS and Windows, as CI does on Linux.
- `node test/conformance/render.mjs --help` prints its options. An argument that it does not know, or `--list` without
  `--filter`, stops it with that text.
- `gh pr edit` fails on this repository; change the body of your pull request with
  `gh api -X PATCH repos/map-jr/map-jr-gl/pulls/N -F body=@file`. In cloud sessions GraphQL is blocked, so
  `gh issue view`, `gh pr view` and `gh pr list` fail too: use `gh api` REST for everything.
- A check that navigates uses its own page, so that it does not break the checks after it. A check waits for the value
  that it measures, not for a proxy of it (a label, "non-empty", an earlier state; #1366 took three rounds this way).
  `pnpm test:consistency` warns when a new check compares a measured time with a fixed upper bound
  (`scripts/timing-lint.mjs`, #1930), because a loaded CI runner takes longer than this machine. For a fix of a check
  that fails in some runs, give in the pull request the local runs of the check alone under load (for example two CPU
  burners on 4 cores): the number of runs and the failures before and after the fix. Add the label `run: interact` or
  `run: host` to the pull request to run the job of the check on demand (#4417), three times, and give the results in
  the pull request. Add the label again as soon as the workflow has removed it: the runs run beside each other.
- A new check that runs in a browser must survive a loaded runner:
  - Judge each report of the worker renderer at the time of its own frame (`cameraAt`, or a `render` listener), not at
    the time of reading. A loaded runner delivers a report up to about 1.6 s after its frame (#4713, #4707).
  - Do not read state after `await toBlob()` and assume that it belongs to the image: a busy `requestAnimationFrame`
    delays the Blob by more than a second (#4707).
  - A timeout is no reading. Read again, or fail with a message that says the read timed out, and never compare a
    placeholder value such as "none" (#4717).
  - Check the precondition of a synthetic gesture apart from its result, such as the speed of a throw or the time of a
    press. Repeat the gesture when the precondition is not met, and show that a real fault still fails the check (#4415,
    #4726).
  - Before the pull request, run the new check about 5 times with `CPU_THROTTLE=6 SWIFTSHADER=1`, on both renderers.
- Measure the size of `main` and of your branch on the same machine, with the same build. Two workers' numbers for the
  worker file of `main` differed by 183 bytes on one day, and only numbers from one build on one machine can be compared
  (#4720).
- Run the cause before you report it, and log the value that explains the failure. A cause that you only read is marked
  "read" (#4724).
- Test a change of `src/labels/` on Mercator, on the globe and on a flat projection that is not conformal, each at pitch
  0 and at a high pitch (#4714).
- A change to the fallback from the worker or to a restart has a check that clicks during the switch (#4720, #4721).
- An error in a run of the script that you changed is not "the network" until it reproduces on `main`.
- A "Found" line marked "read" is a hypothesis: check its premise with one command before you write it.
- A worker has no Agent tool. A task that needs an independent agent run (the migration prompt of #1122, a review) is
  started by the coordinator: prepare the inputs (a baseline project, a checker script) and hand them back.
- Make an extra worktree with `git worktree add` under `.claude/worktrees/`, so that
  `scripts/agents/clean-worktrees.mjs` finds it.
- To compare the look of your branch with `main` and MapLibre GL JS, run
  `node scripts/agents/compare.mjs <your worktree>` in a built checkout of `main`; `--shots <dir>` writes the
  screenshots of three maps side by side.
- For a change of the look, the pull request has screenshots of what users see first (JavaScript off, or before the map
  loads) at 390, 1024 and 1440 px, and a geometric check of one known feature before and after.
- Start the name of each file that you write to the shared scratchpad with your branch name.
- Do not leave a process running when you stop. `suite.mjs` stops its server; stop any server that you start yourself in
  the same command.

## On the owner's Mac (`uname` prints Darwin)

- The shell sets `BROWSER=open` (`test/launch.mjs` and `suite.mjs` use `chromium` then), aliases `cp` to `cp -i` (write
  `command cp`), and sets `noclobber` (write `>|` to replace a file, and `2>|` for the error output).
- Run each suite with `SUITE_SLOTS=4`. A suite takes 13 to 30 minutes while other workers build, so start it in the
  background and go on with what does not need its result.
- Headless Chromium draws WebGL in software. Playwright's WebKit draws on the GPU.
- An iOS Simulator can open a page of your server: `xcrun simctl openurl booted http://localhost:<port>/…`.
- The scores of `pnpm test:render-server` for text differ on macOS from CI's, because Chromium on macOS ignores the
  `fonts.conf` of the suite. When your change can move the score of a fixture with text, or the job `render` of the
  merge queue printed `WORSE:` for one, score it with `scripts/agents/render-server-linux.sh '<filter>'`
  (`--ref=<commit>`, `--save=<dir>`, `--write`; `--help` prints them). It runs the suite in a container like the job
  `render` of CI (Ubuntu 26.04, 4 CPUs) and gives CI's scores; start OrbStack first with `open -a OrbStack`. The first
  run builds the image once (a few minutes), and a later run of 29 fixtures took 21 s. On 2026-12-07 it gave CI's score
  of each of those fixtures to 0.1 points, so a line that it writes with `--write` is CI's line.

## Report (your final message; at most 12 lines, no preamble)

- PR: <url>
- Changed: <one or two sentences>
- Ran: <commands and results with numbers, including the run without the fix>
- Size: <bytes gzip of each built file that changed, before and after, from `pnpm test:size`>
- Not checked: <what>
- Needs owner: <no | yes, because …>
- Left of the issue: <the text that the body of the issue should have after the merge, or "nothing"; for a cluster
  issue, each symptom that the fix does not resolve, with its cause>
- Found: <faults seen elsewhere, one line each: a title of about 80 characters | `file:line` | "ran" or "read">. A P3
  symptom of a cause that has a cluster issue starts with "Symptom of #N:".
