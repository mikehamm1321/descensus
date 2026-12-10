# Status

Updated Dec 10, 2026. A session updates this before it ends.

## Now
- `assets/` (from Descensus-build) and `site/` (from descensus-site) moved in with their history; the site builds.
- Vercel `descensus` builds `site/` from this repo (Dec 7) and skips a build when `site/` did not change.
- descensus-site is deleted (bundle on the PC). Descensus-build stays: it is the Unreal project's push remote and
  holds the game branches' LFS files.
- Dec 7: `AGENTS.md` added at the root, so Codex sessions here get the map and rules.

- Dec 9: site redesign on branch `claude/site-aaa` (not merged; production is unchanged until Michael approves the
  Vercel preview). The page is now the descent: the in-engine Abyss with the burning leaves as the hero, a
  scroll-driven fall cut from the trailer's cinematic opening (it opens on Christ in the rift and lands in the
  in-engine Abyss), Corvus, Anathema and St. Michael, the gallery, The Harrowing over the torch-lit passage, and
  Join in gold. St. Michael replaced the Battle Angel on the home page; his two pictures are cinematic stills.
  The trailer slot shows the storm over Golgotha from the trailer's opening until there is a trailer. Every
  picture is re-encoded from the 4K masters with no enlarging and no noise from compression (the storm loop
  carries fine grain on purpose, so its dark sky does not band). Brief and decisions: `site/docs/REDESIGN.md`;
  how the media is built: `site/README.md`.
- Dec 9, second pass on the same branch (Michael approved the plan): the trailer is full-bleed with no box; new
  tagline; a facts strip under the hero; a sound button (ambience, off until pressed); Corvus full-bleed with gear
  call-outs; four entries in What Waits Below (Lost Soul, Goat Demon, Anathema, St. Michael); a gallery of eight
  in-engine combat captures from the Drive folder "Screenshots Combat"; a picture behind each deed of The
  Harrowing; the fall loads in two stages and is re-cut for phones; media URLs carry a version so browsers never
  show a stale picture; the Battle Angel is out of the press kit, and the kit's single-screenshot downloads work
  (they were 404 on the live site); a 404 page. Then, on Michael's word ("show, don't tell"): no title cards
  naming enemies or Corvus, only the small copy.
- Dec 9, third pass (Michael, from his phone): the facts strip under the hero is removed; The World is no longer a
  boxed gallery but a pinned sequence of six full-screen in-engine pictures that change as you scroll (the
  lightbox is gone with it); Corvus has Michael's three lines, one on stage at a time over the portrait, and no
  gear list. The page now says "centurion", not "legionary".
- Dec 10, fourth pass (Michael, from a desktop): every "Cinematic" / "In-engine" tag, picture caption and enemy
  numeral is gone. Corvus is three scenes: the portrait, the clip of him using the lightning scroll behind his
  second line, the Lost Soul behind his third. The I to IV sequence now comes straight after Corvus. What Waits
  Below is Goat Demon, Anathema (its fire takes the portrait's place as you scroll) and St. Michael. The World is
  five pictures with none repeated (the cold courtyard and the repeated goat street are out; the goat hurling
  fire is in) and ends on the verse, which moved there from the Harrowing. `scripts/check.mjs`: 49 of 49.

## Next
- Michael looks at the preview and says what to change, then the branch merges to `main` (that deploys the site).
- Open for Michael: approve the new wording (the tagline and the Corvus lines are his; the Goat Demon line is a
  draft in `site/content.js`), say whether the verse may close The World (it was under the four deeds), the real
  name of the goat enemy, listen to the ambience and say keep, change or remove, send the logo file at full size
  (the site still typesets the name), and the Steam link and trailer ID when they exist.
- The home page no longer says which pictures are in-engine and which are from the cinematics (his decision). The
  lightning scroll clip is from the trailer, so it is generated footage shown without a label.
- The restored 4K St. Michael shrine still exists only as the site's optimized files. Michael said to save its PNG
  master (`Descensus_Cinematic_St_Michael_Shrine.png`, 10.2 MB) to Drive, but the Drive connector refuses uploads
  over 10 MB, so it is not there yet. It is not in this repo either (masters stay out).
- Better source pictures later: an Unreal capture brief (native 4K stills and loops, no motion blur) would lift
  the stills more than any further encoding can. The fall is 1080p because the cinematic clips are.

## Blocked
