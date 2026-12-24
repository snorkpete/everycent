# Code Review Guide

Read this before making changes, and check your work against it before opening a PR. These are the things reviews in this repo keep catching.

## Use what's already there
- **Look for the Rails way first.** Before writing a custom loader, cache or helper, check whether a scope, relation or association does the job. If Rails has no built-in answer, say so in a comment.
- **Follow the project's existing patterns.** Use `respond_with`, the existing param helpers and the existing names. Don't swap in `render json` or rename something without a reason you can state.
- **Leave schema comments to annotaterb.** The `== Schema Information` block at the top of models and serializers is generated: never hand-edit, copy or delete it. After a migration, run `bundle exec annotaterb models`. A serializer named after no model (e.g. `weekly_allocation_serializer.rb`) is annotated only if `.annotaterb.yml` lists its pattern. The pre-commit hook runs `annotaterb models --frozen` and fails when a block is stale or missing.
- **Search for a utility before writing one.** For example, sum a list with `total()` (`webclientv4/src/app/shared/util/total.ts`), not a fresh `reduce`.
- **Normalize a value in one place.** When the same comparison happens in several spots, give it one helper, e.g. IBANs via `normalizeIban()` (`webclientv4/src/app/shared/util/normalizeIban.ts`). If the server compares the same value, its rule must match (`ImportValidation#normalize_iban`), or the two sides disagree.

## Keep it simple
- **Write the smallest change that works.** If a reviewer could cut it to three lines, it should have been three lines.
- **Fix the data, don't guard against it.** If a column should never be empty, make it `NOT NULL` with a default, fixing old rows in the migration. Then drop the `.to_i`, `?? 0` and `NULLS LAST` guards. Don't defend against states the system doesn't allow.
- **Make types match the real contract.** A field the server always sends is required in the TypeScript type, not optional.

## Prove it
- **Back up claims with evidence.** "This preload isn't needed" needs proof, such as a query log or a test, and the proof goes in the PR description.
- **Don't test impossible states.** A test for "budget name missing", when the server always sends it, tells the next reader it can be missing.
- **Describe the system as it is now.** Don't keep tests asserting that a removed field is gone. Don't add history notes to the knowledge base or comments.

## Explain the non-obvious
- **Add a short comment wherever the reason isn't visible in the code.** For example, a read-after-write, or why a copy drops a link. One or two sentences, not an essay. That includes framework constructs a reader may not know, such as `defineSlots` on a generic component.
- **Write error messages the user can act on.** If something blocks the user, show them where to fix it, such as a link to the conflicting record.

## PRs
- **Keep PRs small.** Split unrelated work (a performance fix, a data-model change, audit fixes, UI tweaks) into separate PRs so each is easy to review.
- **Visual changes need before/after screenshots, attached on GitHub — never committed.** See "Pull Requests" in `CLAUDE.md`.
