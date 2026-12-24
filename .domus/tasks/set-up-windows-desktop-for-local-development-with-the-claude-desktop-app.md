# Task: Set up Windows desktop for local development with the Claude desktop app

**ID:** set-up-windows-desktop-for-local-development-with-the-claude-desktop-app
**Status:** raw
**Autonomous:** false
**Priority:** normal
**Captured:** 2026-12-20
**Parent:** none
**Depends on:** none
**Idea:** none
**Spec refs:** none

---

## What This Task Is

Get the Claude desktop app driving local Everycent development on the Windows machine, with the Rails app and Postgres running in WSL2.

Running the app natively on Windows was painful in the past. The plan is to use Linux (WSL2) only for what needs it — Rails, Vite, Postgres — and the Claude **desktop app** (not the CLI) as the agent front end. The open question is how the Windows desktop app reaches a repo, toolchain and DB that live inside WSL.

Also the vehicle for giving Claude safe DB access for its own investigations: a local copy of the data (via the `pg-pull` skill), never production credentials.

---

## Acceptance Criteria

- [ ] Decide how the Claude desktop app works against code living in WSL (options to evaluate: desktop app pointed at the WSL filesystem via `\\wsl$`, desktop app using Remote Control to a Claude Code instance running inside WSL, or repo on the Windows side with only the servers in WSL)
- [ ] Repo cloned inside the WSL filesystem (`~/code`), not under `/mnt/c` (cross-boundary file I/O is slow)
- [ ] Ruby, Node, Postgres installed in WSL; `bundle exec rspec`, `npm run test` and `npm run type-check` pass
- [ ] Rails and Vite dev servers run in WSL and are reachable from a Windows browser
- [ ] Gitignored env files in place (Rails `.env`, `webclientv4/.env.local`) — see the Worktrees section of `CLAUDE.md`
- [ ] Local DB populated with `pg-pull`; a read-only Postgres role (`SELECT` only) exists for Claude's ad-hoc queries, separate from the app's own user
- [ ] Setup steps written down (knowledge-base or `.claude/local-dev.md`, whichever fits) so the machine can be rebuilt

---

## Implementation Notes

- Production credentials never go on this machine's Claude setup; investigations run against the local copy only.
- Follow-up worth considering alongside: a pre-commit check that greps staged files against a gitignored list of real names/IBANs, to back up the public-repo PII rule mechanically.
