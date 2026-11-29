#!/usr/bin/env bash
# Asks GitHub Pages to publish the branch; used by the update workflow. Needs
# GH_TOKEN. It retries because an earlier build may still be running. A failed
# request only warns: the files are already committed.
for attempt in 1 2 3; do
  if curl --fail-with-body -sS -X POST \
    -H "Authorization: Bearer $GH_TOKEN" \
    -H "Accept: application/vnd.github+json" \
    "$GITHUB_API_URL/repos/$GITHUB_REPOSITORY/pages/builds"
  then
    exit 0
  fi
  echo
  if [ "$attempt" -lt 3 ]; then sleep 60; fi
done
echo "::warning::Pages build request failed, so the site may show older data. Check that Settings > Pages deploys from a branch (main), then run this workflow again."
