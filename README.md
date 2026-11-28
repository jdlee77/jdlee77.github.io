# jdlee77.github.io

Jon Lee's portfolio at [jdlee77.github.io](https://jdlee77.github.io/): the projects published on GitHub as [`jdlee77`](https://github.com/jdlee77), most active first, with a mission-control look, a radar that has one blip per repo, and a **Field Kit** of other people's projects worth a look.

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies.

## Editing the site

| To change | Do this | Goes live |
| --- | --- | --- |
| Which projects the Field Kit highlights, and their grouping | Star them and file them in [your Lists](https://github.com/jdlee77?tab=stars) | Overnight, or when you [run the update](https://github.com/jdlee77/jdlee77.github.io/actions/workflows/update-repos.yml) |
| Notes, List order, hidden Lists, tagline, headings | [Edit `projects.yml`](https://github.com/jdlee77/jdlee77.github.io/edit/main/projects.yml) and commit to `main` | Within a few minutes |
| Hidden and pinned projects, blurbs for your own projects | Same file | Within a few minutes |

To run the update by hand, open the [Update repo data](https://github.com/jdlee77/jdlee77.github.io/actions/workflows/update-repos.yml) workflow and click **Run workflow**. Bookmark that page and the edit link on your phone.

If a change does not appear, check that workflow for a red run. Its log names the line of `projects.yml` that could not be read, and the site keeps its previous data until it is fixed.

## The Field Kit

- Every **public** List appears, under its own name, with its GitHub description as the intro. Private Lists never appear.
- Your own repos are skipped, and a repo in two Lists appears once, in the first.
- Lists follow `list_order`, then the alphabet. Within a List, repos with a note come first, then the most recently pushed.
- A starred repo that is in no List is not shown.

## How your own cards are ordered

1. Pinned repos, in the order you pin them.
2. Then by commits in the last 12 months, most first.
3. Ties go to the most recent push.

Every public repo of yours gets a card unless it is a fork, is this repo, or is hidden. Status lights show only the last push: green within 30 days, yellow within 12 months, gray if older.

## `projects.yml`

```yaml
# Page text. Leave a line out to keep the default.
site:
  tagline: "One sentence about you."
  units_heading: Units
  field_kit_heading: Field Kit
  station_heading: On station

# Field Kit Lists, by the names shown on GitHub.
list_order:
  - TAK
  - All things AI
hide_lists:
  - Some list name

# Why you recommend a repo.
notes:
  owner/repo: "Why it is worth a look."

# Your own repos with no card and no radar blip. Hiding wins over pinning.
hide:
  - pacesnap_corperate

# Your own repos shown first, in this order. Write [] for none.
pin:
  - my-best-repo

# Optional details for your own repo. Use the fields you need.
overrides:
  my-best-repo:
    blurb: "Replaces the GitHub description."
    screenshot: assets/screenshots/my-best-repo.png
    demo: https://example.com
    emoji: "📻"

# Cards you write yourself, shown above the ranked cards. Only name is required.
manual:
  some-project:
    name: Some Project
    blurb: "What it is."
    url: https://example.com/source
    demo: https://example.com
    emoji: "📡"
```

- Capitals do not matter in repo and List names.
- Indent with spaces. Keep each value on one line.
- Put a value in quotes if it contains `: ` or ` #`.
- `screenshot` and `demo` take an `https://` address or a path in this repo. Commit screenshot files here.
- A repo's demo link comes from `demo`, or else from the website set on GitHub.
- Only these keys and fields are read. Anything else stops the update.

## The update workflow

**Update repo data** runs nightly, whenever `projects.yml` changes on `main`, and by hand. It fetches your repos and public Lists, merges `projects.yml`, commits `data/repos.json` if it changed, and asks GitHub Pages to publish it. It uses the built-in `GITHUB_TOKEN`, so there are no secrets to manage.

In **Settings → Actions → General**, actions created by GitHub must be allowed, because the workflow uses two of them.

GitHub disables scheduled workflows in a public repo after 60 days without repository activity. To re-enable it, open the **Actions** tab, choose **Update repo data**, click **Enable workflow**, then **Run workflow** to refresh the data right away.

GitHub describes Lists as a public preview. If GitHub changes them, the update fails and the site keeps its last good data.

## Layout

| Path | What it is |
| --- | --- |
| `index.html`, `assets/` | The portfolio page |
| `data/repos.json` | Data the page reads. Generated, so do not edit it by hand |
| `projects.yml` | Your settings |
| `scripts/` | The data script, its tests and a local preview server |
| `.github/workflows/update-repos.yml` | The update workflow |
| `lifeline/` | Forwards the old dashboard address to [`lifelines`](https://github.com/jdlee77/lifelines) |
| `CONTEXT.md`, `docs/adr/` | Glossary and decision records |

## Preview and test

```sh
node scripts/serve.mjs          # http://127.0.0.1:8000/
node --test "scripts/*.test.mjs"
```

The preview server needs nothing installed. Opening `index.html` straight from disk will not load the data.

To regenerate the data on your computer (Node 22 or newer):

```sh
node scripts/update-repos.mjs
```

Without a `GITHUB_TOKEN` environment variable, GitHub allows 60 requests an hour (one run uses one per repo shown, plus one), and Lists cannot be read, so the Field Kit repos already in the file are kept.

## Publishing

GitHub Pages publishes `main`. Your own edits to `projects.yml` go straight to `main`. Code changes go to a branch first and are merged only with the owner's approval.

## License

[MIT](LICENSE)
