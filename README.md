# jdlee77.github.io

Jon Lee's portfolio at [jdlee77.github.io](https://jdlee77.github.io/): the projects published on GitHub as [`jdlee77`](https://github.com/jdlee77), under a wall of drifting pictures of them, then the **Go-To** repo of the moment and a grid of picture cards: the owner's projects, most active first, and the **Field Kit** of other people's projects worth a look.

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies.

## Editing the site

| To change | Do this | Goes live |
| --- | --- | --- |
| **Which repos appear**, yours and starred | Tick or untick them on the [checklist](https://github.com/jdlee77/jdlee77.github.io/issues?q=is%3Aissue+Portfolio+checklist+in%3Atitle) | Within a few minutes |
| **Your Go-To**, the one starred repo you are reaching for | Tick it under **Go-To** at the top of the [checklist](https://github.com/jdlee77/jdlee77.github.io/issues?q=is%3Aissue+Portfolio+checklist+in%3Atitle) | Within a few minutes |
| Which heading a starred repo sits under | File it in one of [your Lists](https://github.com/jdlee77?tab=stars) | Overnight, or when you [run the update](https://github.com/jdlee77/jdlee77.github.io/actions/workflows/update-repos.yml) |
| Notes, List order, tagline, headings (the Go-To's too), pins, blurbs, demo links, screenshots | [Edit `projects.yml`](https://github.com/jdlee77/jdlee77.github.io/edit/main/projects.yml) and commit to `main` | Within a few minutes |

To run the update by hand, open the [Update repo data](https://github.com/jdlee77/jdlee77.github.io/actions/workflows/update-repos.yml) workflow and click **Run workflow**. Bookmark that page and the edit link on your phone.

If a change does not appear, check that workflow for a red run. Its log names the line of `projects.yml` that could not be read, and the site keeps its previous data until it is fixed.

## The checklist

The checklist is an issue in this repo titled **Portfolio checklist**. The update workflow creates it, so there is nothing to set up; pin it (**Pin issue**, on the issue page) to keep it handy.

- Below the **Go-To** section, a ticked repo is on the page; an unticked one is not. No code or file editing is involved.
- It first appears ticked exactly as the page stood.
- New repos of yours are added ticked. New stars are added unticked, the next night or when you run the update.
- It lists your public repos (not forks, not this one) and your starred and listed repos by other people.
- The workflow rewrites the text when repos come, go or change List, keeping only your ticks. Do not add notes of your own to it.
- Only the issue the workflow created counts, so nobody else can change your page by opening one.
- Closing it changes nothing. If you delete it, the next run makes a new one from what the page shows then.

## The Go-To

The first section of the checklist, **Go-To**, lists every public repo by someone else that you have starred, whether or not it is ticked for the Field Kit. Tick one to show it, between the top of the page and the grid, as the repo you are reaching for right now.

- There is one Go-To or none. With none, the card is not shown.
- To switch, tick another; the workflow unticks the old one. If you tick several at once, the first of them in the section wins.
- To clear it, untick it.
- It also clears if you unstar the repo, or the repo is deleted, made private or renamed.
- It is independent of the Field Kit: choosing it does not add or remove a card there.
- The card shows a picture of the repo (its demo, or else the first large picture in its README, or else its GitHub page), its name, description, last push, language and stars, your note from `notes` if you wrote one, the date you chose it and links. The date stays while the Go-To stays the same.
- The heading is `site.go_to_heading` in `projects.yml`.
- A newly starred repo is offered here the next night, or when you run the update.

## The top of the page

- Your name, tagline and totals: projects (your ticked repos and manual cards), commits in the last 12 months, and languages.
- Beside them (below them on a phone), tilted columns of pictures of your ticked repos drift up and down. Only repos with a picture appear, repeated to fill the columns. Field Kit repos never do.
- The pictures stop under the pointer, while the keyboard is in them and on **Pause motion**. They stay still for visitors who ask for reduced motion.

## The grid

- Two collections, **Projects** and **Worth a look** (your Field Kit), with a **Live demos** filter, search (`/` while you are in the grid) and sorting.
- Pointing at a card or a picture in the wall at the top, or reaching it by keyboard, pops up a small window with its description; the column of that picture stands still. Clicking the window opens the repo large, and Esc closes the window. Long descriptions are cut short in it. Touch screens have none.
- Selecting a picture or a card opens it large, with the description, status, language, stars, activity and links. The arrow keys move between repos and Esc closes. A repo with no description shows none; add one on GitHub or as a `blurb` override.
- A card marked **Live demo** has a demo: your `demo` override, else the website set on GitHub, else, for your repos, GitHub Pages.

### Pictures

- Each card shows a picture of the demo, or of the repo's GitHub page if there is no demo or it does not load. An override `screenshot` replaces it.
- The Go-To with no demo shows the first large picture in its README, ahead of its GitHub page. To change it, change that README.
- The update workflow takes them. A new repo shows its description until its picture arrives, a few minutes after its card.
- A picture is retaken when the demo address changes, when the repo has been pushed and the picture is a week old, or after 30 days. To retake all of them now, [run the update](https://github.com/jdlee77/jdlee77.github.io/actions/workflows/update-repos.yml) by hand.
- If a first-visit pop-up hides a demo, add its button text to `DISMISS` in `scripts/capture-previews.mjs`.

## The Field Kit

- Ticked repos are grouped under the public List that holds them, with the List's GitHub description as the intro. Ticked stars in no List go last, under **Other finds**.
- Your own repos are skipped, and a repo in two Lists appears once, in the first.
- Sorting by **Popular** or **Recently pushed** shows them in one grid, without the List headings.
- Lists follow `list_order`, then the alphabet. Within a group, repos with a note come first, then the most recently pushed.

## How your own cards are ordered

This is the **Most active** order, which the **Projects** grid shows first.

1. Pinned repos, in the order you pin them.
2. Then by your commits and your coding agents' in the last 12 months, most first.
3. Ties go to the most recent push.

A commit counts when GitHub links its author to your account, or to a login under `activity_authors` (`claude` if the setting is left out; `[]` counts only yours). Commits by anyone else, or from an address linked to no account, do not count, so history copied from another project does not raise a repo. The card counts and the total at the top use the same figure.

Every ticked repo of yours gets a card. Status lights show only the last push: green within 30 days, yellow within 12 months, gray if older.

## `projects.yml`

```yaml
# Page text. Leave a line out to keep the default.
site:
  tagline: "One sentence about you."
  go_to_heading: Currently reaching for
  units_heading: Projects
  field_kit_heading: Worth a look
  station_heading: Live on this site

# Field Kit Lists, by the names shown on GitHub.
list_order:
  - TAK
  - All things AI

# Why you recommend a repo (shown in the Field Kit and on the Go-To).
notes:
  owner/repo: "Why it is worth a look."

# Your own repos shown first, in this order. Write [] for none.
pin:
  - my-best-repo

# GitHub logins of your coding agents, whose commits count with yours.
activity_authors:
  - claude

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
- A repo's demo link comes from `demo`, or else from the website set on GitHub, or else from its GitHub Pages.
- `units_heading` and `field_kit_heading` name the grid's two collections; `station_heading` names the section of manual cards.
- Only these keys and fields are read. Anything else stops the update.

## The update workflow

**Update repo data** runs nightly, whenever you tick the checklist or change `projects.yml` on `main`, and by hand. It fetches your repos, stars and public Lists, keeps the ticked ones and the Go-To, merges `projects.yml`, writes your page text into `index.html`, updates the checklist, commits what changed, and asks GitHub Pages to publish it. Two further jobs then take any pictures that are due (with the Chrome on GitHub's runner, in a job that cannot change the repo), commit them and publish again. It uses the built-in `GITHUB_TOKEN`, so there are no secrets to manage.

In **Settings → Actions → General**, actions created by GitHub must be allowed, because the workflow uses two of them.

GitHub disables scheduled workflows in a public repo after 60 days without repository activity. To re-enable it, open the **Actions** tab, choose **Update repo data**, click **Enable workflow**, then **Run workflow** to refresh the data right away.

GitHub describes Lists as a public preview. If GitHub changes them, the update fails and the site keeps its last good data.

## Layout

| Path | What it is |
| --- | --- |
| `index.html`, `assets/` | The portfolio page |
| `data/repos.json` | Data the page reads. Generated, so do not edit it by hand |
| `data/previews.json`, `assets/previews/` | The pictures on the cards and their list. Generated too |
| `projects.yml` | Your settings |
| `scripts/` | The data and picture scripts, their tests and a local preview server |
| `.github/workflows/update-repos.yml` | The update workflow |
| `lifeline/` | Forwards the old dashboard address to [`lifelines`](https://github.com/jdlee77/lifelines) |
| `CONTEXT.md`, `docs/adr/` | Glossary and decision records |

## Preview and test

```sh
node scripts/serve.mjs          # http://127.0.0.1:8000/
node --test "scripts/*.test.mjs"
```

The preview server needs nothing installed. Opening `index.html` straight from disk will not load the data.

To regenerate the data on your computer (Node 22 or newer), and then the pictures that are due (with Chrome or Edge installed):

```sh
node scripts/update-repos.mjs
node scripts/capture-previews.mjs
```

Without a `GITHUB_TOKEN` environment variable, GitHub allows 60 requests an hour, stars and Lists are not fetched (the Field Kit repos and Go-To already in the file are kept), and the checklist is read but never changed.

## Publishing

GitHub Pages publishes `main`. Your own edits to `projects.yml` go straight to `main`. Code changes go to a branch first and are merged only with the owner's approval.

## License

[MIT](LICENSE). The Geist font in `assets/fonts/` is under the [SIL Open Font License](assets/fonts/OFL.txt).
