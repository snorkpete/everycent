#!/usr/bin/env python3
"""Show which package versions a PR actually changes, per lockfile.

Usage: python3 -I lockdelta.py <git-ref-of-PR-head>   (e.g. pr-123 after
`git fetch origin +pull/123/head:pr-123`). Compares against the merge base
with origin/master. Flags major-version jumps. Reads package-lock.json
(npm) and Gemfile.lock (bundler).
"""
import json
import re
import subprocess
import sys

ref = sys.argv[1]
run = lambda *a: subprocess.check_output(["git", *a], text=True)
base = run("merge-base", "origin/master", ref).strip()

for f in run("diff", "--name-only", f"{base}...{ref}").split():
    if f.endswith("package-lock.json"):
        a = json.loads(run("show", f"{base}:{f}"))["packages"]
        b = json.loads(run("show", f"{ref}:{f}"))["packages"]
        changes, majors = [], []
        for k in sorted(set(a) | set(b)):
            if not k:
                continue
            va, vb = (a.get(k) or {}).get("version"), (b.get(k) or {}).get("version")
            if va != vb:
                name = k.replace("node_modules/", "")
                changes.append(f"{name}:{va}->{vb}")
                if va and vb and va.split(".")[0] != vb.split(".")[0]:
                    majors.append(f"{name}:{va}->{vb}")
        print(f"{f}: {len(changes)} changes; MAJOR: {majors[:10]}")
        if len(changes) <= 10:
            print("   ", changes)
    elif f.endswith("Gemfile.lock"):
        d = run("diff", base, ref, "--", f)
        old = dict(re.findall(r"^-    (\S+) \(([^)]+)\)$", d, re.M))
        new = dict(re.findall(r"^\+    (\S+) \(([^)]+)\)$", d, re.M))
        print(f"{f}:", {k: f"{old.get(k)}->{new.get(k)}" for k in sorted(set(old) | set(new))})
