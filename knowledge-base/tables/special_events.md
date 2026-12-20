---
type: table
title: special_events
term: special-event
definition: "Named occasion grouping allocations across budgets, with a typed-in target; allocated and spent totals are derived from its allocations. Primarily a retrospective cost-analysis tool."
lexicon: true
description: >-
  A discrete non-recurring spending occasion (vacation, birthday, Christmas) that
  groups allocations across multiple budgets. Only the target is stored; allocated
  and spent are derived from the allocations on every read.
resource: everycent:table:special_events
tags: [table, events, cross-budget]
timestamp: 2026-06-17T00:00:00Z
---

# special_events

A discrete, non-recurring spending occasion — a vacation, birthday, Christmas —
that groups the [allocations](/tables/allocations.md) belonging to it so it can be
analyzed as a unit. This is the home of the `event`
[budget_role](/concepts/budget-role-analysis-sections.md).

`acts_as_tenant :household`; `has_many :allocations`; `name` required.

## Why it's a table, not just a category

An event `has_many :allocations`, and each allocation belongs to a *budget* (a
month). So a special event **stitches allocations across multiple monthly budgets
into one logical occasion** (a vacation spanning a month boundary; Christmas spend
starting in November). Categories are per-allocation tags; an event is a
cross-budget grouping — hence a separate table.

## Schema

| Column | Meaning |
|---|---|
| `id` | Primary key. |
| `name` | Event label ("Summer Trip 2025"). Required. |
| `target_amount` | What you mean to spend on the event, **typed in by the user**. Not derived from anything. Default 0, ≥ 0. (Was `budget_amount` before 2026-12.) |
| `start_date` | **Ordering only** — events are listed by occurrence (descending), typically the first day of the vacation. No timespan semantics; nothing keys off it. |
| `household_id` | Tenant scope. |
| `created_at` / `updated_at` | Timestamps. |

## Three figures: target, allocated, spent

| Figure | Source |
|---|---|
| **Target** | `target_amount`, typed in. |
| **Allocated** | `SpecialEvent#allocated_amount` = Σ `allocation.amount` over the event's allocations. |
| **Spent** | `SpecialEvent#spent_amount` = Σ `allocation.spent` (net; can be negative when refunds exceed spending). |

The screens also show two differences: **Unallocated** = target − allocated (the
"wiggle room": budgeted for the event but not yet assigned to allocations) and
**Remaining** = target − spent.

Allocated and spent are **derived on every read, never stored**. Until 2026-12
the event stored `actual_amount`, a copy of spent that the frontend computed and
saved when the event's allocations were saved; it went stale whenever an
allocation's amount or transactions changed, so it was dropped. To answer "what
did this event cost", use `spent_amount`.

`SpecialEvent.load_with_totals(relation)` loads events with their allocations,
each allocation's budget and category, and spent, in a fixed number of queries
however many events and allocations there are (see
[allocations](/tables/allocations.md), "Loading spent for a list").

## One event per allocation

`allocations.special_event_id` means an allocation belongs to **at most one**
event. `SpecialEvent#assign_allocations` refuses (and changes nothing) if any
requested allocation already belongs to another event, instead of silently
moving it; the editor greys those out and names the other event. Deleting an
event unlinks its allocations (`dependent: :nullify`). Copying a budget does
**not** carry the link over (see [copy budget](/concepts/copy-budget.md)).

> Provenance: the special-events implementation came entirely out of an early
> AI-assisted experiment (Cursor, Nov 2025) — a first run at AI-first "vibe coding"
> that optimized for speed of exploration over review rigor, with limited tool
> access at the time. A hand-built version would have been designed differently;
> the frontend-trusting, server-light pattern here is an artifact of that
> experiment. Useful archaeology when reasoning about this code.

## Consumption & settings

`SpecialEvent.preloaded` eager-loads `allocations: [:budget, :allocation_category,
:transactions]` — the natural access is "the event with all allocations, each with
its budget, category, and actual transactions."

The special-events UI filters allocations by budget + category (nothing shows
until a budget is picked). `settings.default_allocation_category_id_for_special_events`
sets which category is **pre-selected** in that filter — a UI convenience (a
household can keep a dedicated `event`-role category). See [settings](/tables/settings.md).
