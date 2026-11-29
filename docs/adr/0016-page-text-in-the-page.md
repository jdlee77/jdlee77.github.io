# The page text is written into index.html

## Context
The owner's tagline and headings reached the page only through `data/repos.json`. The page first showed its built-in text, then swapped it and moved, and search engines and link previews kept the old words.

## Decision
- **Update repo data** writes the `site` text from `projects.yml` into `index.html`: each element marked `data-site`, and the page's description. Text that is not set returns to the default in `scripts/page-text.mjs`.
- The workflow commits `index.html` with the data. This is the owner's content, published directly as in [0009](0009-content-edits-publish-directly.md).
- The page still sets the same text from the data when it loads.

## Consequences
- The workflow now changes one hand-written file. It replaces only marked text, so edit that text in `projects.yml` or `scripts/page-text.mjs`, not in `index.html`.
- A branch that changes `index.html` may meet a commit of the workflow's there when it is merged.
