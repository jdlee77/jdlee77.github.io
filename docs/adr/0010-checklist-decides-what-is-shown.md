# A checklist issue decides which repos are shown

Extended by [0011](0011-go-to-repo-from-the-checklist.md): the Checklist also chooses the Go-To.

## Context
The owner wants to choose what appears, their own repos and starred ones, by ticking a list, without editing files. Choosing was split between `hide` in `projects.yml` and membership of a List, and a starred repo in no List silently stayed off the page.

## Decision
The update workflow maintains one issue in this repo, with a task-list line per repo. Ticked means shown. It replaces `hide` and `hide_lists`; Lists remain as headings, and ticked stars in no List appear under "Other finds". The first Checklist copies what the page shows; afterwards the owner's new repos start ticked and new stars unticked. Ticking a box starts the workflow. Only an issue created by `github-actions[bot]` is trusted.

## Consequences
- Choosing needs no file editing, and works wherever GitHub renders tick boxes.
- The workflow needs `issues: write`.
- The repo is public, so the Checklist, unticked repos included, is visible to anyone.
- The issue's text is rewritten when repos change; only ticks survive. A tick made in the same instant as a rewrite could be lost and need ticking again.
- A star filed in a List no longer appears until it is ticked.
- If the issue is deleted, a new one is made from what the page shows then.
