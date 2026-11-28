# Owner settings in projects.yml, read as a YAML subset

## Context
The owner edits the hide list, pins and Overrides by hand. JSON parses without dependencies but allows no comments and punishes a stray comma. Full YAML needs a library, and the data script is meant to have none.

## Decision
Keep `projects.yml` and read only the subset it needs with a small parser (`scripts/projects-yml.mjs`): the keys `site`, `list_order`, `hide_lists`, `notes`, `hide`, `pin`, `overrides` and `manual`, space indentation, one-line plain or quoted values, comments, and `[]` / `{}` or nothing for empty. Anything else, including unknown keys and fields, fails the run with a line number.

## Consequences
- The file stays commented and easy to edit, and remains valid YAML.
- Multi-line values, inline lists and anchors are not available.
- A typo stops the nightly update (the previous data stays published) instead of being silently ignored.
- A new field has to be added to the parser as well as the page.
