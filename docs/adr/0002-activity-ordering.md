# Activity is the 12-month commit count

Amended by [0018](0018-activity-counts-own-commits.md): only the owner's and their coding agents' commits count.

The "hide beats pin" rule is replaced by [0010](0010-checklist-decides-what-is-shown.md): an unticked repo is not shown, even if pinned.

## Context
The most active repos belong at the top. Stars measure attention rather than work, and last push alone lets a one-line fix outrank months of effort.

## Decision
Order Units by:
1. Pinned repos, in pin order.
2. Commits in the last 12 months, descending.
3. Most recent `pushed_at`, to break ties.

Hide beats pin: a repo listed under both `hide` and `pin` is Hidden. Nothing is pinned initially. Status lights are separate and reflect only the last push.

The data script applies this order when it writes `data/repos.json`; the page shows Units in file order.

## Consequences
- Counting commits costs extra API requests (commits endpoint with `since`, paginated).
- A repo with many small commits outranks one with a few large ones; pins are the manual correction.
- A recently pushed (green) repo can sit below a yellow one.
- Hiding a repo never requires unpinning it first.
- Commits are counted on the default branch only. Whose commits count is set by [0018](0018-activity-counts-own-commits.md).
