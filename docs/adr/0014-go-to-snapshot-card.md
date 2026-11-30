# The Go-To is a snapshot card

## Context
[0013](0013-tile-wall-and-lightbox.md) made the [Go-To](0011-go-to-repo-from-the-checklist.md) a slim band with its name, date and link. The owner wants the project shown off, but kept small enough not to take attention from their own projects.

## Decision
- The band becomes one card between the top of the page and the grid, smaller than a project card and starting at the same edge as the rest of the page: a small Preview beside its heading, date, name (the owner muted, with no avatar), description (cut after three lines, five on narrow screens), Note, Status light, language, stars and plain text links. Narrow screens narrow the picture and keep it beside the text.
- The card links straight to the demo, if there is one, and to GitHub. It does not open the Lightbox. Selecting anywhere else on it follows the first of those links.
- The Go-To gets a Preview whether or not it is also a Highlight.
- If it has no demo, its Preview is the first large picture in its README, since a listing of its files says little about the project. Small pictures such as badges are passed over. With no such picture, it is the GitHub page as for any repo.
- Whatever it shows, the picture is a whole 16:10 thumbnail, never cropped to the card's height.
- The heading stays amber, as on the card the owner approved. A design review suggested a muted one, since amber also marks the keyboard focus and a Status light; it was not taken.

## Approval
On 2026-11-29 the owner approved keeping the card as described above, with the changes made after design and test reviews to the version first approved: it moved from the centre to the left edge, lost the avatar, frames its picture, follows its first link from anywhere on it, cuts the description later, and so stands taller on phones.

## Consequences
- A newly chosen Go-To that is not a Highlight shows without a picture until the picture job has run.
- The first large picture may not be the best one; a logo or banner would be taken.
- A Go-To that is also a Highlight has the one README picture on both cards, and gets its GitHub page back when it stops being the Go-To.
