---
type: concept
title: Special-event tagging goes through the allocation, not the transaction
description: >-
  A transaction can only be attributed to a special event through its allocation
  (transaction → allocation → special_event). Any transaction with a NULL
  allocation_id is invisible to event tagging even when it is a real cash flow for
  that event.
tags: [domain, invariant, events, allocations, transactions]
timestamp: 2026-06-21T00:00:00Z
---

# Special-event tagging goes through the allocation, not the transaction

`special_event_id` lives on [allocations](/tables/allocations.md), **not** on
[transactions](/tables/transactions.md). There is no direct transaction → event
link. A transaction is attributed to a
[special event](/tables/special_events.md) only **indirectly, through its
allocation**:

```
transaction → allocation → special_event
```

An event `has_many :allocations`; a transaction reaches the event only by first
belonging to one of those allocations (via `allocation_id`).

## Consequence: NULL-allocation transactions are invisible to events

Because the only path runs through the allocation, **any transaction with
`allocation_id = NULL` cannot be tagged to a special event at all** — there is no
allocation to carry the `special_event_id`. This is a direct corollary of the
[budget-membership invariant](/concepts/budget-membership.md): a transaction
without an `allocation_id` is not part of the budget, and event tagging inherits
that same blind spot.

This bites precisely on the cash flows that are *genuine* event spend but never
acquire an allocation:

- **Inter-account transfers** — an event-related movement of money between two of
  a household's own accounts (see [transfers](/concepts/transfer.md)) carries no
  `allocation_id` on either leg.
- **Sink-fund drawdowns** — spend paid out of a
  [sink fund](/concepts/sink-fund.md) references a
  `sink_fund_allocation_id`, not an `allocation_id`, so it is off the event path.
- **Credit-card payments routed through a generic brought-forward allocation** —
  the payment settles against a catch-all
  [brought-forward](/concepts/brought-forward.md) line, so it is not attributable
  to the specific event the original purchase was for.

The worst case is a **large, multi-transaction purchase whose legs all have
`allocation_id = NULL`**. Consider a single big-ticket event outlay split across
several bank movements (a deposit, a balance payment, a transfer to cover it):
if none of those legs ever lands on an allocation, the whole purchase is
**un-attributable to the event**, even though it is unambiguously that event's
cost. There is no partial credit — the event simply never sees the money.

To capture such spend against an event, it has to be modelled as an
allocation first (and that allocation linked to the event); the raw transaction
alone can never carry the tag.

## Consequence for event totals

An event's allocated and spent totals are derived by rolling up the
**allocations bridged to the event** (`Σ allocation.amount`, `Σ allocation.spent`;
see [special_events](/tables/special_events.md)). They are computed on every read,
so adding an allocation, retagging a transaction, or editing an amount is
reflected straight away. (Until 2026-12 a stored copy of spent was kept on the
event and went stale on exactly those changes.)

Any real cash flow sitting on a NULL-allocation transaction is still missing from
the rollup, because it never entered the allocation bridge in the first place.
