# Highlights come from the owner's public star Lists

Changed by [0010](0010-checklist-decides-what-is-shown.md): Lists now only group Highlights; the Checklist decides which are shown.

## Context
The owner wants to recommend other people's projects and to choose them personally. Showing every starred repo would publish casual bookmarks as endorsements, and typing repo names into a file repeats work GitHub already does.

## Decision
Show every public List as a group in the Field Kit, read by the data script through GitHub's GraphQL API with the built-in `GITHUB_TOKEN` (tested before building; REST has no Lists endpoint). `projects.yml` can order or hide Lists and add Notes. The owner's own repos are skipped, a repo appears once, and Highlights get no Activity or Radar blip.

## Consequences
- Curating needs only GitHub: star a repo and file it in a List, from any device.
- A starred repo in no List is not shown.
- Lists are a GitHub public preview and may change. A failure stops the update and the site keeps its last good data.
- Local runs without a token cannot read Lists and keep the ones already in the data file.
- Star counts change often, so the workflow commits more often.
