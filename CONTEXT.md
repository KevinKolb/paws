# Paws: context and standing decisions

This repo is the single source of truth for the Paws site. Sister project of [boring-ass-books](https://github.com/KevinKolb/boring-ass-books); copied from it (not forked) so the two stay independent.

## What it is
A sleep site and YouTube channel: people fall asleep to real dogs sleeping. Each dog has a page (name, breed, age, one-line bio, a cover still of it asleep, its naps). A nap is 10 to 60 minutes of one dog asleep: video plus cleaned audio. Long YouTube videos (3 to 10 hours) are stitched from naps.

## Where things live
- `index.html`: the whole site, single page, no build step. `DOGS` lists every dog; settings at the top (`MEDIA`, `YT_CHANNEL`, `SUBMIT_URL`).
- `nap-state/index.json`: written by the farm. `slug -> {"naps":[{"r":"naps/<slug>/001.mp3","v":"naps/<slug>/001.mp4","d":seconds,"t":"title","looped":false}]}`. `r` and `v` are paths on the media Worker (`MEDIA`). `v` is optional.
- `dogs/<slug>/cover.jpg`: Kevin's cover still. Nap media never goes in this repo: it lives in the private R2 bucket `paws-media` behind the Worker `paws-media-gate` (`tools/media-worker/worker.js`, deployed by hand by Kevin).
- `audio/ambience/`: rain, fireplace, fan, brown noise loops from Boring Ass Books, each with `_q` and `_m` pre-attenuated copies for iOS.

## Brand (2026-12-06)
- The name is a play on "pause". Logo: a dog paw print whose main pad carries the two-bar pause symbol (tape-recorder pause). Source: `assets/logo-mark.svg` (uses `currentColor`; apricot #f2a65a on cocoa #17110e). Icons, favicon and `assets/og-image.jpg` are rendered from it. Wordmark: PAWS in Nunito 900.
- Tagline: "Press Paws." Look: warm lamp-lit den (cocoa, apricot, sage, rounded Nunito), deliberately unlike Boring Ass Books.
- Marketing copy must not promise results (no "guaranteed sleep").

## Rules
- Real dogs only. Never AI-generated dog video or sound, and the site says so.
- Every owner signs the footage release before anything is published. Releases live in Kevin's private releases folder, never in this repo (it is public; `.gitignore` blocks `releases/`).
- Publish gate: every new `DOGS` entry gets `"needsNap":true` and, until Kevin's cover is in place, `"needsCover":true`. A dog shows only when it has no `needsCover` and at least one nap in `nap-state/index.json`. Remove `needsCover` in the same change that adds Kevin's cover. `?preview` in the URL shows hidden dogs.
- Never generate cover art. Write a shot list; Kevin takes or picks the still.
- Nothing loud: barks, doorbells, collar jingles cut or faded. Final mix -14 LUFS, limiter -2 dB, ambient bed always under the dog (site bed volumes are 12/22/35%).
- Video is calm: no cuts faster than 30 s, crossfades only, no text on screen after the first minute, dims to near black after 20 minutes (the site's video mode does the same).
- Looped naps (a short stretch crossfaded to reach length) are marked `"looped":true` and labelled on the site.

## Featured sort
Newest dog (by `added`) pinned first, then by `sleepy` (1 = sleepiest).

## Shipping
- GitHub Pages via `.github/workflows/pages.yml` (Settings > Pages > Source = GitHub Actions). Threads may merge their own PRs.
- Farm: Kevin's Windows PCs clean naps, stitch long mixes and render videos. Cloud sessions cannot reach the media domain; the farm and GitHub Actions can.
- YouTube upload is manual for now.

## Still to come (from the starter kit)
Per-dog share previews (adapt `make_share.py` and its Action), `admin/naps.html` dashboard, farm jobs (clean nap, stitch long mix, render video), `make_youtube.py` for video naps, Submit your dog form.
