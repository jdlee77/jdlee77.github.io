# Portfolio Landing Page

Jon Lee's showcase of the things built and published on GitHub as `jdlee77`, ordered so the most active work is seen first, followed by other people's projects the owner recommends.

## Language

**Unit** (or **Card**):
The portfolio's presentation of one of the owner's projects, usually one repo. "Unit" is the ops-console name; "Card" is the same thing. A Highlight is also drawn as a card but is not a Unit.
_Avoid_: Tile, entry, panel

**Activity**:
The number of commits a repo has received in the last 12 months.
_Avoid_: Popularity, stars, traffic

**Activity rank**:
A Unit's place in the display order: Pinned repos first in pin order, then by Activity (highest first), with ties going to the most recent push. Manual Units have no Activity rank.
_Avoid_: Score, priority

**Pinned**:
A ticked repo of the owner's that they have placed ahead of all unpinned repos, in an order the owner chooses.
_Avoid_: Featured, starred, favorite

**Checklist**:
The list on GitHub of every repo that could be shown, where the owner ticks the ones that are. It alone decides what is on the portfolio.
_Avoid_: Settings, hide list, issue

**Ticked**:
A repo the owner has chosen on the Checklist to show. An unticked repo gets no Unit, Radar blip or Highlight, even if Pinned or in a List.
_Avoid_: Hidden, enabled, selected

**Override**:
Owner-written details for one repo (blurb, screenshot, demo, emoji) that add to or replace what GitHub provides.
_Avoid_: Metadata, config

**Manual Unit**:
A Unit the owner writes by hand for a project that has no repo of its own in the portfolio. It has no Activity, Status light or Radar blip, and is shown apart from the ranked Units.
_Avoid_: Featured card, pinned card

**Status light**:
A Unit's indicator of how recently its repo was pushed: green within 30 days, yellow within 12 months, gray if older. It reflects recency only, not Activity.
_Avoid_: Health, build status

**Field Kit**:
The section of the portfolio that holds the Highlights, shown after the owner's own Units.
_Avoid_: Favorites, bookmarks, recommendations page

**List**:
A public GitHub star list of the owner's. It does not decide what is shown; it groups Highlights, and its name and description head the group.
_Avoid_: Category, tag, collection

**Highlight**:
Someone else's repo that the owner recommends by ticking it. It has a Status light but no Activity, Activity rank or Radar blip.
_Avoid_: Starred project (not every star is shown), Unit

**Note**:
The owner's written reason for recommending a Highlight. A Highlight with a Note is shown ahead of those without.
_Avoid_: Review, comment, Override

**Radar blip**:
The mark for one repo on the radar; the higher its Activity, the closer it sits to the center. Selecting it leads to that repo's Unit.
_Avoid_: Dot, node, marker
