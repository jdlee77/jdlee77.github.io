# Publish through a branch and owner approval

Amended by [0009](0009-content-edits-publish-directly.md) for the owner's content edits.

## Context
GitHub Pages publishes this repo from `main`, so anything pushed there is immediately live.

## Decision
Work happens on a `feature/` branch, which may be pushed to origin. Nothing is pushed or merged to `main` without the owner's approval, given for each merge; one approval does not carry to the next. A merged branch is deleted from origin when the owner asks.

Changed on 2026-11-29 with the owner's approval: this first named a single `portfolio` branch, and feature branches had taken its place.

## Consequences
- The live site stays unchanged until the owner approves.
- The nightly Action's schedule only runs from the default branch, so it starts after the merge.
