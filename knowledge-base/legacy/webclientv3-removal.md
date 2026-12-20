---
type: concept
title: webclientv3 (Angular) removal
description: >-
  Why the Angular 14 frontend's source was deleted in 2026-12 while its built
  assets in public/v3 were kept, where the source lives now (tag
  webclientv3-final), and how deploys keep public/v3 intact.
tags: [legacy, deprecated, frontend, angular, dependencies, deploy]
timestamp: 2026-12-20T00:00:00Z
status: deprecated
---

# webclientv3 (Angular) removal

The Vue app (`webclientv4/`) replaced the Angular 14 app (`webclientv3/`).
Angular was kept as a frozen safety net, but by 2026-12 nobody had touched it for
a long time, and it was costing real time.

## Why the source went

Its dependency tree produced a **steady stream of Dependabot security PRs that
could never be merged**: each security fix for a small transitive package
(webpack-dev-middleware, cross-spawn, piscina, …) required a major bump of
`@angular-devkit/build-angular` (14 → 22), `npm` (5 → 12), or Cypress
(3 → 16) — i.e. an Angular migration. A `.github/dependabot.yml` ignore rule for
those majors **did not help**: ignore rules match the package being fixed, not
the parent it drags along. Merging the mergeable ones made Dependabot open fresh
waves. Deleting the manifest was the only lasting fix.

## What exists now

- **Source**: removed from master on 2026-12-20 (PR #256). The last commit with
  it is tagged **`webclientv3-final`** (`063aee5`).
- **Built assets**: `public/v3/` is still committed and still served at `/v3`
  (Rails static files). Removing it is a pending, separate decision.
- **Deploys**: the Vue build runs with `--emptyOutDir` (clearing stale hashed
  bundles from `public/`), which also wipes `public/v3/`; the deploy skill
  restores it with `git checkout -- public/v3`. Until `public/v3` is removed,
  never run an emptying build without that restore.
- `.github/dependabot.yml` was deleted with it — its only entry was the v3 rule.
