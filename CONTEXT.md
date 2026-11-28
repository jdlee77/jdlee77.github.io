# Portfolio Landing Page

Jon Lee's showcase of the things built and published on GitHub as `jdlee77`, ordered so the most active work is seen first.

## Language

**Unit** (or **Card**):
The portfolio's presentation of one project, usually one repo. "Unit" is the ops-console name; "Card" is the same thing.
_Avoid_: Tile, entry, panel

**Activity**:
The number of commits a repo has received in the last 12 months.
_Avoid_: Popularity, stars, traffic

**Activity rank**:
A Unit's place in the display order: Pinned repos first in pin order, then by Activity (highest first), with ties going to the most recent push. Manual Units have no Activity rank.
_Avoid_: Score, priority

**Pinned**:
A repo the owner has placed ahead of all unpinned repos, in an order the owner chooses.
_Avoid_: Featured, starred, favorite

**Hidden**:
A repo the owner has excluded from the portfolio, so it gets no Unit and no Radar blip. Hiding wins over pinning: a repo that is both is Hidden.
_Avoid_: Private, archived, deleted

**Override**:
Owner-written details for one repo (blurb, screenshot, demo, emoji) that add to or replace what GitHub provides.
_Avoid_: Metadata, config

**Manual Unit**:
A Unit the owner writes by hand for a project that has no repo of its own in the portfolio. It has no Activity, Status light or Radar blip, and is shown apart from the ranked Units.
_Avoid_: Featured card, pinned card

**Status light**:
A Unit's indicator of how recently its repo was pushed: green within 30 days, yellow within 12 months, gray if older. It reflects recency only, not Activity.
_Avoid_: Health, build status

**Radar blip**:
The mark for one repo on the radar; the higher its Activity, the closer it sits to the center. Selecting it leads to that repo's Unit.
_Avoid_: Dot, node, marker
