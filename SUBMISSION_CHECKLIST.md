# Submission checklist — Stellar Drift (make.fun)

Bounty: https://make.fun/bounty/best-space-exploration-game-20261204-1200
Deadline: **2026-12-07 20:00 CST (12:00 UTC)** — last submission before the
deadline is the final entry. Max 10 submissions/day, 20 total.

## What is already done (verified 2026-12-07)

- [x] Game built and playtested (3 runs, zero console/page errors)
- [x] Repackaged to the bounty layout: `game/`, `main.ts`, `vendor/makefun-game.ts`,
      `screenshots/` (4 real 1280×720 renders, each under the 256 KiB cap),
      `LICENSE` (MIT), `serve.ts`, `README.md`
- [x] `vendor/makefun-game.ts` copied unchanged from the official kit for this
      bounty (sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`,
      matches the kit manifest)
- [x] `main.ts` is the kit starter, unchanged (sha256
      `a49a31dd51632fd11417659de17355afb52473c166ec58c2e3d4ce955aadf14e`)
- [x] `main.ts` runs locally and writes a valid `dossier.json` (verified:
      `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`)
- [x] Repackaged game still runs from `game/` via `node serve.ts`
      (http://localhost:8080) with no console errors
- [x] Zip of this folder: `make-fun-space-game-submission.zip`

## What is NOT done — do these before submitting

### 1. Transcripts bundle (REQUIRED — blocking)

The bounty requires the AI coding-agent transcripts of the sessions that
built the game, as a bundle made by the kit CLI, or as loose transcript
files. **This folder does not contain them, and they must not be fabricated
or written from memory.**

The main agent (which ran the build sessions) must create it from the
unpacked official kit, e.g.:

```
node cli/makefun.mjs bundle --repo . --out transcripts.tar.gz
```

then run the kit's `check` on the bundle. Upload `transcripts.tar.gz` with
the entry on make.fun, or upload the loose session files instead.

### 2. GitHub — create a public repo (user does this)

1. On GitHub, create a **new public repository** under your own account,
   created after the competition opened (2026-12-04). Name it e.g.
   `stellar-drift`.
2. Add a licence: MIT (the `LICENSE` file in this package is MIT).
3. Upload the **contents** of this folder (not the zip file itself, and not
   a folder inside a folder): `main.ts`, `vendor/`, `game/`, `screenshots/`,
   `serve.ts`, `README.md`, `LICENSE`, `SUBMISSION_CHECKLIST.md`.
   Easiest: unzip `make-fun-space-game-submission.zip` on your computer,
   then drag the files into the repo on github.com, or use GitHub Desktop.
4. Commit once and copy the **full 40-character commit SHA** — make.fun
   asks for it at submission, and that commit is snapshotted; later pushes
   do not change the entry.

### 3. make.fun — submit (user does this, with the Phantom wallet)

1. Open the bounty page and sign in with the **Phantom wallet** (Solana).
   The payout wallet address is the one already saved in Muse's memory
   (44-character base58, starting `2R3M…`). Do not paste it into any
   chat, form or site other than make.fun's own submission page.
2. Submit the entry: paste the public GitHub repo URL and the commit SHA,
   and upload the transcripts bundle (`transcripts.tar.gz`).
3. The entry is signed with the wallet (make.fun entry v1 message). A
   signed message is good for 10 minutes and enters one submission only.
4. Check the entry status on make.fun after submitting. If a check fails,
   its message names the fix — fix it and resubmit before 20:00 CST.
   The reward ($175 total, 50 places paid) is locked in escrow in USDC on
   Solana; winners claim it to their own wallet once the result is posted.

## If anything fails

- `main.ts` / dossier errors: run `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
  locally first and read the refusal report it prints.
- Do not re-submit the same unchanged entry repeatedly: max 10/day, 20 total.
