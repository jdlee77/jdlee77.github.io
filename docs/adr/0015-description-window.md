# A description window over the cards

## Context
A card in the grid shows a picture and a name, so what a project does was seen only by opening the [Lightbox](0013-tile-wall-and-lightbox.md). The owner wants the description to pop up when the pointer is over a project.

## Decision
- Pointing at a card in the grid, in either collection, opens a small window with the repo's name, Status light and description (the blurb override, else the GitHub description). It looks like the Lightbox.
- It opens after a quarter of a second, so that passing over the grid opens nothing, and sits over the top half of the card. It is as large as its text needs, up to the card's width.
- Clicks pass through it, so clicking it opens the Lightbox like clicking the card.
- The keyboard focus opens it too, and Esc closes it.
- A repo with no description has no window.
- Touch screens have none: a tap opens the Lightbox, which has the description.
- The Tile wall and the Go-To card have none. The first is moving pictures; the second shows the description already.

## Consequences
- The window covers much of the card's picture while it is open.
- Its text cannot be selected.
- Visitors on a phone read descriptions in the Lightbox, as before.
- Assistive technology reads the description from the card, and ignores the window.
