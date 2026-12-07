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
