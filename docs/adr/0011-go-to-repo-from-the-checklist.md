# The Go-To repo is chosen on the checklist

Changed by [0013](0013-tile-wall-and-lightbox.md): with no radar, the Go-To is a slim band above the grid.

Changed by [0014](0014-go-to-snapshot-card.md): the Go-To is a card with a picture.

## Context
The owner wants to show the one repo by someone else that they are reaching for right now, and to change it as easily as they tick a box. The Field Kit says what is recommended, not what is in use at the moment.

## Decision
The [Checklist](0010-checklist-decides-what-is-shown.md) gets a **Go-To** section at the top, with a task-list line for every public repo by someone else that the owner has starred, ticked for the Field Kit or not. At most one is the Go-To, and the page shows it under the radar; with none, the panel is hidden.

The boxes act as radio buttons. The workflow compares the section with the Go-To recorded in `data/repos.json`: a tick on any other repo wins, and the old one is unticked when the issue is rewritten. Of several new ticks, the first in the section wins; the section is in name order. Unticking the Go-To clears it, and so does the repo leaving the stars (unstarred, deleted, private or renamed).

Ticks in this section and below it are read separately, so the same repo can be ticked in one and not the other. `go_to.since` is when the workflow first saw the tick, and is carried over while the Go-To stays the same. It gets no Radar blip.

## Consequences
- Choosing needs no new place to go and no file editing.
- The workflow cannot stop a second box being ticked; it tidies up on its next run.
- Every eligible star appears twice in the issue, which brings it to GitHub's limit on the length of an issue (65,536 characters) with about half as many stars. Past the limit the update fails and the site keeps its previous data.
- The Go-To and its date live only in `data/repos.json`. If the issue has no Go-To section to read (a new or deleted issue), the recorded Go-To stays.
- A run without a token cannot fetch stars, and keeps the recorded Go-To.
- Renaming the Go-To repo clears it, as renaming a repo loses its tick.
