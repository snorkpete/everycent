# Everycent - Zero Based Budget Manager

## Overview
Personal finance app for zero-based budgeting. Rails 7.1 API + Vue 3 frontend (webclientv4/). The old Angular 14 app survives only as prebuilt assets in `public/v3/` (source removed; see tag `webclientv3-final`). PostgreSQL, devise_token_auth, acts_as_tenant by Household, deployed on Heroku.

## ⚠️ Public Repo — No PII in Tracked Files
This repository is **public**. Never write real personal or financial data into any tracked file — real names, home address, emails, financial figures/balances, account or fund labels, real merchant/biller names, or other household identifiers. **`.domus/` (tasks, ideas, docs, `tasks.jsonl`) is tracked and public — treat everything there as world-readable.** Use fictional/generic placeholders in code, comments, specs, and docs; keep real values outside the repo (`~/code/…`) or in gitignored / DB-backed config. When illustrating by example, invent data — don't paste the household's actual data. (A 2026-06 audit found real PII had leaked into payee code + `.domus/`; cleanup is tracked at `~/code/everycent-payee-pii-cleanup.md`.)

## Before Making Changes
Read `CODE_REVIEW.md` and use it as your guide for how changes are made in this repo. Check your work against it before committing or opening a PR.

## Backend Conventions
- All models use `acts_as_tenant :household` for data scoping
- JSON keys use snake_case matching Ruby names. Use model names for nested collections (e.g. `bank_accounts`, not `accounts`)
- Server-side validation is authoritative — never trust client-side data

## Local Dev Notes
Machine-specific info (test user credentials, etc.) in `.claude/local-dev.md` (gitignored).

## Deployment

Use the **deploy skill**. Don't run deploy steps manually.

## Testing (Vue App - webclientv4)
TDD, 100% coverage on new code. Confirm with user before skipping coverage. Run tests after every change.

## Pre-Commit Checks
Before committing, run and verify these pass: `npm run type-check`, `npm run test` (both in webclientv4/), `bundle exec rspec`.

- Restore `package-lock.json` if modified incidentally. Only commit lockfile changes for dependency tasks.
- **Don't suppress errors** (`--no-verify`, `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `!`). Fix them — including pre-existing violations in touched files. In prod code: null guards or early returns. In specs: typed helpers or restructured types. Only use `!` when the value is guaranteed to exist and no cleaner alternative exists. Suppression requires explicit user permission.

## Code Review (Vue App - webclientv4)
Before committing Vue changes, run the `senior-code-reviewer` agent. Check domus for already-tracked items before acting on feedback.

### Refactor Discipline
- **Refactors need active review.** Stage changes for review at each step, explain trade-offs, invite discussion.
- **Push back on scope.** Flag when changes pull in more than necessary, when a better design exists, when changes should be separate commits, or when files are touched without benefit.

## Browser Testing & Automation
When doing browser testing, read `~/.claude/docs/browser-testing-protocol.md` first.

## Design Philosophy

- **Reference implementations over written rules.** When creating a new file, read the reference implementation and match its pattern. When modifying, follow the file's own style. Exception: if the task is a refactor, the canonical reference takes precedence.
- **Extract components through the UX lens, not code-dedup.** "Does the next developer get consistent UX for free?" matters more than line savings. Custom CSS in layout code hints at a hidden reusable component.

## Vue Frontend
See `webclientv4/CLAUDE.md` for Vue 3 setup constraints and conventions.
Reference implementations: store → `transactionStore.ts`, API → `bankAccountApi.ts`, component → `TransactionsPage.vue`.
For detailed coding rules, see `webclientv4/docs/vue-coding-rules.md`.

## Pull Requests

**Any PR that changes what a user sees needs before/after screenshots** — this includes visual fixes and removals, not just new screens.

- Present them as a 3-column table: **the thing | before | after** (one row per screen or state; include mobile when the mobile layout changes).
- Use fictional data only (this repo is public). Never screenshot a database with real household data, and don't use `db/seeds.rb` (it has real names). Seed a throwaway DB with invented data instead.
- "Before" comes from master (or the base branch of a stacked PR), "after" from the branch, against the same seeded data.
- **Never commit screenshots to the repo** — they bloat it permanently. Attach them to the PR on GitHub (drag into the description or a comment). GitHub has no API for that upload, so an agent saves the images outside the repo, hands them to the user to attach, and says so in the PR description.

## Review Feedback (cloud sessions only)

**Applies only in Claude Code cloud sessions** (`CLAUDE_CODE_REMOTE=true`). Local sessions ignore this section and keep the normal review flow.

Reviewing a PR for understanding and policing code patterns at the same time overloads the reviewer, so split review comments into two tracks:

- **Understanding / logic:** the comment needs a logic fix, or a structural change that makes the code easier to follow. Fix it on the PR; the human re-reviews.
- **Code quality:** a convention violation (style, naming, missing braces, a stale generated comment, a missing helper component). Don't rework the PR for it. Once the feature merges, fix it in a follow-up PR and merge that yourself, without human review. If the right fix is uncertain, discuss it with the user before the follow-up.

Every code-quality follow-up must stop the issue recurring. Prefer a deterministic check (lint rule, pre-commit check, test); fall back to a written rule in `CODE_REVIEW.md`. Say which one in the PR description, and reply on the original comment with a link to the follow-up.

The housekeeper skill isn't available in cloud sessions. Merge there through GitHub with a merge commit, and only when the user has said to merge.

## Session Recap (cloud sessions only)

**Applies only in Claude Code cloud sessions** (`CLAUDE_CODE_REMOTE=true`). Local sessions ignore this section.

A **session recap** is the raw, dated notes of a session, saved to the user's second-brain inbox. It lets the next session resume, and once archived it is a dated record of what happened when. A cloud session's container can be reclaimed without warning, and its context compacts on its own, so the user (used to local sessions, where that can't happen) relies on Claude as the reminder:

- **When the user asks for a recap, run the session-recap skill straight away.** The phrasing is loose: "session recap", "let's recap", "closing off now" and the like.
- **At a natural stopping point, ask once whether it's a good point for a session recap.** Stopping points: a PR or PR series has merged, or a feature or task is finished; the conversation is about to switch to an unrelated topic; the user signs off or says they're stepping away.
- If the user says no, don't ask again until the next stopping point.
- Recaps are named with their date: `Session recap YYYY-MM-DD: <topic>`.
- A recap can hold real data because it never enters this repo. Never commit a recap here, and keep PII out of the skill and this file.

## Merging

Invoke the **housekeeper skill** for any merge, land, or close-out operation. Don't DIY a merge even if the steps feel routine.

- **Never stash** on the main worktree. Commit first.
- **Before committing** anywhere: run `git branch --show-current` and verify you're on the expected branch.

## Housekeeping Commits
- **Direct to master** for `.domus/`, `CLAUDE.md`, and `knowledge-base/` changes — no feature branch needed.
- **Knowledge-base changes get their own commits** (separate from feature work).
- **When staging `.domus/` changes**, always include the index files (`tasks.jsonl`, `ideas.jsonl`) alongside any `.md` files.

## Worktrees

- **Default to a separate worktree** for non-trivial work. The main worktree is the user's active workspace (dev server, open files). Only operate on the main worktree when explicitly told to.
- **Default: branch new worktrees from master**, not from current work. Specify otherwise if the new branch explicitly depends on in-progress work.
- **Ask before switching the main worktree's branch** (checkout, merge, rebase) outside of merging. The user runs the dev server there — switching branches disrupts their running session.
- **The `healthcheck` branch/worktree (`/Users/kion/code/everycent-healthcheck`) is the standing home for behaviour-preserving internal-improvement work** — work that improves the system's internals without changing how it behaves for users. This covers regular code audits and the fixes they surface, system/dependency updates with no logic change, and behaviour-preserving internal swaps (e.g. Ruby/Rails upgrades, or swapping the auth implementation while auth behaves identically for users). Put this category of work here rather than spinning a fresh worktree; reserve new worktrees for behaviour-changing feature work.
- **Running the app from a non-master worktree needs the gitignored env files copied from the main checkout** (`/Users/kion/code/everycent`). Two files, neither tracked so neither comes with a fresh worktree:
  - Rails root `.env` — holds `GOOGLE_CLIENT_ID` / `GOOGLE_MCP_CLIENT_ID`. Without it, `Auth::GoogleController#create` raises `KeyError` on `ENV.fetch('GOOGLE_CLIENT_ID')`.
  - `webclientv4/.env.local` — holds `VITE_GOOGLE_CLIENT_ID`. Without it, the Google sign-in button silently doesn't render (`LoginPage.vue` early-returns).
  - `dotenv` (Rails) and Vite both read env only at boot — **restart both servers after copying**. Use distinct ports (e.g. Rails `3001`, Vite `4201` via `VITE_API_BASE_URL=http://localhost:3001`) so you don't collide with the main worktree's running servers.

## Worker Dispatch
When dispatching workers, read `~/.claude/docs/worker-dispatch-protocol.md` first.

## Domus Workflow
See `.domus/reference/agent-instructions.md` for domus workflow rules (task lifecycle, dispatch, CLI commands, staff roles).
- **Don't assume task frontmatter fields** — domus evolves and field names go stale. Let the CLI generate frontmatter and read the actual created file.

## Cypress E2E Tests
See `webclientv4/cypress/CLAUDE.md` for E2E test rules.

## Knowledge Base
The agent-facing system-of-record lives in `knowledge-base/` — an OKF bundle (table / concept / tracking / legacy files) documenting how Everycent actually works: facts, mechanics, history, rationale. It captures what the code **can't** tell you (the why, non-obvious mechanics, history, invariants) — not a restatement of the code. Read `knowledge-base/about.md` for the reading guide and conventions.

**Always-loaded (tier 1) — read both at session start:**
- **`knowledge-base/vocabulary.md`** — the generated lexicon. Terms with compressed definitions, so we share language. Read it first.
- **`knowledge-base/index.md`** — the bundle root: lists the *areas* (`tables/`, `concepts/`, `tracking/`, `legacy/`), not individual files. Tells you what the KB holds.

**On-demand (tier 2):** each area's `index.md` is the generated listing of its files (from their `description`). **Load the relevant area's `index.md` before reasoning about, explaining, or modifying anything in that area.**

**Forced lookup before absence/derivation claims.** Before (a) asserting Everycent lacks a feature or behaves a certain way, or (b) deriving domain behavior from code/schema alone, consult the KB first: check `vocabulary.md`, load the relevant area `index.md`, and open the named file. Schema is ground truth for *structure*; the KB is ground truth for *meaning*. Only after that lookup may you state what the system does or doesn't do.

**Generated, never hand-edited.** `vocabulary.md` flows from each file's `definition` (+ `term:` + `lexicon: true`); the per-area `index.md` files flow from each file's `description`. After changing a `definition` run `rake kb:vocabulary`; after changing a `description` (or adding/removing a file) run `rake kb:index`. Both `:check` variants run in pre-commit when `knowledge-base/` files are staged. The root `index.md` is hand-maintained (areas only).

- **When documenting a new concept**, follow the frontmatter contract in `about.md` (`type`, `description`, and `definition` + `lexicon: true` if it names a term), then regenerate.
- If a documented contract diverges from code behavior, that's a potential bug — flag it.
