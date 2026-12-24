# PR explainer descriptions: what we tried and learned

Status: **paused** (2026-12-24). Pick up again before turning this into a skill or a CODE_REVIEW.md section.

## The goal

Make code review manageable by having agents explain a change before the reviewer reads the diff, not by having agents do the review. The reviewer should arrive knowing why the change exists, how it fits, and what to check, so the diff is confirmation rather than discovery. The reviewer is a visual learner and often reviews from a phone.

## The format we settled on (pilot: weekly pacing, #261 and #268)

- **Overview PR:** the original big PR (#261), reopened as a draft titled "don't merge". It holds the shared context and links to the small stacked PRs (#264–#272) where the code is actually reviewed.
- **Reader:** knows Everycent. Background the reader might lack (what an allocation is) goes in collapsible `<details>` blocks.
- **Top of each PR, skimmable:** where it sits in the series (diagram, this PR highlighted), what it does, one picture of the change, a worked example with real numbers, what to check, and a reading guide (file order, line counts, what to look for).
- **Collapsed below:** step-by-step arithmetic, rule diagrams, what the tests cover, background.
- **Small PRs:** use judgement and give them a lighter version.
- **Worked examples:** run the real code to get the numbers, not hand calculation. Doing this surfaced a real design question in Rolling mode (how the current week counts toward what's left).

## Visual tooling that worked

- **Mermaid** in the description, checked locally first by rendering it with the `mermaid` npm package in Playwright. Rendering caught diagrams that parsed but read badly (wide left-to-right charts become tiny); prefer top-to-bottom layouts.
- **Charts and calendars:** small HTML pages screenshotted with Playwright at deviceScaleFactor 2, committed under `docs/pr-screenshots/<topic>/explainer/`, linked by commit SHA.

## Where it breaks: viewing on a phone

| Surface | Mermaid | Images |
|---|---|---|
| github.com in a desktop browser | renders | renders |
| GitHub mobile website | renders | some, not all |
| GitHub mobile app | shows source text | Markdown images inside tables show as URLs |

## What we tried for images, and what happened

1. Images inside a before/after Markdown table, `raw.githubusercontent.com` URLs: fine on the web; bare URLs in the mobile app.
2. Images moved out of tables, HTML `<img>` tags, `github.com/.../blob/<sha>/...?raw=true` URLs, Mermaid also rendered to PNG with the source collapsed below: the first `<img>` showed in the mobile app.
3. **But** something on the cloud session's write path to GitHub rewrote some of the tags in transit: it escaped `<` to `&lt;` and wrapped the URL in backticks. The local files were correct.
4. Switching to Markdown `![alt](url)` syntax, with either URL form, went the same way. The `!` was removed and the URL wrapped in backticks on every image. It also replaced the description's footer.
5. The same `raw.githubusercontent.com` image links had gone through untouched when the PRs were first created earlier in the session, so the filter isn't simply about the URL format.

Conclusion so far: a cloud session currently can't reliably post image embeds in PR descriptions. The likely cause is a safety rule on outbound GitHub writes, since image URLs can be used to leak data. Not confirmed.

## Options to try next

- Post the descriptions from a local machine (`gh api -X PATCH repos/<owner>/<repo>/pulls/<n> -F body=@file.md`) and see which image form the mobile app displays.
- Drag images into the GitHub web editor, so GitHub hosts them as `user-attachments` uploads.
- Find out what the cloud write filter allows, and whether it can be configured.
- Consider whether a different surface (a published page per PR, linked from the description) serves phone review better than the PR description itself.
