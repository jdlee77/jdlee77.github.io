# Plain static site, dark theme only

Amended by [0012](0012-picture-gallery-with-previews.md): the one dark theme is now near-black with the Geist typeface, and the Cards form a picture Gallery. The rest stands.

## Context
This is a single page published by GitHub Pages and maintained by one person. A framework or site generator would add dependencies and a build step.

## Decision
Plain HTML, CSS and vanilla JS, with no framework and no page build step. One dark "mission control / field radio" ops-console theme; no light theme. Responsive down to phone width.

## Consequences
- The files in the repo are what gets served.
- Rendering the Cards and radar is hand-written code.
- Contrast and keyboard focus must be right in the one theme; under `prefers-reduced-motion` the radar sweep is static.
