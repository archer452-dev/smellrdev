# smellrdev.com

The Smellr Dev website: every game, playable on the page. It's plain HTML, CSS and JavaScript with no build step.
Everything in `site/` is published as it is.

## See it on this computer

    python -m http.server 8000 --directory site

Then open http://localhost:8000. Opening the HTML files directly shows the pages, but the game won't load.

## Publish

Push to `master`. GitHub Actions publishes `site/` to GitHub Pages, usually within a minute or two.

The domain's DNS is on Cloudflare: four A records for GitHub Pages and a `www` CNAME. Keep them set to "DNS only", or
GitHub may fail to renew the HTTPS certificate. The site can't move to Cloudflare Pages or Workers as it is, because
the game's `index.wasm` is over their 25 MiB limit for one file.

## Update a game

`site/wee-knight/` is the main game, from the project `game1`. `site/wee-knight-cinematic/` is the version with film-style
lighting, from its own project, `game1-cinematic`. They're updated separately.

1. Export the game with its Web preset (see `docs/web.md` in that game's project).
2. Copy everything from its `export/web/` except `*.import` into the game's `play/` folder, replacing what's there. Keep
   `licenses/`.
3. Play it on this computer before publishing.

Keep the preset's threads off. GitHub Pages can't send the headers that a threaded build needs.

## Add a game

1. Copy `site/wee-knight/` to a new folder, put the game's web build in its `play/` folder, and change the words and
   pictures in its `index.html`. The cover is 1600 × 900 and `share.jpg` is 1200 × 630.
2. Add its `play/` folder to `.gitattributes`.
3. In `site/index.html`, copy the `<article class="game">` block and point it at the new folder.

Godot games on one site keep their saves in one browser database, and a tab that saves deletes any file it didn't know
about. Playing two games at once can therefore wipe a save, so each new game should use a database of its own. The
`html/head_include` in Wee Knight Cinematic's Web preset shows how.

## The look

It follows the studio logo, not the look of any one game: dark water, sand lettering, one square pixel grid. The name
is spelled "Smellr" everywhere to match the domain. A heading with `class="pixel-type"` is redrawn in the sand
lettering. The page font is Archivo, under the SIL Open Font License.
