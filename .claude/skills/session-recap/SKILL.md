---
name: session-recap
description: Use in a Claude Code cloud session (CLAUDE_CODE_REMOTE=true) to write a dated session recap for the user's second brain, rebuilt from the transcript on disk so nothing lost to compaction is missed. Fires on /session-recap and on loose phrasing that signals the end of a session, such as "session recap", "let's recap", "recap the session", "closing off now" or "wrapping up", and when the user agrees it's a good stopping point.
version: 1.0.0
---

# Session recap (cloud sessions)

The user keeps a second brain (a knowledge base in its own repo). Locally they turn compaction off and, at a stopping point, ask Claude for a **session recap**: the raw notes of the session, saved into the second brain's inbox with a date in the name. Processing moves only new, non-duplicate information into the knowledge base, then archives the whole recap file in that repo.

So a recap does two jobs: it lets the next session resume, and it is a dated historical record of what happened when, to check back on later. Call it a session recap, not a handoff.

Cloud sessions compact on their own and their containers are reclaimed without warning, so this skill rebuilds the recap from the full transcript before that happens.

Cloud sessions only. If `CLAUDE_CODE_REMOTE` is not `true`, stop: the user has their own skill for local sessions.

## What goes in, and what doesn't

**Capture everything relevant, big or small.** Small decisions and their reasons are exactly what compaction loses, so they matter most.

Include:
- decisions, with the reason and the options rejected;
- the user's own words, quoted, wherever they explain a decision, a preference or a rule;
- surprises, gotchas and bugs found, with the fix;
- what was tried and failed, and why;
- open items, deferred ideas and unanswered questions;
- how the user works: preferences and feedback seen in this session;
- environment lessons (what was blocked, what worked);
- where the work stands now.

Skip plain facts the code or the commit history already tells (files changed, line counts per commit, function signatures). Where the repo already holds something (CLAUDE.md, the knowledge base, a PR description), point to it in one line and add only the reasoning and history the repo lacks.

Real data is allowed in the recap: it goes to the user's private second brain. **Never commit a recap to this repo**, which is public, and keep real data and personal names out of this skill file.

## Steps

### 1. Open the document first

**Name it with the date:** `Session recap YYYY-MM-DD: <topic>`, using the date the recap is written. Inside, give the dates the session covered when it spans several days, and date events where the transcript shows when they happened. The dates are what make the archived recap useful as history.

Until the second-brain repo is attached to cloud sessions, the recap is a **Claude Doc**. Create it before doing any research, following the Claude Docs connector's own instructions: the title, then one pending block per section. The user watches it fill.

Default sections. Adapt them to the session: drop a section with nothing in it, add one the session needs.
1. Where we left off: state at the end, open items as tasks, deferred ideas
2. Product decisions and why (feature work)
3. Implementation decisions, rejected alternatives, gotchas
4. Process experiments: what was tried, what worked, what didn't
5. Conventions adopted, and why, including ones said but not yet codified
6. How the user works
7. Cloud environment: limits and workarounds
8. Anything about the second brain or the recap process itself

Once the user's second-brain repo is attached, commit the recap to its inbox instead, keeping the date in the file name. Ask the user once which path and file-name format the inbox expects, then record the answer here.

### 2. Rebuild the session from the transcript

Don't rely on what is in context: it may be a compacted summary. The full transcript is the newest `*.jsonl` under `~/.claude/projects/<project folder>/`. Extract the dialogue (user messages, your replies, the user's answers to questions) into the scratchpad and read all of it:

```bash
python3 -I - <<'EOF'
import json, glob, os
f = max(glob.glob(os.path.expanduser('~/.claude/projects/*/*.jsonl')), key=os.path.getmtime)
out = open(os.environ.get('OUT', '/tmp/convo.txt'), 'w')
for line in open(f):
    try:
        o = json.loads(line)
    except ValueError:
        continue
    if o.get('type') not in ('user', 'assistant'):
        continue
    c = o.get('message', {}).get('content')
    parts = [c] if isinstance(c, str) else [
        p.get('text', '') for p in (c or []) if isinstance(p, dict) and p.get('type') == 'text'
    ]
    for s in parts:
        if s.strip() and not s.startswith('<system-reminder>'):
            out.write(f"\n===== {o['type'].upper()} =====\n{s}\n")
EOF
```

Set `OUT` to a path in the scratchpad. Answers to the question tool arrive as tool results, so search the raw transcript for them too. Images the user shared are saved next to the transcript; look at them if they carried information.

### 3. Gather what lives outside the transcript

- PR review comments and review summaries the user left (`gh api repos/<owner>/<repo>/pulls/<n>/comments` and `/reviews`). These often hold the reasoning behind a rule.
- Notes written to unmerged branches during the session.
- The current state: what merged, which branches are left, what is still open.

### 4. Write one section at a time

Fill one section per call so the user can watch. Lead each section with its point. Use tables for decisions (chosen / rejected and why) and for logs of attempts. Quote the user exactly, transcription slips included; don't polish their words.

### 5. Verify before handing over

- Check every number and quote against its source (the transcript, GitHub, the repo). Fix anything that doesn't match.
- Re-read the whole document as a new session would: could it resume the work from this alone?
- Remove contradictions between sections (counts in a lead that don't match the table below).

### 6. Hand over

Give the link in one line. Say what the recap does not cover, if anything. Remind the user that it lives outside the repo, so moving it into the second brain's inbox is their step until the repo is attached.
