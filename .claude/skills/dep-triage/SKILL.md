---
name: dep-triage
description: Use to triage, test, and merge/close the open Dependabot PRs (npm in webclientv4/ and nlq/, bundler at the root). Tests candidate PRs together against master before merging, closes unsafe/superseded ones. Fires on /dep-triage, "go through the dependabot PRs", "clean up the dependency PRs", "renovate PRs" (the bot here is Dependabot).
version: 1.0.0
---

# Dependency PR Triage

Clear the open Dependabot PRs: classify each, prove the safe ones together against master, merge them, close the rest with a one-line reason.

**Ask before merging or closing.** Present the classification + test results first; act only on the user's go-ahead (approval covers the batch they saw — a new wave Dependabot opens mid-run gets the same rules, but say so).

## Step 1 — List and classify

```bash
gh api 'repos/snorkpete/everycent/pulls?state=open&per_page=100' \
  --jq '.[] | "#\(.number)\t\(.user.login)\t\(.head.ref)\t\(.title)"'
```

Fetch each PR head (`git fetch origin +pull/N/head:pr-N`) and see what it *actually* changes — titles undersell transitive bumps:

```bash
python3 -I .claude/skills/dep-triage/scripts/lockdelta.py pr-N
git diff origin/master...pr-N -- '*package.json' Gemfile   # direct-dep range changes
```

Buckets:

| Bucket | Signal | Action |
|---|---|---|
| **Safe** | patch/minor, lockfile-only or small range bump | test together, merge |
| **Your call** | a **major** of something code imports directly (e.g. zod 3→4), or a runtime library whose behaviour unit tests don't cover (e.g. a charting lib) | test, then ask with the specific risk |
| **Superseded** | master (or a PR you're merging) already has an equal-or-newer version | close: "already on master via #X" |
| **Unsafe** | a transitive security fix that drags a framework/tool **major** (thousands of lockfile lines) | close with the reason |

Duplicate PRs (different titles, byte-identical lockfile — compare `git show pr-N:<lockfile> | md5sum`) collapse to one: merge one, Dependabot closes the rest.

## Step 2 — Prove the safe set together

In a scratch worktree (never the main worktree):

```bash
git worktree add --detach <scratch>/w-base origin/master
git worktree add --detach <scratch>/w-combo origin/master
cd <scratch>/w-combo && for n in ...; do git merge --no-edit pr-$n; done
```

Lockfile conflicts between bumps are normal. Resolve `package-lock.json` per package (keeps npm key order, so the diff stays PR-sized):

```bash
F=webclientv4/package-lock.json
git show :1:$F > b.json; git show :2:$F > o.json; git show :3:$F > t.json
python3 -I .claude/skills/dep-triage/scripts/lockmerge.py b.json o.json t.json $F && git add $F && git commit --no-edit
```

`Gemfile.lock` conflicts are usually adjacent-line overlaps — keep both sides' version bumps by hand. **Resolve each conflict before the next merge** — a loop that continues past one just re-reports it.

Run the same checks in **both** trees and compare — "same as master" is the bar, not "green" (master may carry known failures):

| Area | Checks |
|---|---|
| webclientv4 | `CYPRESS_INSTALL_BINARY=0 npm ci`, `npm run type-check`, `npm run test -- --run`, `npm run build` |
| nlq | `npm ci`, `npm run type-check`, `npm run build`; for SDK/zod bumps also start the server and `tools/list` (below) |
| Rails | `bundle exec rspec` on **2+ seeds** (see gotchas) |

nlq smoke test — it refuses to start without credentials, so give it a dummy file under a fake `HOME`:

```bash
mkdir -p <scratch>/home/.config/everycent-mcp
echo '{"rails_url":"http://localhost:3000","access_token":"x","client":"x","uid":"x"}' > <scratch>/home/.config/everycent-mcp/credentials-dev
printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"t","version":"1"}}}' \
  '{"jsonrpc":"2.0","method":"notifications/initialized"}' '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  | HOME=<scratch>/home node dist/stdio.js
```

Diff the tools' `inputSchema` between base and combo — that's how the zod 4 bump showed its one behaviour change (`additionalProperties: false` dropped).

## Step 3 — Merge, pinned to what you tested

```bash
gh api -X PUT repos/snorkpete/everycent/pulls/N/merge -f merge_method=merge -f sha=$(git rev-parse pr-N)
```

Pinning `sha` refuses a merge if Dependabot pushed since you tested. On **409 "head branch was modified"**: refetch, confirm the new head makes the same version changes (`lockdelta.py`), merge the new sha. On **405 "merge conflicts"**: an earlier merge in the batch overlapped — see Step 4.

Close with a comment ending in the Claude Code footer, then `gh api -X PATCH repos/snorkpete/everycent/pulls/N -f state=closed`.

## Step 4 — Conflicted leftovers

Dependabot rebases a conflicted PR itself **only if it's under 30 days old** (older ones carry "Automatic rebases have been disabled…"). Commenting `@dependabot rebase` needs a human — bot commands posted from an agent may be ignored or mangled.

Otherwise land it yourself: on your branch, from master, `git merge pr-N` (a real merge commit, so GitHub marks the original PR **merged** when yours lands), resolve as in Step 2, re-test, open one PR covering several leftovers.

## Step 5 — Expect waves

Merging security PRs makes Dependabot re-scan and open a **new batch** within minutes (it caps how many are open at once). After merging, wait ~2 minutes and re-list. Apply the same buckets; stop and report when a wave is all-unsafe or the user's patience runs out.

## Gotchas (learned the hard way)

- **`ignore` rules don't stop transitive security fixes.** A security update for package X that requires a major of parent Y gets opened even if Y's majors are ignored — the rule matches X, not Y. Only dismissing the alert (or removing the manifest) stops it. This is why `webclientv3/` was removed (see `knowledge-base/legacy/webclientv3-removal.md`).
- **rspec random seeds can end the run early with 0 failures** (e.g. 854 of ~1077 examples). Always compare the *example count* against master on the same seed, not just failures. Tracked under `centralize-household-tenant-scoping-controller-side-spec-tenant-reset`.
- **Cloud sandbox:** Ruby may not match `.ruby-version` and can't be downloaded — strip the `ruby` line from `Gemfile`/`Gemfile.lock` *in the scratch worktree only*, run rspec via `bundle exec ruby -e 'load Gem.bin_path("rspec-core","rspec")' spec`, and say in the report which Ruby ran. Postgres: `service postgresql start`, a throwaway superuser role, `PG_USER`/`PG_PASSWORD` env. Cypress's binary download is blocked → `CYPRESS_INSTALL_BINARY=0` (not needed for unit tests).
- **Cloud sessions can't push tags or write git refs** — a tag has to come from the user (GitHub Releases UI: check the **Target** field; it defaults to the current branch, not master).
- The bot is **Dependabot**, even when the user says "renovate".
