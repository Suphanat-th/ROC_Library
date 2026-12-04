# AGENTS.md

## Project
`roc-library/` - Next.js 16 + React 19 app for Ragnarok Online resource utilities.

## Commands
```bash
cd roc-library
npm run dev        # Requires dotenv-cli + environment/.env.local
npm run build      # next build --webpack
npm run lint        # ESLint only (no typecheck/test scripts)
```

## Key Tech
- Next.js App Router, React 19, Tailwind v4, DaisyUI 5
- React Compiler enabled (`reactCompiler: true` in next.config.ts)
- Path alias: `@/*` → `src/*`

## Architecture
- `src/app/` - Routes (file-based)
- `src/components/` - UI components
- `src/layout/` - NavBar, Sidebar, Footer
- `src/services/` - Data fetching (patchData, serverInfo)
- `src/types/` - TypeScript interfaces
- `/patch-convert` access: `?Key=` must equal env `PATCH_CONVERT_KEY` (weekly) or `PATCH_CONVERT_MEMBER_KEY` (permanent, Members); neither set means closed outside localhost
- `public/assets/json/PatchItemChanges.json` - per-item patch changes (from `compare_item_ids.py`); drawn as the Change note on `/patch-convert` (`ChangeNote.tsx`, `src/utils/itemChanges.ts`)
- `src/utils/` - SPR/ACT sprite parsers
- `public/assets/json/` - Static JSON item/patch data
- `/random-scroll/facebook` - Dev-only Comment draw: picks Winners from a Facebook post's comments, saved in gitignored `dev-data/comment-draw/` (needs `FB_PAGE_ACCESS_TOKEN`); hidden/404 in production
- `/mvp` - MVP Hunter: MVPs and Mini bosses are monsters with `mapspawn` in `src/services/mosters/mostersDb.tsx` (`miniBoss: true` marks a Mini boss; times follow RateMyServer's Renewal DB, `cooldown: [0, 0]` for one that returns within seconds); reports of wrong data go to the Supabase table `boss_reports` via `src/app/api/boss-report/route.ts` (table created by `supabase/boss_reports.sql`; read and ticked on the dev-only `/dev/mvp-reports` board; messages from the Feedback page likewise on `/dev/feedback`, columns in `supabase/feedback.sql`); Routes (fewest Warps, then least Zeny) come from `public/assets/json/MapLinks.json`, generated with the minimaps by `node scripts/extract-navigation.mjs "<path to data.grf>"`, whose top holds the hand-kept constants (towns, blocked maps, missing map names, the Gate Warp NPC)
- `/costume` - Costume simulator (Members-only): sprites are extracted from the game's `data.grf` by `scripts/extract-costume.mjs` into `public/assets/costume/` (gitignored) and uploaded to R2 by `scripts/upload-costume.mjs`; the page reads them from the Asset host set by `NEXT_PUBLIC_ASSET_HOST` (see ADR 0004, `docs/plans/costume-r2-setup.md`); `public/assets/json/CostumeIndex.json` and `public/assets/images/costume/icons.png` are committed
- `/monsters` - Monster database (Members-only): built only from `public/assets/json/MonsterDetail.json` (job code, sprite name, size, effects, action count; no names or stats, so it no longer uses `mostersDb.tsx`); the name shown is the job code made readable; every card and the detail panel draw the sprite on a canvas (`MonsterPicture.tsx`, `public/assets/monster/`, gitignored, local only for now) playing one page-wide Monster pose (Walk at first; the details also pick a direction and special poses), with the effects that have a game file (`scripts/extract-monster-effects.mjs`, `MonsterEffects.json`), falling back to the old GIF (`src/data/monsterGifIds.ts`) then a placeholder.
- `/status` and `/skill` - Status & Skill simulator (open to everyone, one page, two entrances): skill trees come from the game's `data.grf` via `scripts/extract-skill-tree.mjs` into the committed `public/assets/json/SkillTree.json`, `SkillDesc.json` and `public/assets/images/skill/icons.png`; jobs and Level caps are in `src/data/simJobs.ts`, status rules in `src/data/statusSimData.ts` (rAthena Renewal tables, unchecked against ROC)

- Speed: every page should open with about 1.5 MB or less; the 3D maps of `/facewormnest-guide` and `/jittlebug` load only when their button is pressed (`MapOnDemand.tsx`), and `scripts/prepare-static.mjs` leaves compressed copies of map files, models and `.bmp` textures that `src/utils/mapFile.ts` reads in production

## Data Loading
Services fetch from `/assets/json/*.json` at runtime. Ensure these files exist in `public/`.

## No Test Suite
No test framework configured. Do not add test commands without verifying dependencies.
