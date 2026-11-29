# Quieter cards, a clearer wall and a two-column lightbox

## Context
A design review of the live page found the [tile wall](0013-tile-wall-and-lightbox.md) too dim and covered to read, the projects far down on a phone, card details that repeated or said nothing, edges that nearly vanished and a [Lightbox](0013-tile-wall-and-lightbox.md) that wasted space. Testing found faults in how the page loads and keeps the focus.

## Decision
- The wall shows more: a narrower shade, brighter pictures and crisper edges. The headline text stays on the nearly solid part. On narrow screens the wall is shorter.
- Each figure under the headline is one unbroken piece.
- A card of the owner's own repo has no avatar. Only a card with a demo has a badge. A repo with no commits in the last 12 months shows its last push in their place.
- The Lightbox has the picture beside the details on wide screens. It leaves out the last push, which the status says, and the stars of an own repo that has none. Close follows the arrows.
- The focus returns to what opened the Lightbox only if the keyboard did. Opened by pointer or touch, nothing is left focused afterwards.
- Nothing under the headline shows until its content has arrived, and nothing scrolls smoothly until then.

## Consequences
- A page whose script never arrives shows the lower part after five seconds, with its loading line.
- A screen reader that activates a card by touch may not be returned to it after the Lightbox.
