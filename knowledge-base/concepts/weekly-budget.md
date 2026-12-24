---
type: concept
title: Weekly Budget
term: weekly-budget
definition: "Also called weekly pacing (the page's name). A page that splits the current budget into Saturday-to-Friday weeks and shows, for allocations flagged is_cumulative, each week's allowance against what was spent, so spending can be corrected mid-month. Rolling or even-split allowances."
lexicon: true
description: >-
  How the weekly budget (the Weekly Pacing page) works: why weeks run Saturday to Friday and are
  clipped to the budget's dates (4–6 weeks), why only allocations flagged
  is_cumulative are paced, and how rolling and even-split allowances differ —
  including the split of facts (backend) from allowance maths (frontend).
tags: [domain, reporting]
timestamp: 2026-12-21T00:00:00Z
---

# Weekly Budget

The weekly budget, also called **weekly pacing**, is shown on the **Weekly Pacing** page (`/budgets/weekly`, linked from the current budget)
shows how a month's day-to-day spending is tracking, week by week. The backend
concerns behind it are `WeeklyBudget` (on budgets) and `CumulativeAllocation`
(on allocations).

## Context

**Intent.** Mid-month course correction: "I've spent most of the grocery money
but I'm only two weeks in, so slow down." It answers *how much can I still spend
this week?*, not *how did the month go?* (that's [reports](/concepts/reports.md)).
Only the **current** budget matters; there is no historical view.

**Opt-in per allocation.** Only allocations with `is_cumulative = true` (the
**Weekly?** checkbox in the budget editor) are paced. In practice that's a few
allocations that many small transactions draw on over the month, such as
groceries and eating out. `is_fixed_amount` was considered as the filter and
rejected: one-off allocations (a birthday present, say) are variable too but make
no sense to pace weekly. The flag carries over when a budget is copied.

**Weeks are calendar weeks, Saturday to Friday.** Weekend spending differs from
weekday spending, so each full week holds exactly one weekend. The first and last
weeks are clipped to the budget's start and end dates, so a budget has 4 to 6
weeks (a budget starting on a Friday gets a one-day first week). Each week's
weight is its number of days.

**Two ways to set a week's allowance** (a page-level toggle):

- **Rolling** (default): a week gets its share, by days, of what's *left* in the
  allocation. Overspending shrinks the weeks that follow, which suits spending you
  can cut back on (eating out).
- **Even split**: a week gets a fixed share, by days, of the *whole* allocation.
  Overspending is flagged but doesn't change later weeks, which suits spending you
  can't skip (essential groceries).

A per-allocation mode is a likely next step; the calculation already works one
allocation at a time to allow it.

## Contract

- `GET /budgets/weekly` returns the current budget (`Budget.current`) with
  `weeks` (`start_date`, `end_date`, `days`) and only its `is_cumulative`
  allocations, each with `amount`, `allocation_category_id` and `spent_by_week`.
- `spent_by_week[i]` is net spend (withdrawals minus deposits, in cents) of the
  allocation's transactions dated inside week `i`. Transactions dated outside the
  budget period are not counted, so in rare cases the month total can differ
  from the budget page's Spent column. Transactions are preloaded once for all
  flagged allocations (no per-allocation queries).
- The **backend returns facts only**; allowances are computed in the frontend by
  `calculateWeeklyPacing({ weeks, allocations, today, mode })`, so switching mode
  needs no extra request.
- Rolling allowance for week `k` =
  `max(0, amount − committed) × days_k ÷ days remaining from week k`, rounded to
  the cent. `committed` counts past weeks at what they spent, the current week at
  the larger of its spend and its allowance (so later weeks don't grow while this
  week's money is still being spent), and future weeks at their allowance.
- Even split allowance for week `k` = `amount × days_k ÷ total days`.
- Week status: **planned** (future), **over** (spent > allowance), **used up**
  (rolling only: nothing left and nothing spent), otherwise **within**.

## Not yet done

- Per-allocation pacing mode.
- Extra weight for weekend days: short first/last weeks that are mostly weekend
  get too small a share, and an allocation spent only on one day of the week
  (e.g. a Saturday treat) gets an allowance in a first week that has no Saturday.
