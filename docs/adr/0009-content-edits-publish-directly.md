# The owner's content edits publish directly

## Context
[0005](0005-publish-via-branch-and-owner-approval.md) sends all work through a branch and the owner's approval. For the owner's own text that approval step adds nothing. The page is static, so any editor has to commit to this repo as the owner.

## Decision
The editor is GitHub itself: Lists for what is highlighted, and `projects.yml` in GitHub's web editor for text and settings, committed straight to `main`. Layout, colors and code still go through a branch and approval. The public page has no edit button.

## Consequences
- No new accounts, tokens or third-party apps.
- A mistake in `projects.yml` fails the update; the site keeps its previous data.
- Editing means YAML, not forms.
