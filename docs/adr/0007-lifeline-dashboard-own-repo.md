# The Lifeline Dashboard lives in its own repository

## Context
The Comms Lifeline Dashboard was served from the `lifeline/` folder of this repo and had a Manual Unit on the portfolio. The owner wants it in its own repository and no Lifeline project on the page.

## Decision
Move it to `jdlee77/lifelines`, with GitHub Pages serving that repo's `main` branch at `jdlee77.github.io/lifelines/`. Remove the dashboard files and the Manual Unit here, and Hide `lifelines`, `Lifeline-Pods` and `LifelinesPODs`. Keep one page, `lifeline/index.html`, that forwards the old `/lifeline/` address to the new one.

## Consequences
- Existing links to `/lifeline/` are forwarded. Links to individual files under it stop working.
- The new repo must be published before this change goes live, or the forward leads nowhere.
- Earlier history of the dashboard stays in this repo.
- Manual Units remain supported, though none are defined.
