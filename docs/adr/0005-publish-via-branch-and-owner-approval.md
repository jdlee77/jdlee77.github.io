# Publish through a branch and owner approval

Amended by [0009](0009-content-edits-publish-directly.md) for the owner's content edits.

## Context
GitHub Pages publishes this repo from `main`, so anything pushed there is immediately live.

## Decision
All work happens on the `portfolio` branch, which may be pushed to origin. Nothing is pushed or merged to `main` without the owner's approval of the merge.

## Consequences
- The live site stays unchanged until the owner approves.
- The nightly Action's schedule only runs from the default branch, so it starts after the merge.
