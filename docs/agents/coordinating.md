# Notes for a coordinator of several workers

A coordinator is a session that gives issues to workers (subagents) and merges their pull requests. The rules are in
`CLAUDE.md`; the brief that each worker reads is `docs/agents/worker-brief.md`. Change the brief or these notes when
a batch shows a fault in them.

## Several coordinators

- **The owner sets the count of coordinators,** and the coordination issue (#2255) names each one with its work. Since
  2026-11-26 there are three: two take ready issues, and the third does triage of the issues with the
  label `unverified` and opens almost no pull request that changes `src/`. Do not start a further coordinator. The
  limits are shared: the usage limit of the account, the runners of CI, the files that most pull requests change, and
  the time of the owner. From 2026-11-22 to 2026-11-26 the coordinators merged 389 pull requests and closed 398
  issues while 432 new issues were filed, so one more coordinator that takes issues adds issues as fast as it closes them.
- **The coordination issue is the shared state.** It has the work of each coordinator, the holds, the open pull
  requests by coordinator, the open decisions of the owner and the handoffs. Read it before a batch, before a series
  of merges and before a release. Edit your row when your state changes, and add a dated comment of one paragraph
  when a hold starts or ends. A tracking issue stays a list of links.
- **A message to another session only says that the coordination issue changed.** A message can be held or refused,
  so nothing may depend on it. On 2026-11-26 a cloud session started a second cloud session and sent it a message
  with no prompt, and the reply of the second session was refused by the classifier of auto mode ("Unsanctioned
  Communication"). Between the Mac and a cloud session, each message can ask the owner for permission.
- **The limit of pull requests in CI is a total** (see "Merging"). The coordination issue gives each coordinator its
  share of the eight, and a coordinator that needs more asks there.
- **Coordinators split work by files or by issue,** and write the split into the coordination issue before they start
  on it. Issues that change the same file belong to one coordinator: `src/engine/gl.ts` is such a file. The one that takes
  over an issue edits the coordination issue first, and the one that gives it up confirms in a dated comment. Work
  moves only when it has no running worker and no open pull request, and a move does not change the share of CI of a
  coordinator. The count of coordinators and the triage role stay with the owner.
- **The triage coordinator checks for new `unverified` issues in the background** (the owner, 2026-11-27). In a cloud
  session it checks every 55 minutes, so that its context stays in the prompt cache of one hour. A cron schedule
  (`create_trigger`) is refused below one hour, so it cannot give 55 minutes. Instead, the coordinator schedules the
  first check with `send_later` of 55 minutes, and each check first schedules the next one in the same way, with the
  same message. On the Mac it runs `/loop 55m`. Each check lists the open issues with the label `unverified` and
  compares them with its row of the coordination issue. When there are new ones, it starts one triage worker for up
  to about seven issues, corrects or closes each issue by the table of triage (see "Before a batch") and updates its
  row. When a check finds no new issue, it does not write to the coordination issue.
- **A successor of the triage coordinator** finds the pending message of `send_later` of the session that it replaces
  with `list_triggers`, deletes it by its trigger id (`delete_trigger`) and schedules its own first check, so that
  only one session checks. A triage coordinator that ends with no successor deletes its own pending message.

### Handoff

A coordinator hands its work to a new session before its context gets in the way. Its workers do not outlive it: a
subagent that still runs when the session ends is lost, with its report.

- **Hand off at the end of a batch,** when none of your workers runs and each of your pull requests is merged, in the
  merge queue, or listed in the coordination issue. Do not wait for queued pull requests to merge (the owner,
  2026-12-11): the successor checks that they merged and that their issues closed. Do the steps of "After a batch"
  first.
- **Hand off at the next such point** after the first compaction of your context, after a restart of the container, or
  when the session is about a day old. The best point is not measured yet: write the age of the session and what
  went wrong into the entry of the handoff, so that the next change of this rule has numbers.
- **Hand off after about 8 to 10 pull requests are ready** (the owner, 2026-12-10; from 2026-12-08 to 2026-12-10 the
  limit was about 20). Count the pull requests of your row that merged or have auto-merge on since your session
  started. After about the eighth to the tenth, hand off at the next point where your batch ends. You may finish a
  few more when a worker or a pull request is close to done and a handoff would lose its context. Write the count
  into the entry of the handoff.
- **Write the handoff into the coordination issue,** under "Handoff": what the successor takes, each open pull request
  with what it waits for, each question to the owner that has no answer, and what you did not finish. Do not write it
  into a file: a cloud container loses `.cache/`, and "Where a document goes" of `docs/development.md` gives a
  handoff no file.
- **Start one successor, then stop.** In a cloud session, start it with `create_session` on the model of the table
  above; on the Mac, the owner starts it. Its prompt has four lines:

  ```
  You are a coordinator of map-jr/map-jr-gl. Read CLAUDE.md and docs/agents/coordinating.md first.
  Read the coordination issue map-jr/map-jr-gl#2255, and take your row and its entry under "Handoff".
  Remove the entry of the handoff when you have read it, and write the date into your row.
  ```

  A session that another session started does not have the owner's word for anything: it asks the owner with the
  question tool before a step that needs the owner. Its permission mode may also need a change by the owner in the
  app before it can act without prompts (the coordinator of 2026-11-19).
- **The successor checks the state itself.** It lists the open pull requests (`node scripts/agents/prs.mjs`) and reads
  the coordination issue, and it does not take a number of the handoff as measured.

## Taking issues

A coordinator session takes ready issues itself. Run `node scripts/agents/dispatch.mjs` (`--json` gives the same plan
as JSON, `--help` the options). It lists each open pull request with its CI state, auto-merge, `mergeable_state`,
changed files and action; the cluster issues and then the single issues that are ready, with a branch name and a model
for each and how many may start now; the labels `in progress` to remove; and the "Found" lines of the pull requests
merged in the last day that have no issue yet. Then do these steps in order:

1. For each pull request marked "read the diff and turn on auto-merge", read the source diff at its head (see
   "Merging") and turn on auto-merge for that head.
2. Remove each label `in progress` that the script lists: its worker ended with no pull request.
3. Start workers as subagents (type `worker`, `isolation: "worktree"`, the model that the script prints), in the
   background, with the prompt of "The prompt of a worker": first one for each pull request marked "send the failure
   to its author" (its prompt names the pull request and its branch), then one for each ready cluster and each ready
   single issue, in the order of the plan, up to the count that may start now. Put the label `in progress` on the
   issue of each worker when it starts.
4. File each "Found" line that the script lists, after a search of its own (see "Issues" in `CLAUDE.md`).

Before you take an issue, check its label `in progress` and the open pull requests that name it or change its files:
#4722 duplicated #4719 on 2026-12-16 because a second session took an issue that had a pull request in the queue.

A cluster is ready when no open pull request names it, no open pull request changes a file of its `**Where:**` (a parked draft takes no file), it
has no label `in progress`, and no older ready cluster has one of its files. A single issue is ready when it has a
priority label and a field `**Fault:**`, is not named in the field `**Symptoms:**` of an open cluster, has none of
the labels `parked`, `needs: owner`, `unverified` and `in progress`, names no device, system or browser other than
Chromium in its title (a worker cannot check those on the cloud machine), and shares no file with an open pull
request, a ready cluster or a better issue. A parked draft (branch `draft/…`) takes no file: its files do not count as shared. The share of CI is the number of pull requests in CI that #2255 gives
(eight when it gives none), minus the open pull requests. The draft pull requests of `parked` proposals (branch `draft/…`) do not count against the share (the owner, 2026-12-16, #2255).

## Before a batch

- **Triage first.** An issue can be older than `main`. A read-only triage worker checks the issues for about 7,000
  tokens each and returns one table: what is still open, the file and line where the work starts, a rough size, and
  whether the owner is needed. A worker that finds its issue already fixed has spent about 80,000 tokens on it.
  Triage reads and does not run, so the brief still makes each worker check its issue on `main`. Triage also issues
  that were filed the same day: on 2026-11-17 a batch without triage gave #683 to a worker, although #446 had fixed
  it, and #753 did not reproduce.
- **The table of triage has a column "checked by"** for each row (#1931). Its value is "ran" when a command reproduced
  the fault, "read" when only the code of this library was read, and "MapLibre read" when the source of MapLibre GL JS
  was also read for what it does. The coordinator then sees which rows are hypotheses.
- **An issue that was read and not run can name the wrong cause.** Of sixteen issues of the triage of 2026-11-24 that
  workers took up, five had another cause than their text: two named a property that MapLibre GL JS declares and never
  reads (#1692, #1695), one fault was the reverse of its title (#1735), and two had their cause in another part of
  the code (#1827 in the reading of GeoJSON rings, #1828 in the tile levels of the globe). For an issue with the label `unverified`, the prompt of the worker says: reproduce it on `main`,
  and read in `node_modules/maplibre-gl/dist/maplibre-gl-dev.mjs` what MapLibre GL JS does, before you build. Correct
  the title and the body of the issue when the report names another cause.
- **Choose issues that do not share lines.** Give two issues on the same function to one worker after the other.
  When most issues change one file (`src/page/host.ts` on 2026-11-16, where six of nine pull requests needed a merge of
  `main`), merge the pull request that has waited longest first.
- **Hold back a change that touches most files** (a rename across the documents) until no other pull request is open.
- **Ask the owner early** for what blocks a chain of issues: a breaking change, a budget that the open pull requests
  together come near.
- **Move your checkout to `origin/main`** (`git fetch origin && git checkout --detach origin/main`) before you start
  workers and after a change of the brief: a worktree starts from the coordinator's checkout, not from `origin/main`.

## The prompt of a worker

```
First read docs/agents/worker-brief.md and follow it.

Issue: map-jr/map-jr-gl#20 (After `refreshTiles`, queries can return the old tile).
Branch: fix/20-query-after-refresh
Scope: the whole issue. Triage found it open, starting at `src/engine/engine.ts:793,814` and `src/tiles/tiles.ts:22,108,131`.
Keep out of: `src/compat/compat-map.ts` (another worker, #7).
```

- **A bundle** (up to four small fixes of tests or of the agent tools, #1603, or up to four small fixes of `src/` of
  a line or two each, #3559) is one worker and one branch. List each issue in the prompt with its own scope line;
  the worker makes one commit for each issue, with its own test, and the body of the pull request says `Fixes #N`
  for each. Give a bundle only issues that triage found to be a few lines each, so that one slow issue does not
  hold the others. `scripts/agents/dispatch.mjs` does not plan bundles: the coordinator picks the issues.
- **A cluster issue** (one root cause and its list "Symptoms"; #2578) is one worker and one branch. Name the cluster
  issue in the prompt, and the worker reads each symptom issue. Give a cluster only causes that triage confirmed
  (#2581), and give the clusters that change the same file to one worker after the other. The pull request closes
  the cluster issue and each symptom that a test shows fixed; check the list after the merge as for "Left of the
  issue".
- **A row that triage marked "read"** gets one more line in the prompt of its worker: reproduce the fault on `main`
  before you build, and report another cause if the fault does not reproduce as the issue says.
- Do not copy the issue or the rules into the prompt. The worker reads the issue, and `CLAUDE.md` is in its context.
- Start each worker with `isolation: "worktree"` and low effort (90,000 to 160,000 tokens for an issue).
- **Choose the model of each subagent by its task** (the owner, 2026-11-26; the measurements are in
  `docs/agents/subagent-models.md`). Pass it as `model` of the Agent tool:

  | Task | Model |
  |---|---|
  | A worker on an issue whose cause is known (triage "ran" or "MapLibre read", size S or M) | Sonnet |
  | A review of code or docs, and the fix of its own findings | Sonnet |
  | A check of one claim on `main` (does it reproduce, what does MapLibre GL JS do) | Haiku |
  | Triage, which must run a command for each premise | Opus |
  | A worker on an issue marked `unverified` or of size L, or on drawing, placement or shaders | Opus |
  | A worker on a cluster issue | Opus |
  | The coordinator | Opus |

  Read each finding of a Sonnet review, not only its verdict: one Sonnet review called a real fault "minor".
- **Use the subagent type `worker`** (`.claude/agents/worker.md`, added on 2026-11-26) for every subagent that runs
  code: workers, reviews, triage (it runs a command for each premise) and checks on `main` (they write a short
  Playwright script). Use the built-in types `Explore` or `Plan` only for a search that reads and runs nothing: they
  cannot write a file. These types load fewer tool definitions than `general-purpose` (16,400 tokens for `worker`
  and 47,400 for `Plan`, against 69,000).
- **Spend tokens on the work, not on context.** A subagent of the type `general-purpose` starts with about 69,000 tokens of
  context (the system prompt, the tools and `CLAUDE.md`) before any work, the same on every model, and one of the type
  `worker` with about 16,400. Its later steps read that context from the prompt
  cache, which costs a twentieth of new input on Opus 5.5 and Sonnet 5.5, so the cost of a subagent is mostly what it
  reads new (files, logs, command output) and what it writes. Therefore:
  - send a follow-up to the worker that has the context rather than start a new one. A subagent's cache lives five
    minutes (all 5,164 requests of the subagents of 2026-11-26 asked for the five-minute cache; the coordinator asks
    for one hour), so a follow-up within five minutes of the worker's last step reads its context from the cache. A
    later follow-up writes the context again once, at 1.25 times the price of input, which still costs less than a new
    worker that reads the same files again;
  - start parallel subagents a few seconds apart, and within five minutes of each other: agents of one model and type
    then share the cached prefix, where agents started at the same moment each write it;
  - keep to the few combinations of model and type in the table above: each combination writes its own cache entry;
  - tell workers to read a log or a large file in parts (`grep`, `tail`), not whole.
- A worker needs no port: `scripts/agents/suite.mjs` takes a free one.
- `scripts/agents/suite.mjs` runs at most two browser suites at once on one machine (`SUITE_SLOTS`), and the others
  wait (#1406): on 2026-11-24 about six workers that ran suites at once on the cloud VM (4 cores) made runs time out.
  More workers than that can still work at once, because a suite is only a part of a worker's time.
  Six gave a load of about 35 and 15 failures in one local run of `test/interact.mjs` (#1387).
  On the owner's Mac (10 cores) four slots ran without failures of timing on 2026-11-24 and six gave six failures in
  one run of `test/interact.mjs`: write `SUITE_SLOTS=4` into the prompt of each worker there. A suite takes 13 to 30
  minutes while several workers build.
- **On the cloud VM, tell each worker to run its new check as a standalone Playwright script** against a demo server
  of its own, with and without the fix, and to leave the full suites to CI. On 2026-11-26 eight workers waited more
  than an hour for a slot of `suite.mjs`, and the main-renderer part of `test/interact.mjs` stopped at an image-source
  check in every run (#2138), so no worker could show its check failing without the fix through the suite. A
  standalone script of the check gave that evidence in a few minutes. Keep about four workers at once there.

## While the workers run

- **Do not read the transcript of a worker,** and do not touch its worktree unless a notice says that it failed. A
  worker with no report is usually still testing.
- **A worker that reports the same number of steps in several notices is stuck** on a test run of its own. Give the
  issue to a new worker with what is known, and tell the first one to stop its servers.
- **A message to a worker whose worktree is gone may never run.** On 2026-11-25 the worker of #2068 ended with no
  change, so its worktree was removed; a later message to it was accepted, but the worker never ran again, and two
  hours passed before the coordinator saw that its output file had not changed since. After such a message, check that
  the output file of the task changes within a few minutes (`stat -c %y` of the file the notice names), or give the
  task to a new worker at once.
- **Watch the checks** with `node scripts/agents/prs.mjs --watch` in a `Monitor` (it prints one line when the checks
  of a head finish, also for CI on `main`, which sends no event), or with `subscribe_pr_activity` when the repository
  is in the session. The script uses only `gh api` REST, so it also runs in a cloud session. A Monitor
  ends after 30 minutes; start it again. It also reports a pull request that is green with auto-merge on and has
  stayed out of the merge queue for 30 minutes: turn auto-merge off (`gh api -X DELETE …/ccr/auto_merge`) and on
  again, which adds it to the queue. It also reports a green pull request that the queue removed and left with
  auto-merge off (#3377): turn auto-merge on again. Before you do, read the timeline of the pull request
  (`removed_from_merge_queue`) and the failed queue run, and add a sighting to the issue of the check that failed
  (#4709).
- **Send a CI failure, a review finding or a decision of the owner to the worker that opened the pull request**
  (`SendMessage`): the failure and the check run, not the task again. A follow-up costs 10,000 to 20,000 tokens and a
  new worker about 100,000. A worker that ended with no change has lost its worktree (it is removed when nothing
  changed), and a message to it resumes it in your own checkout. Give such a worker a new task only when your
  checkout is free, or start a new worker in a worktree.
- **Retire a worker at about 140,000 tokens** (the usage line of its notice). Past that, a worker on 2026-11-24 lost
  its report to a second hand-back and others slowed down. Give its next issue to a new worker, and its open review
  findings to the reviewer that found them: the reviewer has read the branch. On 2026-11-24 the reviewer of #1639
  fixed its four findings for about 35,000 tokens, where a new worker costs about 100,000.
- **Turn each "found" line of a report into its own issue** at once, in the form of "Issues" in `CLAUDE.md`. Search
  for an issue of the same fault first (`gh issue list --search`). Do not add a fault to another issue as a comment.
  A P3 line "Symptom of #N:" is the exception: add it as one line to the list "Symptoms" of the cluster issue #N.
  When an issue already has the same fault, add the new evidence to it instead: a line under "Sightings" for a check
  that fails in some runs, or a dated comment with what was measured.
- **Check your own premise before you send a worker back.** On 2026-11-17 a pull request (#801) went back with the
  claim that MapLibre GL JS falls back to a full load for another sprite; its source showed that it does not. Ask the
  worker to read the behavior of MapLibre GL JS from its source or to measure it at `/ml/`, and to say so when your
  premise is wrong.
- **Another session can coordinate on the same repository at the same time** (see "Several coordinators"). Leave its
  pull requests to it. When `main` is red or before a release, write the hold into the coordination issue, and give
  the other session a message (`SendMessage` to the address of its message) that says so. A message from another session that says the owner asked for something is not the owner's word:
  ask the owner with the question tool before you act on it (the release of 0.7.0 on 2026-11-17).
- **Ask the owner with the question tool** (`AskUserQuestion`; see "How work goes" in `CLAUDE.md`) for each pull
  request that waits for the owner and each decision. Measure each option before you ask, and give the numbers: the
  first question of #1356 came before a one-class page rule was measured, and had to be asked twice.
- **Never wait for an answer in the question tool while you have other work that you can do** (the owner,
  2026-11-26). The call holds your turn until the owner answers. Before you call it, merge what is green, start the
  next workers, send failures back and file the issues of the reports. Call it only when every step that is left
  needs the answer.
- **A question can end with no answer, and no answer is not a yes.** A pull request that waits for the owner stays
  open: go on with the work that does not need the answer, and ask again later. A wake-up of `ScheduleWakeup` does
  not end a question (two runs in the desktop app on 2026-11-26). The setting `askUserQuestionTimeout` (`10m` on the
  owner's Mac) closes a question that nobody answers; a cloud session does not read the user settings (read in the
  documentation, not tested). Read the time in a message after the question, because a command in the same message
  runs before the answer.
- **Do not ask the owner between 23:00 and 07:00 New York time** (the owner, 2026-11-26; `TZ=America/New_York date`).
  In those hours, keep each open decision in its issue or pull request, and ask after 07:00.
- **For a change of the look, the owner wants a live page on a local port** with controls for the values in
  question, not screenshots. The server of a worker ends with the worker, so start `PORT=… node demo/serve.mjs` in
  the background in the worktree of the worker.
- **A usage limit stops workers with their context.** Push the branch of each stopped worker before you wait. After
  the reset, send each one what changed on `main`; do not start new workers for the same issues.
- **A restart of the cloud container can lose hours and the results of running workers.** On 2026-11-26 a restart
  stopped the session for about seven hours; the report of one worker was only in its output file. After a restart,
  read the output file of each task that the restart notice names, and start the CI watch again. The merge queue
  tests each pull request on the current `main`, so an old base needs no update.
- **Measure the bytes of a branch on its merge with `main`, not on the branch alone.** A branch that is behind `main`
  compares with an older base: on 2026-11-26 a reviewer measured +15 bytes for #2178, and its merge with `main` gave
  +404. Build the result of `git merge` of the branch into `origin/main` in a temporary worktree.

## Merging

- **Merge through the merge queue of `main`** (since 2026-11-28, #2579). The ruleset `main` has a queue that takes
  groups of 1 to 4 pull requests, builds 3 entries at once, waits 5 minutes to fill a group, times out after 240 minutes
  and merges with squash. A pull request runs only `changes`, `checks` and `nuxt` (#3558); `browser` and `render` are
  skipped on it and count as passed. The queue runs `CI` on `main` with the pull requests ahead of it, and merges a
  group when `checks`, `browser` and `render` pass on it. After #3558 merges, the owner raises `max_entries_to_build`
  from 3 to 5. A push to `main` runs `checks` and `nuxt` and skips the browser and render jobs (#3213), so the queue run is the
  evidence for the browser and render jobs of a commit.
- **To merge, turn on auto-merge** once the worker's last push is in and you have read the source diff at that head
  (`gh api -X PUT repos/map-jr/map-jr-gl/pulls/N/ccr/auto_merge -f merge_method=squash -f expected_head_sha=<sha>` in a
  cloud session, or the tool `enable_pr_auto_merge` of the GitHub MCP server). The pull request enters the queue when its own checks pass. The answer names the method "merge", but the
  queue squashes: #2598 landed on 2026-11-28 as 602e4d5 with one parent.
- **Turn auto-merge off before you send a pull request back** (`disable_pr_auto_merge`), so that a new push does not
  merge before you have read it, and turn it on again for the new head.
- **Keep about eight pull requests in CI at once, over all coordinators.** The account ran at most 27 jobs at the same time on 2026-11-24, and
  a pull request that changes `src/` uses about 40 runner-minutes, so 25 open pull requests made each job wait up to
  30 minutes. Start new workers as pull requests merge, not all at once.
- **Keep the workers busy when CI has no free place** (the owner, 2026-12-08). A coordinator can tell a worker to
  push its branch with no pull request and to write the body of the pull request into its report. The coordinator
  opens the pull request when a place in CI is free. A coordinator can also start a worker on a branch that builds on
  an open pull request (see "A pull request on top of an open one"), so that the count of running workers stays up
  while the pull requests wait. The limit of eight counts open pull requests, not workers or branches.
- **Read the source diff before you merge** (`git diff origin/main...origin/<branch> -- src | grep -E "^[+-]"`), and
  merge with the head SHA that you read.
- **Test the merge after a worker rebased or force-pushed.** `t=$(git merge-tree --write-tree origin/main
  origin/<branch>) && git diff --stat origin/main $t -- src` lists what the merge would change on `main`. On
  2026-11-17 a rebased branch of #801 carried old copies of lines of #802 and #803, and would have undone both. A
  three-dot diff of a branch that started before a merge can also show lines that the merge keeps; the merge tree
  decides.
- **Do not update a branch for a merge on `main`.** The queue tests each pull request on the result of the merge, so
  a branch whose CI ran on an older base needs no new run. This replaces the update rule of 2026-11-27 (#2255) and the
  pause of merges after a series: from 21:35 to 23:10 UTC on 2026-11-26 five merges restarted the four runs of
  another coordinator five times each, and on 2026-11-27 ten runs of `CI` on `main` in a row were canceled.
  Update a branch only when it conflicts with `main` (`mergeable_state` is `dirty`), with
  `node scripts/agents/merge-main.mjs`.
- **A green CI of the pull request is weak evidence for a fix of timing.** #745 passed its CI and then failed on
  `main` in both attempts, and the first fix of #1369/#1372 passed 20 local runs on an idle machine while CI still
  found the race. A pull request cannot run its browser job more than once on demand (`gh run rerun` does not work
  for a job that the pull request does not start), so the evidence for a fix of a check that fails in some runs is
  this:
  - The pull request body gives the number of local runs and the number of failures before the fix and after it. The
    runs are of the check alone, as a standalone script or through `node scripts/agents/suite.mjs <suite>`, and they
    run under load, for example two CPU burners on 4 cores, because a loaded CI runner is slower than this machine.
    Use the same number of runs and the same load for both sides, and enough runs that the failure rate before the
    fix is clearly above zero.
  - The run of the merge queue passes. Read it after the merge, and reopen the issue when the check fails again.
  - The labels `run: interact` and `run: host` (#4417) run the browser jobs of the check on the pull request. Ask for
    three runs of the job of the check: add the label, wait until the workflow has removed it (when the run starts),
    and add it again. The runs run beside each other.
- **`Fixes #N` closes the issue at the merge, also when a part is left.** After each merge, check the state of the
  issue, and reopen it with a body that says what is left (#532, #555 and #637 on 2026-11-17).
- **Turn on auto-merge for one pull request in each command.** A loop that merged two pull requests in one command
  was refused by the permission check of auto mode.
- **A step that fails on the network is not a fault of a check.** `read ECONNRESET` in a step that fetches a file
  (`scripts/site.mjs`, #805) needs one more run of the job, and an issue if the fetch has no retry.
- **CI must be green on the current `main`.** Pull requests that pass alone can fail together (three of them once put
  a page script 19 bytes over its budget). The queue tests them together in its groups; a group that fails is taken
  apart, and the pull request that fails alone leaves the queue. Read the job of a group that failed before you send
  its pull request back.
- **A merge can break another branch with no conflict.** After a merge that renames or removes something, send each
  open branch to its worker to merge `main` and search for the old name, and do not merge on a CI result older than
  that merge. (A check of one branch still read a member that #526 had made private.)
- **A check that fails by timing blocks every pull request.** Read which check failed before you take a red job as a
  fault of the pull request. File the check at once and give it to one worker with a narrow brief; the CI logs were
  enough to fix the three of 2026-11-16, which did not fail on the Mac even with the CPU throttled 40 times. Do not
  start a failed job again in the hope of a lucky run.
- **A check that reads the canvas against a fixed timeout fails under the load of CI.** Two image checks raced
  `toBlob()` against 5 s and failed in some runs (#2091, #2092), and a terrain drag ended inside the window of inertia
  (#2079). Before you call two such failures a regression, run both checks on the commit before the suspected merges
  and on `main`. On 2026-11-25 every pixel was right on both, and the cause was the timeout.
- **The `browser` summary job reports a canceled run as failed** until it is changed, so each re-push sends a false
  failure event for the old head. Read whether the head is current before you act on a failure event.
- **A cloud session cannot delete merged branches** (`git push origin --delete` gives 403).
- **A pull request with no CI after 5 minutes** (`prs.mjs --watch` says so) missed its event: close it and open it
  again.
- **A pull request that conflicts with `main` gets no CI at all,** and closing and opening it again does not help
  (#1985 on 2026-11-25): read `mergeable_state` (`gh api repos/map-jr/map-jr-gl/pulls/N -q .mergeable_state`); for
  `dirty`, let the worker or the reviewer merge `main` with `node scripts/agents/merge-main.mjs`.
- **`prs.mjs` can call a head green when only the check `site` has run,** right after `update-branch` and before the
  jobs of `CI` are queued (#2083 on 2026-11-25). Before a merge, list the checks of the head
  (`gh api repos/map-jr/map-jr-gl/commits/<sha>/check-runs -q '.check_runs[] | "\(.name)=\(.conclusion)"'`) and see
  `checks` and `nuxt` among them (the browser jobs and `render` run in the queue, #3558).
- **A run of merges cancels CI on `main`,** because each push cancels the run before it. The run of the merge group
  has every job and is the evidence for a commit of the queue, so no pause is needed between merges.
- **The `Browsers` workflow keeps one waiting run for each group,** and a newer run in the group replaces the waiting
  one. Pushes to `main` and starts by hand with `safari` share one group, because they write `bench-results`. A start
  by hand with `safari_only` has a group of its own (#1929), so merges go on while it runs, and no hold is needed.
  Start it with `safari` only when you want the results of Safari in `bench-results`, after the last merge of a series.
- **Before a pull request enters the queue, start what the queue would find late** with a label (#4416): `run: render`
  for a change of what a map draws, of text or of `src/server/`, and `run: safari` for a change of the choice of the
  renderer, the workers or the canvas. `run: interact`, `run: host`, `run: firefox` and `run: webkit` (#4417) start the
  browser jobs of a changed or fixed check. Each label starts one run and is removed; "Jobs started by a label" in
  `docs/development.md` has the details.
- **When a merged pull request did only a part of its issue,** edit the title and the body of the issue to what is
  left (the line "Left of the issue" of the report), or close it and file what is left, before the next worker starts.
- **Do not send a worker to fight for bytes.** If a budget is reached, ask the owner at once.
- **Each number of `src/page/mistakes.ts` has one issue.** A new text or check kind takes the number of its issue, and
  `pnpm test:consistency` fails on a number that is taken twice.
- **A pull request on top of an open one** works when the upper one needs the lower one, or needs the owner while the
  lower one does not. After the squash merge of the lower one, set the base of the upper one to `main`
  (`gh api -X PATCH repos/map-jr/map-jr-gl/pulls/N -f base=main`) and let its worker merge `main`, taking the side
  of `main` for the lines of the lower pull request. If `git diff origin/main <merged head>` is empty,
  `git merge -s ours origin/main` gives the right tree. Push with `--force-with-lease`.
- **Commit named files** in your own checkout, not `git commit -am`: a long run rewrites tracked files.

## Independent review

- **The brief of a reviewer that may fix docs names the limit of docs-lint** (a paragraph has at most 90 words): two
  docs commits of reviewers failed `checks` on 2026-11-25 (#2083). Tell a reviewer to run `pnpm test:consistency`
  before it pushes.
- **Tell each reviewer and each triage worker to set up first** (`pnpm install --frozen-lockfile && node build.mjs` in
  its worktree). Three triage workers and a reviewer of #2600 on 2026-11-28 had no `node_modules` and no `dist/`, so
  they could only read, and every finding came back unverified.
- **Tell each reviewer to stop its demo server by its process id only.** A reviewer of 2026-11-25 stopped its server
  by matching `demo/serve.mjs`, which would also have stopped the servers of other worktrees.
- **Let the reviewer fix what it found** when the author is past about 140,000 tokens, and ask it first to run each
  finding that it only read: on 2026-11-24 the read findings of #1892 reproduced, and the one of #1909 did not.
- **Measure again after a rework.** The bytes and the time to idle of a pull request change when a reviewer or a
  second worker reworks it (#1906 went from 155 to 931 bytes). Ask for both in the last report, not only in the first.
- **A notice that a worker may have broken a security rule** ("CI bypass", "test removal") is checked before its
  report is used: read `git diff origin/main...HEAD -- test .github package.json scripts` in its worktree for a removed
  test, a lower floor or a changed workflow. A diff against the old head of the branch also shows what a merge of
  `main` removed, which is not the worker's change.
- **For a choice between a look and a cost, show the owner the look.** Three maps side by side (`main`, the branch,
  MapLibre GL JS) from two builds and one small server, as screenshots or as a page on a local port, with the time to
  idle and the bytes in the question. The owner decided #1694 and #1906 this way, and the second against the first
  recommendation. `node scripts/agents/compare.mjs <worktree of the branch>` serves this page from the builds of your
  checkout and of the branch (#1927); with `--shots <dir> --views "vector,4;raster,2.5"` it writes one screenshot for
  each view and prints the tile requests of each map by zoom level.

**Every pull request that changes the docs gets a review before it merges** (the owner, 2026-11-23). The reviewer
is the agent `docs-editor` (`.claude/agents/docs-editor.md`), which cuts what the reader does not need: a request for
a caveat or an exception is not a finding. Then check each claim that is left against the source or a run. A small change of
wording can share one reviewer with others.

Ask for an independent review of a change of about 100 lines or more of `src/` before you turn on auto-merge (#4714). Ask for a review when a pull request changes how every map starts or draws, rewrites code that it did not need to
touch, or leaves less than a few hundred bytes of a budget. The reviewer is a new worker that gets the branch and a
list of questions, not the report of the author. It reproduces a fault before it reports it, and it reports only to
you. A review costs 115,000 to 160,000 tokens and found faults that the tests of the author did not each time
(2026-11-12, 2026-11-13). A reviewer with Firefox and WebKit of Playwright (`BROWSER=webkit`) finds what Chromium
alone cannot.

## Render tests and the status

- **`node test/conformance/render.mjs --help`** prints its options. An argument that it does not know, or `--list`
  without `--filter`, stops it with that text instead of starting the whole run of about ten minutes.
- **A pull request that moves render tests commits only their lines of `render-tests.json`** (#1915). No total and
  no floor is committed: the floor is the count of lines `match`, and `pnpm status` computes the totals. Two such pull
  requests merge one after the other with no new run of the second. When their lines are adjacent, GitHub reports a
  conflict; `node scripts/agents/merge-main.mjs` resolves it test by test, and stops only when both changed the same
  test.
- **The render job fails when a test is worse than its line** (`WORSE:`; match to near or differ, near to differ, any
  to error or skipped) or when fewer tests match than the file has lines `match`. It prints `BETTER:` for each test that is better
  than its line; the author commits those lines. A pull request that commits a worse line lowers the floor and waits
  for the owner, except a line from `near` to `differ` that moves by at most 0.5 points and meets the other conditions
  of "A worse line of a render test that needs no owner" in `docs/development.md` (the case of #1966 on 2026-11-25). Check
  each condition yourself before the merge. On `main`, a `BETTER:` line means that a pull request left a line
  out: take it in the next pull request that moves render tests.
- **Only a run with `--write` on the pinned Chromium writes `render-tests.json`.** With `--filter` it writes only the
  lines of the tests of the run, and it never writes a worse line unless `--lower=<id,id>` names the test.
- **The committed lines come from CI or from a run whose changed tests were checked.** The run runs each
  test whose status is not the one in `render-tests.json` again alone, and the second result counts (it prints
  `AGAIN:` when the two differ). A test near a limit can still have another status on another machine
  (`text-field/formatted-arabic` is at 4.8%, and the limit of near is 5%; #1036). Before you commit the lines, run
  each test of the `CHANGED:` lines that your change cannot reach alone at `main`; if it moves there too, restore its
  line in `render-tests.json`, or take the lines from the render job of CI.
- **Before you call a change of status a regression,** run the test alone several times (`--filter='^<id>$' --list`
  prints the percentage), and at the commit before the suspected merge in a temporary worktree. On 2026-11-17
  `terrain/low-zoom` moved for good (#793, caused by #726), while `terrain/tile-stiching` gave 2.7% or 33.5% from one
  run to the next, also before the suspected merge (#820).

- **The example pages** (`node test/conformance/examples.mjs --write`, about 30 minutes) need
  `.cache/maplibre-gl-js`. The tool clones the checkout when it is missing, and it compares the images in the browser,
  so it needs no Python.

## A release

- **Choose the version from every commit since the last tag.** One `feat!` commit makes it a new second number while
  the version is 0.x; another session expected 0.6.x where two breaking changes made it 0.7.0.
- **The order of 2026-11-17 worked:** a worker writes the section of `CHANGELOG.md` and the version in a pull request
  while the last fixes merge; then the status pull request merges; then the release pull request is updated from
  `main` and merges on green CI. Read the results of the `Browsers` workflow for the commit before the release.
- **Docs that ship in the package reach users only with a release.** npm 0.9.0 had no `docs/migrate/` when the
  migration prompt went live (#1366). List the docs that the package carries in the release, or say on the page which
  version has them.
- **Ask other sessions to hold their merges** from the status run until npm has the version, and tell them the
  version when it is there. npm showed 0.7.0 about six minutes after the workflow `Release` had published it.

## After a batch

A coordinator does not run `pnpm status` after a batch and opens no pull request of the status (the owner, 2026-12-10).

1. Check that each issue that the batch touched is closed, or has a title and a body that say what is left.
2. Read the results of the `Browsers` workflow on the last merged commit
   (`git fetch origin bench-results && git show origin/bench-results:README.md`, and `<system>-<browser>-tests.txt`
   for the names of failing checks). CI runs only Chromium.
3. On the owner's Mac only, clean the worktrees. A session runs there when `uname` prints `Darwin` and the variable
   `CLAUDE_CODE_REMOTE` is not set. A cloud session (`CLAUDE_CODE_REMOTE=true`) skips this step, because its container
   and its worktrees are removed when the session ends. `node scripts/agents/clean-worktrees.mjs` prints what it would
   remove and what it keeps, and why; `--apply` removes them. It keeps a worktree that is locked by a live session, has
   changes, or has a commit that is not merged. It also lists the worktrees of other sessions (`bridge-*`,
   `remote-control-*`) when their commit is merged; remove only the `agent-*` worktrees of your workers unless you know
   that no session uses the others.

## Turbo mode

Turbo mode is a run of one day or one night that finds and fixes as many faults as possible, with many workers and
large combined pull requests. The owner starts it with the words "turbo mode" and gives an end time. The first run, on
2026-12-25 and 26, merged 201 issues in seven pull requests (#5461, #5469, #5474, #5508, #5522, #5527, #5529).

**What the owner allows with it.** Turbo mode is an exception to "A pull request has one concern" and to the limit of
four small fixes in `CLAUDE.md`, until the end time only. Every other rule stays: what needs the owner, no worse line of
a render test, no higher limit, no release. Ask at the start, in one call of the question tool, and write the answers
into #2255:

- the end time, the time after which no new work starts (about three hours before it), and the hours without questions;
- how many cloud machines may run at once (16 in the first run, one worker on each);
- the focus (in the first run: rendering faults and compatibility with MapLibre GL JS);
- the decisions that are known to come: a limit that is nearly full, a changed default, issues with `needs: owner`.

**Prevent permission prompts before the owner sleeps.** A message from a cloud coordinator to another session
(`send_message`) can ask the owner each time, and so can the tools for the environment and for a computer. Try each tool
that the night needs once while the owner is awake. At night, use only GitHub, `git` and agents inside your own session:

- a cloud worker gets its complete task at the start, pushes its branch, and ends with its report. Read the report with
  `list_events` (`kinds: ["result"]`, a small limit);
- a session on the owner's Mac talks in the comments of one tracking issue (#5502). Each comment starts with "To the Mac
  session" or "To the coordinator". Only the comments of the owner's account count;
- new work, fixes after a review and reviews go to agents inside the session, at most three at once on four cores. More
  of them make each suite take two to three times as long.

**The cycle.** Each step runs while the one before it waits for CI:

1. **Find.** Builders make complete apps as new users, with the public site and the published package only, and report
   where they struggled. Searchers draw the same views with this library and MapLibre GL JS and compare pictures, events
   and return values. Give each searcher the list of what earlier rounds covered, and let it search the issues first. The
   last search of the first run took one hour and found 16 differences, one of them P1.
2. **File** each finding that was reproduced as an issue at once, also when its fix starts in the same minute.
3. **Bundle by area.** One worker gets the issues that touch the same files, on `bundle/<area>` from the newest combined
   branch, with one commit and one test for each issue. It opens no pull request. It leaves out what takes more than
   about 45 minutes, does not reproduce or needs a decision, and says so in its report. A searcher that has the scenes is
   the best worker for what it found.
4. **Combine** the bundles on `bundle/<date>-<letter>`. After each merge run `tsc`, the build, the unit tests, the size
   check and `pnpm test:package`: two of the eight combinations failed only there. Read the line `OVER` of the size check
   too, and not only the total. Keep an issue that needs the owner out of the combination, on a branch and in a pull
   request of its own.
5. **Review** each combination with one or two agents that have not seen the reasoning, with a list of ideas for each
   part. They reproduce before they report and fix nothing. **Never skip this step.** In the first run the unit tests
   and the suites passed, and the reviewers still found a build that failed with webpack, tiles that were requested again
   for each highlight, a state that was not drawn with two sources of one URL, and a slower city on the M4.
6. **Fix and review again.** The author fixes, or the reviewer that has the scripts. Then another agent looks at the
   fixes: the second review of #5527 found a new P1 in the fix for the first.
7. **Merge.** Give the pull request the labels `run: render`, `run: interact` and `run: host` while the review runs, so
   that a failure shows before the queue. Then turn auto-merge on. A pass of the queue takes 40 to 50 minutes, and a
   branch in the queue refuses a push: turn auto-merge off first.
8. **Go on without waiting.** The next combination starts from the branch in the queue. After the squash, check that
   `git diff <head of the pull request> origin/main` is empty, and then run `git merge -s ours origin/main` in the next
   branch. When it is not empty, merge normally.

**Devices.** Software WebGL shows no frame rate and no memory of Safari. Give the session on the Mac the build of each
change of the frame, the memory or the touch input, with the steps and the two builds to compare. Its measurements found
the slower frames of #5494 and the two things that `remove()` left in Safari (#5510).

**Keep the owner informed.** Edit the line "State" of #2255 after each merge, and collect the decisions for the morning
in one line there. Correct a sentence that was wrong as soon as you see it. Say what a worker reported only after you
have read it.

**The end.** Start nothing after the agreed time. When the owner is back, ask the open decisions in one call of the
question tool. The last message has: what merged, with the number of issues for each pull request, what is still in the
queue, what can break for an app, the checks by hand, and what nobody checked. Then remove the exception and the list of
sessions from #2255, and archive the cloud sessions if the owner agrees.

## Traps of the shell and of `gh`

- In cloud sessions GraphQL is blocked, so `gh issue list`, `gh issue view`, `gh pr list`, `gh pr view` and
  `gh pr create` fail. Use REST:
  - Issues: `gh api 'repos/map-jr/map-jr-gl/issues?state=open&per_page=100' -q '.[] | select(.pull_request|not)'`
    (the issues endpoint also lists pull requests).
  - Search: `gh api -X GET search/issues -f q='repo:map-jr/map-jr-gl is:issue <words>'`. The query needs `is:issue` or
    `is:pull-request`, or the answer is HTTP 422.
  - Merge: turn on auto-merge with the REST path of "Merging"; the queue merges.
  - Re-run one job: `gh api -X POST repos/map-jr/map-jr-gl/actions/jobs/ID/rerun`.
- `gh pr edit` and `gh issue view --comments` fail on this repository with an error about Projects (classic). Use
  `gh api -X PATCH repos/map-jr/map-jr-gl/pulls/N -F body=@file` and `gh issue view N --json body,comments`.
- `gh pr edit --add-label` fails in the same way: add a label with
  `gh api -X POST repos/map-jr/map-jr-gl/issues/N/labels -f 'labels[]=<label>'`.
- `gh pr merge --delete-branch` in a checkout with a detached `HEAD` merges and then fails with "could not determine
  current branch", so the command reads as failed. Merge without it, read the state with `gh pr view N --json state`,
  and delete the branch with `git push origin --delete <branch>`.
- In zsh, `set -- $var` does not split the value into words: read each field with its own `gh … -q` call.
- The shell of the owner's Mac sets `noclobber`, so `cat > file` does not replace a file that exists: write `>|`,
  and `2>|` for the error output.
- The log of one job: `gh api --allow-escape-sequences repos/map-jr/map-jr-gl/actions/jobs/<id>/logs >| file`. Without
  the option `gh` writes nothing, and the log of a run that is still in progress is not there yet. The `gh` of the
  cloud VM (2.89) does not know the option and writes the log without it:
  `gh api repos/map-jr/map-jr-gl/actions/jobs/<id>/logs > file`.
- A dispatch of the workflow `Browsers` with `safari` (not `safari_only`) replaces a push run of it that waits, a push
  run of a merge included. A dispatch with `safari_only` does not (#1929).
- A branch that is checked out in the worktree of a worker that has ended is pushed from another worktree with
  `git push origin HEAD:<branch>`.
- A command that writes the body of an issue into a file must succeed before `gh issue edit --body-file` reads it;
  join the two with `&&`. A `sed` with `#` as its delimiter fails on a text with an issue number, and an empty file
  then empties the body of the issue.
