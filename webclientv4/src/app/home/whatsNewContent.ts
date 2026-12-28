// Curated "what's new" content for wifey-facing home page.
// Tiered by impact: HIGHLIGHTS are things she should actively know about
// (changes that affect her workflow or need a moment of explanation).
// NOTEWORTHY are smaller quality-of-life improvements worth mentioning.
// Prune entries when they're no longer new.

export interface Highlight {
  title: string;
  body: string;
  date: string; // ISO date — display format handled by the component
}

export const HIGHLIGHTS: Highlight[] = [
  {
    title: "Weekly pacing: see how this week's spending is going",
    body: "For day-to-day spending like groceries or eating out, you can now track the month week by week. In the budget editor, tick Weekly? on the allocations you want to follow, then open Weekly Pacing from the current budget. Each week (Saturday to Friday) shows its allowance, what's been spent and what's left. The toggle at the top sets how allowances work: Rolling (overspending one week shrinks the weeks after it) or Even split (each week gets a fixed share and overspending is just flagged).",
    date: '2026-12-28',
  },
  {
    title: 'Import transactions by pasting them in',
    body: 'On the Transactions page, the Import menu has a new "Import via AI" option. Paste transactions copied from anywhere (a bank website, an email, a PDF) and it turns them into transactions for you to review before saving. It uses the AI model built into Chrome or Edge, so your statement text never leaves the computer. The first time, it may need a few minutes to download the model. If the option is greyed out, the label says why.',
    date: '2026-10-18',
  },
  {
    title: 'Special events now add up across budgets',
    body: 'If a special event runs across more than one budget period (like a trip that spans two months), each allocation now shows once with the amounts added together. Use the Summed / By Budget button at the top to switch back to the per-budget view.',
    date: '2026-10-03',
  },
  {
    title: 'Report a problem right from chat',
    body: 'Chat has a new bug-reporting mode: turn it on, describe what went wrong in plain English, and it gathers the details and saves a report for Kion to look at later.',
    date: '2026-06-29',
  },
  {
    title: 'Ask Everycent your budget questions',
    body: 'The Chat section answers plain-English questions about your budget from your real data — e.g. "Where did we overspend last month?", "Are any sink funds running low?", "How much did we lean on savings this month?", or "Which categories do we keep misjudging?" (Still uses the local AI model on Kion\'s PC — ask before trying it.)',
    date: '2026-06-29',
  },
];

export const NOTEWORTHY: string[] = [
  "Special event totals are now always up to date: spent and allocated amounts are worked out from the event's allocations instead of being saved separately. Allocations already taken by another event link straight to it.",
  'Imported transfers between your own accounts now show which account they went to or came from, and are left out of auto-allocate.',
  'The icons are back on the budget toolbars on mobile.',
  "On a special event, click the eye icon next to an allocation to see the transactions behind what was spent. In the summed view, each budget's transactions are listed separately with a subtotal.",
];
