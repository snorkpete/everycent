#!/usr/bin/env python3
"""3-way merge of a conflicted package-lock.json, package by package.

Usage (inside a merge that conflicted on the lockfile):
  git show :1:$F > /tmp/b.json; git show :2:$F > /tmp/o.json; git show :3:$F > /tmp/t.json
  python3 -I lockmerge.py /tmp/b.json /tmp/o.json /tmp/t.json $F && git add $F

Takes whichever side changed each value relative to the base; recurses into
objects so both sides' edits to one package entry survive. Prints any value
both sides changed differently ("true conflicts" -- theirs wins; inspect them).
Keeps npm's key order (ours, with theirs' new keys inserted after their
predecessor), so the diff stays as small as the original PR's.
"""
import json
import sys

base, ours, theirs = [json.load(open(p)) for p in sys.argv[1:4]]
conflicts = []


def merge3(b, o, t, path):
    if o == t:
        return o
    if o == b:
        return t
    if t == b:
        return o
    if isinstance(o, dict) and isinstance(t, dict):
        b = b if isinstance(b, dict) else {}
        out = {}
        for k in dict.fromkeys(list(o) + list(t)):
            v = merge3(b.get(k), o.get(k), t.get(k), f"{path}.{k}")
            if v is not None:
                out[k] = v
        return out
    conflicts.append(path)
    return t


merged = merge3(base, ours, theirs, "")
pkgs = merged["packages"]
order = [k for k in ours["packages"] if k in pkgs]
theirs_keys = list(theirs["packages"])
for i, k in enumerate(theirs_keys):
    if k in pkgs and k not in order:
        prev = next((theirs_keys[j] for j in range(i - 1, -1, -1) if theirs_keys[j] in order), None)
        order.insert(order.index(prev) + 1 if prev else 0, k)
merged["packages"] = {k: pkgs[k] for k in order}

print("true conflicts:", conflicts)
with open(sys.argv[4], "w") as f:
    json.dump(merged, f, indent=2)
    f.write("\n")
