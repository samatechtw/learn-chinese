# TTS audio cache (R2 + `tts_cache`)

`learn-api` serves text-to-speech audio from a cache shared by every clip and
language (the Chinese phrases page, unit lessons, the vocab quiz, Vietnamese,
…). Each clip is stored once as an object in the `tts-assets` R2 bucket
(`tts/<language>/<cache_key>.<ext>`) and indexed in the `tts_cache` Postgres
table. On a cache hit the API returns a presigned R2 URL; on a miss it
synthesizes (Chinese via **BreezyVoice**, with Azure fallback; other languages
via the configured provider), uploads, inserts the row, and returns the audio.

Public requests accept up to 500 characters. Each API process allows four concurrent cache misses
and 30 misses per rolling minute. Cached clips still play when synthesis capacity is full.

The backend looks up audio purely by `cache_key`, and that key is the object's
name — so **R2 is the durable source of truth and the `tts_cache` rows are
rebuildable from it.** Clearing the DB loses only the index rows; the audio
survives and the rows can be re-derived without re-synthesizing.

## In local dev (`pnpm dev`)

The dev runner ([DEV.md](./DEV.md)) handles the cache for you:

- **Creds**: it reads the R2 creds and `OPENAI_TTS_BASE_URL` from
  `tools/scripts/tts/config.env` (if present); anything exported in your
  environment takes precedence. learn-api runs on the host, so a host-local
  BreezyVoice URL is used as-is, and there is no port clash, because learn-api
  is on 4010 and BreezyVoice on 14051.
- **Cache**: it runs `restore-cache.sh --all` when the database is created (or
  on `--restore-tts`), rebuilding the `tts_cache` index from R2. The audio in R2
  is the durable source of truth; only the DB index is volatile, so a wiped
  database self-heals. The dev database persists across restarts, so this is
  normally a first-run-only step.
- **`AZURE_TTS_*` is deliberately *not* read from `config.env`.** It stays the
  `dev` placeholder so cache *misses* fall back to silent mock audio (HTTP 200)
  instead of erroring. A real-but-invalid Azure key disables that bypass and
  makes misses 500. Export a working `AZURE_TTS_SUBSCRIPTION_KEY` yourself if
  you want real Azure synthesis.

With BreezyVoice running on 14051, uncached Chinese text is really synthesized,
uploaded to R2 and indexed. Without it, the request falls back to Azure and then
to mock audio.

> Note the mock-audio bypass only covers the **Azure** path. Vietnamese resolves
> to the VieNeu provider, which has no placeholder bypass — a miss fails with a
> 500 unless `VIENEU_TTS_BASE_URL` points at a running server.

> Without `OPENAI_TTS_BASE_URL` the backend falls back to Azure and computes
> cache keys that don't match the stored (openai-compatible) audio — clips come
> back as 4-byte mock audio. With placeholder R2 creds, cache hits return
> presigned URLs the browser can't download. Both are why missing creds show up
> as "no audio" rather than an error.

## Tooling & runbook

The local scripts live in `tools/scripts/tts/`. Copy `config.env.example` to
`config.env` (gitignored; holds R2 secrets + Postgres access). `pnpm dev`
restores the cache automatically; the commands below are for manual recovery /
warming. They reach Postgres either through a host `psql` or through the
`learn-dev-postgres` container (force with `PG_MODE=local|docker`):

```bash
cd tools/scripts/tts

# General: rebuild tts_cache rows from audio already in R2 — works for ALL clips.
./restore-cache.sh            # default language; --all for every language; --dry-run to preview

# Phrases page: synthesize anything missing (needs learn-api + a TTS provider).
./start-breezyvoice.sh        # BreezyVoice (Chinese) on 127.0.0.1:14051
./warm-phrases.sh             # warm the Chinese phrases page

./status.sh                   # health + rows-vs-objects + phrase coverage
```

learn-api and the frontend are started by `pnpm dev` — these scripts only handle
the TTS cache and BreezyVoice.

See **`tools/scripts/tts/README.md`** for the cache-key contract, the
restore-vs-warm split, and all flags.
