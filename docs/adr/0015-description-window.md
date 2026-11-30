# A description window over the cards

## Context
A card in the grid shows a picture and a name, so what a project does was seen only by opening the [Lightbox](0013-tile-wall-and-lightbox.md). The owner wants the description to pop up when the pointer is over a project.

## Decision
- Pointing at a card in the grid, in either collection, opens a small window with the repo's description (the blurb override, else the GitHub description). It looks like the Lightbox.
- It opens after a quarter of a second, so that passing over the grid opens nothing; moving on soon after one closes opens the next at once. It is as large as its text needs, up to the card's width, and five lines.
- On a card it starts in the top half, under the "Live demo" badge, with no name, which the card shows. It never leaves its card: with too little of the card on the screen to hold it, none opens.
- The pointer can move onto it; it and its card or tile count as one place. Clicking it opens that repo's Lightbox.
- The keyboard focus opens it too, and Esc closes it. A pointer passing elsewhere gives it back.
- A repo with no description has no window.
- Touch screens have none: a tap opens the Lightbox, which has the description.
- [Tile wall](0013-tile-wall-and-lightbox.md) tiles have it too, headed by the Status light and name and cut at three lines. A tile is small and may be partly out of view, so the window goes over the part in view and may be wider than it, up to 18rem. The tile's own name tag hides meanwhile.
- Pointing at any tile opens it, since the copies look like the named tiles; only the named tiles carry the description for assistive technology.
- A tile mostly hidden under the shade behind the headline, or in the fade at the wall's top or bottom, opens none, as the window would seem to come from nowhere.
- The Go-To card has none: it shows the description itself, cut only if long.

## Approval
On 2026-11-29 the owner approved keeping the changes made after design and test reviews to the window first asked for: it starts under the badge without the name, cuts long text, takes clicks, and stays closed over a card or tile too little in view.

## Consequences
- The window covers much of the card's picture, or most of a tile, while it is open.
- Its text cannot be selected, and a long description is read in full in the Lightbox.
- Over a tile, it can cover neighboring tiles; the pointer must leave it to reach them.
- Visitors on a phone read descriptions in the Lightbox, as before.
- Assistive technology reads the description from the card, and ignores the window.
