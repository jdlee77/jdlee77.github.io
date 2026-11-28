# Build-time repo stats via a nightly GitHub Action

## Context
The page needs per-repo stats, including 12-month commit counts. The alternatives were calling the GitHub API live from the browser (rate-limited to 60 requests/hour unauthenticated) or maintaining the data by hand (goes stale).

## Decision
A GitHub Action (`.github/workflows/update-repos.yml`, nightly cron plus `workflow_dispatch`) runs a script that uses the built-in `GITHUB_TOKEN` to fetch `jdlee77`'s public, non-fork repos, excluding `jdlee77.github.io` and Hidden ones. It merges the owner's project settings (hide, pin, Overrides) into `data/repos.json` and commits only if the file changed. The page reads that one file.

## Consequences
- Visitors make no API calls and need no token.
- Data can be up to a day old; a manual workflow run refreshes it.
- The workflow needs `permissions: contents: write` and adds bot commits to the repo.
- An initial `data/repos.json` is committed so the site works before the first run.
