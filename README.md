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

`site/wee-knight/` is Wee Knight, from the project `game1`. `site/wee-knight-cinematic/` was a second version of it until
patch 1.3, and only sends old links on to the game now.

1. Export the game with its Web preset (see `docs/web.md` in that game's project).
2. Copy everything from its `export/web/` except `*.import` into the game's `play/` folder, replacing what's there. Keep
   `licenses/`.
3. Play it on this computer before publishing.

Keep the preset's threads off. GitHub Pages can't send the headers that a threaded build needs.

### Paper Eagle

`site/paper-eagle/` is a Unity game, so it's updated another way. In that game's project:

1. Build it for the web and pack it with `tools/web.mjs`, which makes one HTML file.
2. Run `node tools/site.mjs <that file> <this project>/site/paper-eagle`. It rewrites `play/` and `sw.js`, and leaves the
   page's words and pictures alone.
3. If the size it prints has changed, correct it in `site/paper-eagle/index.html` and `site/index.html`.

The build is gzipped and cut into 8 MB parts, because GitHub takes no file over 100 MB. Browsers keep the parts, and
`sw.js` lets the page open without internet after the first load. It only covers `/paper-eagle/`. Saves are in
`localStorage`, under names that start with `papereagle.`.

The tool writes `sw.js` without `../assets/touch.js` in its `KEEP` list, because it doesn't know about the phone controls
yet. Add it back, or phones have no controls without internet.

GitHub Pages allows about 100 GB of downloads a month, which is roughly 1,000 first-time players of this game.

## On a phone

When Play is tapped on a phone, `site.js` gives the game the whole screen, lies it on its side if the phone is upright,
and adds `assets/touch.js` to the game's page. That draws the sticks and buttons and hands them to the game as a gamepad.
It's added from outside, so updating a game's `play/` folder can't lose it. Going back a page shrinks the game and keeps
it as it was. A real gamepad or keyboard hides the controls until the next touch.

Which controls a game gets is `data-controls` on its `.player`, which has to be a name in `GAME` at the top of `touch.js`.

- **Wee Knight** has its own half of this (`docs/phones.md` in its project). It says what the thumbs can do right now, so
  the controls hide in menus and the green button names what's near. It has to be version 1.3 from December 2026 or later.
- **Paper Eagle** knows nothing about it. Its controls are always up, and a tap on the picture goes in as a mouse click,
  which is how its menus work. The Y button waits until the save reaches Egypt. If its saves change shape, look at how
  `touch.js` reads `papereagle.eagle`.

To try it on a computer, use the browser's phone mode (F12, then the phone and tablet button) and reload.

## Add a game

1. Copy `site/wee-knight/` to a new folder, put the game's web build in its `play/` folder, and change the words and
   pictures in its `index.html`. The cover is 1600 × 900 and `share.jpg` is 1200 × 630. For a phone, add its controls to
   `touch.js` and name them in `data-controls`.
2. Add its `play/` folder to `.gitattributes`.
3. In `site/index.html`, copy the `<article class="game">` block and point it at the new folder.

Godot games on one site keep their saves in one browser database, and a tab that saves deletes any file it didn't know
about. Playing two games at once can therefore wipe a save, so each new game should use a database of its own. `docs/web.md`
in `game1` says how.

The menu at the top is written out in every page, so a new page needs a copy of it, from `<button class="burger">` to
`</nav>`.

## FrippyKart

`site/frippykart/` is only the way in to FrippyKart, which is for friends and behind a password. The game isn't in this
repo: a Cloudflare Worker at `kart.smellrdev.com` hands it out, and only to browsers that gave it the right password.
**Never put the password, or names or pictures from the game, in this repo.** The game's own project, `smellierkart`, has
the server, and its README says how to change the password.

The page is linked from the menu and nowhere else, and asks to be left out of search. To try it on this computer, run
that project's server too (`npm run dev` in its `server/` folder).

## Leaderboard

`site/leaderboard/` is a League of Legends race between friends, behind a passcode. The page is public but the standings
aren't: they're encrypted, and the passcode decrypts them in the browser. **Never put names, Riot IDs or ranks in this
repo.** They belong in the private `smellrrankleaderboard` repo, which also explains how to add players and change the
passcode.

A job there replaces the `rank-data` branch here every 30 minutes with one encrypted file, which the page reads straight
from GitHub. Leave that branch alone, and don't merge it. The site isn't published again when it changes.

`site/discord-bot/` has the terms and privacy policy for the Discord bot that posts the leaderboard. They're unlisted, so
don't link to them from the rest of the site. If the bot or the leaderboard starts saving something new, update the
privacy policy too.

`encrypt.py` in that repo and `leaderboard.js` here have to agree on the encryption, so change them together.

The page has its own look, in `leaderboard.css`: Courier Prime (also under the SIL Open Font License), blues only, and
gorillas swimming behind everything. `swimmers.js` moves them, and `assets/gorillas.py` draws them. `floor.png`,
`seabed.png` and `wordmark.png` in that folder are the shared pictures with the sand turned blue.

## The look

It follows the studio logo, not the look of any one game: dark water, sand lettering, one square pixel grid. The name
is spelled "Smellr" everywhere to match the domain. A heading with `class="pixel-type"` is redrawn in the sand
lettering. The page font is Archivo, under the SIL Open Font License. The leaderboard is the exception.
