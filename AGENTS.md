# Descensus (hub)

The game's website, art files and marketing notes. This file is the source for Codex and Claude Code (`CLAUDE.md`
points to it). Map: `README.md`; where work stands: `STATUS.md`.

- `site/`: descensusthegame.com. Vite, `npm run build`; Vercel project `descensus`, Root Directory `site`, production
  branch `main` (a push to `main` that changes `site/` deploys it). Text and links live in `site/content.js`.
- `assets/`: key art, title art and the art-direction references. The references are third-party research: never
  copy them into the game's `Content/`, a build or the site.
- The game itself (Unreal 5.8) is not here: it is the team's repo `teamgravitydev/descensus` (read-only, never push),
  on the PC at `Documents\Unreal Projects\Descensus_Gravity`, with its own rules in its CLAUDE.md.

## Rules
- This repo is public. Never commit keys, `.env` files, private notes, unreleased builds or anything from the
  team's repo that is not already public. Keys live in the Vercel project; `site/.env.example` lists the names.
- Real assets only on the site: no placeholder art presented as the game.
- Optimized images only in git; source files stay in Drive.

## Site redesign (branch `claude/site-aaa`, Dec 2026)
- The redesign lives on `claude/site-aaa` with a Vercel preview. Do not merge or push it to `main` (production)
  until Michael approves. Brief, decisions and where every picture comes from: `site/docs/REDESIGN.md`; media
  pipeline and checks: `site/README.md`.
- Michael's standing direction for the page: show, don't tell. No title cards naming enemies or characters, no
  Cinematic / In-engine tags, captions or other small labels on pictures, no fact strips; never the same picture
  twice on the page; cut a dull shot rather than caption it; strongest shots early, in story order. Make design
  calls as lead designer and keep questions for what only he can answer.
- Page order: hero, the fall, Corvus (three scenes), The Harrowing (I to IV), What Waits Below, The World (ends on
  the verse), trailer, sign-up.
- Before pushing: `npm run build` in `site/`, then `node scripts/check.mjs http://127.0.0.1:4183` against
  `npm run preview` (it also fails if a picture is used twice or a source label is back).
- From the trailer use only the cinematic opening, plus the lightning-scroll clip Michael asked for by name. Never
  its gameplay cuts, the running crowd or the angel and demon fights.
