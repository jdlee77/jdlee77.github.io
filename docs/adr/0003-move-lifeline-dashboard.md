# Move the Lifeline Dashboard to /lifeline/

## Context
The Comms Lifeline Dashboard occupies the root of the live site (`index.htm`), where the portfolio needs to be.

## Decision
Move `index.htm`, `css/`, `js/` and `breeze-manifest.xml` into `/lifeline/` with `git mv`. The portfolio becomes the root `index.html`, and no root `index.htm` remains to shadow it.

The manifest moves with the dashboard, and its `entry` and `file` hrefs point at `index.htm`. They still named `LifelineDashboard.htm`, which the rename in commit c881017 had already broken.

The dashboard gets its own Manual Unit (`manual:` in `projects.yml`) with demo link `/lifeline/`, shown above the ranked Units. It is not attached to `Lifeline-Pods`: that repo holds a different build of the dashboard (it syncs through the Adobe Connect SDK), so its stats would describe other code, and its low Activity would bury the demo.

## Consequences
- The dashboard moves to `jdlee77.github.io/lifeline/`; old root links now show the portfolio.
- Its relative paths must be checked at the new location.
- A ZIP download of this repo no longer has `breeze-manifest.xml` at its root. To install the dashboard as an Adobe Connect pod, ZIP the contents of `/lifeline/` so the manifest is at the ZIP root.
- The Manual Unit's text is maintained by hand and shows no Activity or Status light, and it has no Radar blip.
- The folder keeps the name `index.htm`. GitHub Pages serves it for `/lifeline/`; some local static servers do not, so preview with `node scripts/serve.mjs`.
