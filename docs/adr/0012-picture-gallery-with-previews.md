# A picture Gallery in a near-black look

Changed by [0013](0013-tile-wall-and-lightbox.md): the radar is removed, a tile wall heads the page, the viewer is a lightbox and the wording is plain. The pictures, the look and the update jobs stand.

Changed by [0014](0014-go-to-snapshot-card.md): a Go-To with no Demo is pictured from its README.

## Context
The owner wanted the repo tiles to look like [herdr.dev's Gallery](https://herdr.dev/gallery/): a picture of each project. Three layouts were prototyped on the live page (a card grid, a ranked list beside a large picture, and drifting rows of pictures), in both the old green look and herdr's. The owner chose the card grid with herdr's look. The prototype is kept on the local branch `prototype/gallery-tiles`, which is neither merged nor pushed.

## Decision
- The Units and the Field Kit become one **Gallery** of picture cards with two collections, a Live demos filter, search and sorting. Selecting a card or a Radar blip opens a viewer with the details.
- The theme is near-black and flat, set in Geist, replacing the green mission-control theme of [0004](0004-plain-static-dark-site.md). The radar, the status lights and the Go-To stay. The font files (SIL Open Font License) are in the repo, so the page asks no font service for them.
- A card shows the repo's **Demo**: the Override, else the website set on GitHub, else, for the owner's repos, GitHub Pages. Without a Demo it shows the repo's GitHub page.
- The update workflow takes these **Previews** with the headless Chrome on GitHub's runner and commits them. It retakes one when the Demo address changes, when the repo has been pushed and the picture is a week old, or after 30 days; running the workflow by hand retakes all. An Override screenshot replaces the Preview.
- The browser runs in its own job that can only read the repo, because it opens other people's websites. A second job commits the pictures.

## Consequences
- Pictures are files in the repo, so its history grows with every retake. The age limits keep that slow.
- A picture can trail its page by up to a week, or 30 days for a Demo that changes without a push to its repo.
- A pop-up on a first visit would hide a Demo; the capture script names the buttons that close the known ones.
- A card with no picture yet shows the repo's description.
- A failed picture keeps the earlier one and never holds back the repo data.
- Other people's pages appear as pictures on the portfolio.
- Owner avatars are loaded from GitHub.
