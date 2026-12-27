# Aural

> A music discovery tool for the part of a song's identity that usually gets flattened into one label.

[![CI](https://github.com/maitranilim/aural-audio-engine/actions/workflows/python-app.yml/badge.svg)](https://github.com/maitranilim/aural-audio-engine/actions/workflows/python-app.yml) · [Open the live app](https://aural-audio-engine.vercel.app)

![Aural](docs/cover.jpg)

I kept running into the same problem with music apps: they would tag a song as "Dance" or "Electronic" and leave it there. That tells me almost nothing about where the track actually sits.

So I built Aural.

You type a song, or hold your phone up to whatever is playing, and Aural maps it three levels deep: genre, subgenre and microgenre. It also gives you nearby scenes when you want to keep digging.

## What it does

- Looks up a track and builds a genre lineage.
- Listens for up to ten seconds and fingerprints the recording with AudD.
- Falls back to speech-to-text when a fingerprint match is not available.
- Shows catalog genre tags when they improve the result.
- Keeps the three levels distinct instead of returning `Dance → Dance → Dance`.
- Works on mobile and explains when the answer is only a rougher catalog-based guess.

## The part I cared about

The difficult part was not putting three labels on a card. It was making the browser behave properly around a microphone.

Browsers enable noise suppression, echo cancellation and automatic gain control because they are usually preparing for calls. That is useful for a voice conversation and terrible for music. I had to turn those behaviours off, handle suspended `AudioContext` instances on iOS, and make sure the capture lifecycle cleaned itself up when the user stopped listening.

The result should feel simple even though the path underneath it is not.

## How the classification stays honest

If the classifier is available, Aural returns a lineage with a confidence score. If it is not available, or if the request fails, Aural falls back to catalog information and says that the result is a rougher guess.

Genre lines are fuzzy. Aural is meant to help you explore them, not pretend that the boundaries are scientific facts.

## Technical shape

| Area | Where it lives |
| --- | --- |
| Lookup, recognition and fallbacks | `src/lib/classify.ts` |
| Fingerprint response parsing | `src/lib/recognize.ts` |
| Distinct genre-lineage rules | `src/lib/taxonomy.ts` |
| Search and result UI | `src/components/` |
| Mobile and result screenshots | `screenshots/` |

The app is React and TypeScript on TanStack Start, with Tailwind and Zod. Song lookups use iTunes Search and Deezer. Recognition uses AudD. Classification and the speech fallback run server-side through xAI, so the keys never reach the browser.

## Run it locally

You need Node.js 22.

```bash
npm install
npm run dev
```

The microphone requires HTTPS or localhost.

Set these variables when you want the external recognition and classification paths:

| Variable | What it does |
| --- | --- |
| `AUDD_API_TOKEN` | Recording recognition |
| `XAI_API_KEY` | Genre classification and speech fallback |

## Checks

These are the commands I run before pushing:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

GitHub Actions runs the same typecheck, lint, test and production-build path on pushes and pull requests.

## Why this project is here

This is the kind of frontend work I want to keep doing: a calm, polished surface with awkward browser behaviour, external services and failure states handled underneath it.
