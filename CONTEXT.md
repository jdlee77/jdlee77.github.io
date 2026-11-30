# Portfolio Landing Page

Jon Lee's showcase of the things built and published on GitHub as `jdlee77`, ordered so the most active work is seen first, followed by other people's projects the owner recommends.

## Language

**Unit** (or **Card**):
The portfolio's presentation of one of the owner's projects, usually one repo. "Unit" is the ops-console name; "Card" is the same thing. A Highlight is also drawn as a card but is not a Unit.
_Avoid_: Tile, entry, panel

**Gallery**:
The grid on the portfolio where Units and Highlights are shown as picture cards, in two collections: the owner's Units (in Activity rank order) and the Field Kit.
_Avoid_: Showcase, wall

**Tile wall**:
The columns of drifting pictures at the top of the portfolio, one tile per copy of a Unit's Preview. It decorates and opens the Lightbox; the Gallery is the list. Highlights are not in it.
_Avoid_: Gallery, marquee, carousel

**Lightbox**:
The close-up of one Unit or Highlight, opened from a tile or card over the page, which steps on to the others.
_Avoid_: Viewer, modal, popup

**Description window**:
The small window with one Unit's or Highlight's description, up while the pointer or keyboard focus is on its card or wall tile.
_Avoid_: Tooltip, hover card, Lightbox

**Demo**:
The live page where a repo's project can be seen working: the Override's, else the website set on GitHub, else, for the owner's repos, GitHub Pages.
_Avoid_: Homepage, preview, site

**Preview**:
The picture on a card: of the repo's Demo, or of its GitHub page if it has none or the Demo will not load. The Go-To takes a picture from its README ahead of its GitHub page. An Override screenshot takes its place.
_Avoid_: Thumbnail, screenshot (that is the Override)

**Activity**:
The number of commits written by the owner or one of their coding agents, on a repo's default branch, in the last 12 months. Which accounts are coding agents is the owner's setting. Anyone else's commits, such as history copied in from another project, are not Activity.
_Avoid_: Popularity, stars, traffic

**Activity rank**:
A Unit's place in the display order: Pinned repos first in pin order, then by Activity (highest first), with ties going to the most recent push. Manual Units have no Activity rank.
_Avoid_: Score, priority

**Pinned**:
A ticked repo of the owner's that they have placed ahead of all unpinned repos, in an order the owner chooses.
_Avoid_: Featured, starred, favorite

**Checklist**:
The list on GitHub of every repo that could be shown, where the owner ticks the ones that are and chooses the Go-To. It alone decides which repos are on the portfolio.
_Avoid_: Settings, hide list, issue

**Ticked**:
A repo the owner has chosen on the Checklist to show as a Unit or Highlight. An unticked repo gets no Unit or Highlight, even if Pinned or in a List. Choosing the Go-To is a separate tick that does not make a repo Ticked.
_Avoid_: Hidden, enabled, selected

**Override**:
Owner-written details for one repo (blurb, screenshot, demo, emoji) that add to or replace what GitHub provides.
_Avoid_: Metadata, config

**Manual Unit**:
A Unit the owner writes by hand for a project that has no repo of its own in the portfolio. It has no Activity or Status light, is not in the Tile wall, and is shown apart from the ranked Units.
_Avoid_: Featured card, pinned card

**Status light**:
The indicator on a Unit or Highlight of how recently its repo was pushed: green within 30 days, yellow within 12 months, gray if older. It reflects recency only, not Activity.
_Avoid_: Health, build status

**Field Kit**:
The collection of the Gallery that holds the Highlights, behind the owner's own Units.
_Avoid_: Favorites, bookmarks, recommendations page

**List**:
A public GitHub star list of the owner's. It does not decide what is shown; it groups Highlights, and its name and description head the group.
_Avoid_: Category, tag, collection

**Highlight**:
Someone else's repo that the owner recommends by ticking it. It has a Status light but no Activity or Activity rank.
_Avoid_: Starred project (not every star is shown), Unit

**Note**:
The owner's written reason for recommending someone else's repo, shown on its Highlight and on the Go-To card. A Highlight with a Note is shown ahead of those without.
_Avoid_: Review, comment, Override

**Go-To**:
The one repo by someone else that the owner is reaching for right now, chosen on the Checklist from their stars and shown on a card above the Gallery with its Preview and the date it was chosen. There is at most one, and it need not be a Highlight.
_Avoid_: Favorite, featured repo, pick of the week
