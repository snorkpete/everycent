---
type: concept
title: Transfer
term: transfer
definition: "Paired transactions moving money between accounts, or between allocations and sink-fund allocations. One withdrawal + one deposit."
lexicon: true
description: >-
  How transfers model non-external money movement as exactly one withdrawal plus
  one deposit — across accounts or between allocations and sink-fund
  allocations — and the singleton pattern for sink-fund-allocation transfers
  (at most one, replaced rather than appended on recalculation).
doc_status: stub
tags: [domain, stub]
timestamp: 2026-06-20T00:00:00Z
---

# Transfer

> **Stub — restored from prior vocabulary notes; pending review against current code.**

## Context

Transfers are the mechanism for any money movement that isn't external income or spending — moving money between accounts, funding [sink-fund](/concepts/sink-fund.md) allocations, rebalancing between sink fund obligations.

Sink fund allocation transfers follow a singleton pattern — at most one transfer transaction per sink fund allocation, replaced entirely when recalculated rather than appended.

## Contract

- Creates exactly two transactions: one withdrawal, one deposit.
- Amount must be > 0, description required, transaction date within budget period.
- Supports: account-to-account, allocation-to-sink-fund-allocation, sink-fund-allocation-to-allocation.
- Each leg records the other account in
  [`transactions.transfer_account_id`](/tables/transactions.md), so
  `Transaction#transfer?` holds for both. CAMT import sets the same column for
  transfers the bank reports between household accounts. Sink-fund reallocations
  within one account ("Internal Allocation Transfer") have no other account and
  don't set it.
