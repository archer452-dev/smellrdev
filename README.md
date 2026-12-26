# smellrdev.com

The Smellr Dev website: every game, playable on the page. It's plain HTML, CSS and JavaScript with no build step.
Everything in `site/` is published as it is.

## See it on this computer

    python -m http.server 8000 --directory site

Then open http://localhost:8000. Opening the HTML files directly shows the pages, but the game won't load.

## Update Wee Knight

1. Export the game with its Web preset (see `docs/web.md` in the game's project).
2. Copy everything from its `export/web/` into `site/wee-knight/play/`, replacing what's there. Keep `licenses/`.
3. Play it on this computer before publishing.

Keep the preset's threads off. GitHub Pages can't send the headers that a threaded build needs.

## Add a game

1. Copy `site/wee-knight/` to a new folder, put the game's web build in its `play/` folder, and change the words and
   pictures in its `index.html`. The cover is 1600 × 900 and `share.jpg` is 1200 × 630.
2. In `site/index.html`, copy the `<article class="game">` block and point it at the new folder.

## The look

It follows the studio logo, not the look of any one game: dark water, sand lettering, one square pixel grid. The name
is spelled "Smellr" everywhere to match the domain. A heading with `class="pixel-type"` is redrawn in the sand
lettering. The page font is Archivo, under the SIL Open Font License.
