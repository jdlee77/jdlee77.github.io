# Activity counts the owner's and their coding agents' commits

## Context
[0002](0002-activity-ordering.md) counted every commit. A repo started from another project's history ranked first on that project's author's work. The owner wants the order to show their own work, which includes what their coding agents wrote.

## Decision
- Activity is the commits on the default branch in the last 12 months whose GitHub author login is the owner's or a coding agent's. The agents are listed in `projects.yml` as `activity_authors`; left out, it is `claude`. The owner always counts.
- The update fetches the commits and judges each by that login. It does not use the API's `author` filter, which misses commits made with a GitHub noreply address.
- A commit linked to no account does not count, whatever name or address it carries.
- Card counts, the Lightbox, the total under the headline and the Activity rank all use this figure.

## Consequences
- A commit made with an address not linked to the owner's GitHub account silently stops counting; adding the address to the account restores it.
- Only listed logins count: an agent that commits under another one, such as an app's `name[bot]`, has to be added.
- Agent commits already in history copied from another project would count too.
- A repo takes one request per hundred commits in the window.
