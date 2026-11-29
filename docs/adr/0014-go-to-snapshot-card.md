# The Go-To is a snapshot card

## Context
[0013](0013-tile-wall-and-lightbox.md) made the [Go-To](0011-go-to-repo-from-the-checklist.md) a slim band with its name, date and link. The owner wants the project shown off, but kept small enough not to take attention from their own projects.

## Decision
- The band becomes one card between the top of the page and the grid, smaller than a project card: a small Preview beside its heading, date, name, description (cut after two lines), Note, Status light, language, stars and plain text links. Narrow screens narrow the picture and keep it beside the text.
- The card links straight to the demo, if there is one, and to GitHub. It does not open the Lightbox.
- The Go-To gets a Preview whether or not it is also a Highlight.
- If it has no demo, its Preview is the first large picture in its README, since a listing of its files says little about the project. Small pictures such as badges are passed over. With no such picture, it is the GitHub page as for any repo. The picture is shown whole.

## Consequences
- A newly chosen Go-To that is not a Highlight shows without a picture until the picture job has run.
- The first large picture may not be the best one; a logo or banner would be taken.
- A Go-To that is also a Highlight has the one README picture on both cards, and gets its GitHub page back when it stops being the Go-To.
