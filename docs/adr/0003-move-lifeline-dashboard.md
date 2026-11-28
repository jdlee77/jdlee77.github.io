# Move the Lifeline Dashboard to /lifeline/

## Context
The Comms Lifeline Dashboard occupies the root of the live site (`index.htm`), where the portfolio needs to be.

## Decision
Move `index.htm`, `css/`, `js/` and `breeze-manifest.xml` into `/lifeline/` with `git mv`. The portfolio becomes the root `index.html`, and no root `index.htm` remains to shadow it. The dashboard gets its own featured Card with demo link `/lifeline/`.

## Consequences
- The dashboard moves to `jdlee77.github.io/lifeline/`; old root links now show the portfolio.
- Its relative paths must be checked at the new location.
- A ZIP download of this repo no longer has `breeze-manifest.xml` at its root, which may break installing it that way as an Adobe Connect pod.
- `jdlee77.github.io` is excluded from the fetched repos, so the dashboard's Card has to come from an Override: either a manual featured Card or one attached to `Lifeline-Pods`.
