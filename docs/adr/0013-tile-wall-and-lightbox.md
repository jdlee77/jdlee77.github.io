# A tile wall and a lightbox in place of the radar

Changed by [0014](0014-go-to-snapshot-card.md): the Go-To is a card with a picture.

Extended by [0015](0015-description-window.md): wall tiles pop up their description.

Changed by [0017](0017-second-look.md): the wall, the cards and the lightbox after a design review.

## Context
The owner found the radar silly and wanted a more professional page whose repo cards move like the pictures on the [herdr.dev](https://herdr.dev/) home page. The spec first described horizontal rows. A look at herdr.dev showed tilted vertical columns with the headline on the left, and the owner chose those.

## Decision
- The radar is removed, with its blips, sweep and readout, and so is the legend of Status lights.
- The top of the page is the name, tagline and a line of totals (projects, commits in the last 12 months, languages) beside a **Tile wall**: tilted columns of the owner's own Previews, drifting up and down, neighbors in opposite ways. Narrow screens have fewer columns, below the headline. Each column repeats its pictures so the loop has no gap; Highlights never appear.
- The wall stops under the pointer, while it has the keyboard focus, behind the lightbox and on the **Pause motion** button, and does not move under reduced motion.
- A tile under the pointer or the keyboard focus opens the [Description window](0015-description-window.md). Its column is held still even where the hover pause does not apply, such as a mouse on a touch-first device. The window sits outside the wall, so neither the tilt nor the edges cut it off.
- To assistive technology the wall has one named tile per repo and its copies are hidden. The grid below remains the full list, in [Activity rank](0002-activity-ordering.md) order.
- A tile or card opens a **Lightbox** with the large picture and the details; the arrow keys step through the repos.
- The [Go-To](0011-go-to-repo-from-the-checklist.md) is a slim band between the top and the grid: its name, Note, date and link.
- Page wording is plain. The default headings are **Projects**, **Worth a look**, **Live on this site** and **Currently reaching for**, and `projects.yml` can still change them. The glossary keeps its terms (Unit, Field Kit, Go-To).
- This replaces the radar and the page layout of [0012](0012-picture-gallery-with-previews.md). Its pictures, look and update jobs stay.

## Consequences
- With no picture for any repo, the top of the page is the text alone.
- A keyboard reaches one tile per project before the grid; the skip link passes them.
- A focused tile may be anywhere in its loop, so the page shifts its column to bring it into view.
- The Go-To no longer shows the repo's description, language, stars or Status light.
- The wall draws each picture many times, though the browser fetches each file once.
