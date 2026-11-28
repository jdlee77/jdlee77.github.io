# jdlee77.github.io

Jon Lee's portfolio at [jdlee77.github.io](https://jdlee77.github.io/): the projects published on GitHub as [`jdlee77`](https://github.com/jdlee77), most active first, with a mission-control look and a radar that has one blip per repo.

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies.

## Layout

| Path | What it is |
| --- | --- |
| `index.html`, `assets/` | The portfolio page |
| `data/repos.json` | Repo data the page reads. Generated, so do not edit it by hand |
| `projects.yml` | Your settings: hide, pin, per-repo details, manual cards |
| `scripts/` | The data script, its tests and a local preview server |
| `.github/workflows/update-repos.yml` | Nightly refresh of `data/repos.json` |
| `lifeline/` | The Lifeline Dashboard, served at `/lifeline/` |
| `CONTEXT.md`, `docs/adr/` | Glossary and decision records |

## How cards are ordered

1. Pinned repos, in the order you pin them.
2. Then by commits in the last 12 months, most first.
3. Ties go to the most recent push.

Every public repo of yours gets a card unless it is a fork, is this repo, or is hidden. Status lights show only the last push: green within 30 days, yellow within 12 months, gray if older.

## Editing `projects.yml`

```yaml
# No card and no radar blip. Hiding wins over pinning.
hide:
  - LifelinesPODs
  - pacesnap_corperate

# Shown first, in this order. Write [] for none.
pin:
  - my-best-repo

# Optional details for a repo. Use the fields you need.
overrides:
  my-best-repo:
    blurb: "Replaces the GitHub description."
    screenshot: assets/screenshots/my-best-repo.png
    demo: https://example.com
    emoji: "📻"

# Cards you write yourself, shown above the ranked cards. Only name is required.
manual:
  lifeline-dashboard:
    name: Comms Lifeline Dashboard
    blurb: "Status board for the Communications lifeline."
    url: https://github.com/jdlee77/jdlee77.github.io/tree/main/lifeline
    demo: /lifeline/
    emoji: "📡"
```

- Repo names are the names on GitHub (capitals do not matter).
- Indent with spaces. Keep each value on one line.
- Put a value in quotes if it contains `: ` or ` #`.
- `screenshot` and `demo` take an `https://` address or a path in this repo. Commit screenshot files here.
- A repo's demo link comes from `demo`, or else from the website set on GitHub.
- Only these keys and fields are read. Anything else stops the update with a line number, and the site keeps its previous data.

Changes appear after the data is regenerated. Once merged to `main`, open the **Actions** tab, choose **Update repo data**, and click **Run workflow**. Otherwise it happens on the nightly run.

## Refreshing data

The **Update repo data** workflow runs nightly. It fetches your repos, merges `projects.yml`, commits `data/repos.json` if it changed, and asks GitHub Pages to publish it. It uses the built-in `GITHUB_TOKEN`, so there is nothing to configure.

GitHub disables scheduled workflows in a public repo after 60 days without repository activity. To re-enable it, open the **Actions** tab, choose **Update repo data**, click **Enable workflow**, then **Run workflow** to refresh the data right away.

To regenerate the file on your computer (Node 22 or newer):

```sh
node scripts/update-repos.mjs
```

Without a `GITHUB_TOKEN` environment variable, GitHub allows 60 requests an hour; one run uses one request per repo shown, plus one.

## Preview and test

```sh
node scripts/serve.mjs          # http://127.0.0.1:8000/ and /lifeline/
node --test "scripts/*.test.mjs"
```

The preview server needs nothing installed. Opening `index.html` straight from disk will not load the data.

## Publishing

GitHub Pages publishes `main`, so changes go to a branch first and are merged only with the owner's approval.

## Lifeline Dashboard

The Comms Lifeline Dashboard lives in [`lifeline/`](lifeline/) and runs at [jdlee77.github.io/lifeline/](https://jdlee77.github.io/lifeline/). Click an icon to cycle it through green, yellow, red and gray.

To install it as an Adobe Connect pod:

1. Download this repository and open the `lifeline` folder.
2. ZIP the **contents** of that folder, not the folder itself, so `breeze-manifest.xml` is at the root of the ZIP.
3. Drag the ZIP into a Share pod in your Adobe Connect meeting room.

## License

[MIT](LICENSE)
