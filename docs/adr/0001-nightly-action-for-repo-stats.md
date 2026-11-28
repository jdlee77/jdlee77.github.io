# Build-time repo stats via a nightly GitHub Action

## Context
The page needs per-repo stats, including 12-month commit counts. The alternatives were calling the GitHub API live from the browser (rate-limited to 60 requests/hour unauthenticated) or maintaining the data by hand (goes stale).

## Decision
A GitHub Action (`.github/workflows/update-repos.yml`, nightly cron, `workflow_dispatch`, and pushes to `main` that change `projects.yml`) runs a script that uses the built-in `GITHUB_TOKEN` to fetch `jdlee77`'s public, non-fork repos, excluding `jdlee77.github.io` and Hidden ones. It merges the owner's project settings (hide, pin, Overrides) into `data/repos.json` and commits only if the file changed. The page reads that one file. After a commit, the workflow asks GitHub Pages to build, because a push made with `GITHUB_TOKEN` does not trigger a Pages build.

## Consequences
- Visitors make no API calls and need no token.
- Data can be up to a day old; a manual workflow run refreshes it.
- The workflow needs `permissions: contents: write` (to commit) and `pages: write` (to request the build), and adds bot commits to the repo.
- A failed API request aborts the run, leaving the previous data in place.
- Edits to `projects.yml` publish within minutes. Changes to stars and Lists cannot trigger the workflow, so they wait for the nightly or a manual run.
- The repo's Actions setting must allow actions created by GitHub.
- GitHub disables scheduled workflows in public repos after 60 days without repository activity; re-enable it from the Actions tab if that happens.
- An initial `data/repos.json` is committed so the site works before the first run.
