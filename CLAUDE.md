# Working in this repo

Traditional-Chinese (and Vietnamese) learning app. Rust backend, Vue 3 + Vite
frontend, Postgres.

```
backend/learn-api          the API server
backend/api-test-helper    test-only server used by web/api-test
backend/db-app             migrations + seeding (backend/db-app/migrations)
backend/lib-api            shared backend code
backend/lib-types          shared types
web/frontend               the Vite app (Chinese + Vietnamese)
web/api-test               API request tests (vitest)
tools/scripts/dev.mjs      the local dev runner
tools/k8s/ci               manifests CI deploys — not used locally
```

## The dev stack

`pnpm dev` runs everything as host processes plus a Postgres container:
learn-api on `127.0.0.1:4010`, api-test-helper on `4052`, Postgres on `5433`,
vite on `3050` (unless `tools/scripts/tts/config.env` moves them).

**It is usually already running.** Check with `pnpm dev:status` before starting
anything — a second `pnpm dev` will fail on the ports, and starting individual
servers by hand fights with the running one.

## Compiling and restarting — read this before editing Rust

**Nothing rebuilds Rust automatically. There is no source watcher**, on purpose:
background cargo builds are expensive on a machine running several agents. A
source edit alone changes nothing about the running server. After editing
anything under `backend/`:

```bash
pnpm dev:build
```

That runs `cargo build`, restarts the apps whose binary changed, and does not
return until the API is answering again. Compiler errors print in full and the
command exits non-zero; on failure the previous binary keeps serving.

**Always run it before testing an API change** — `curl`ing or running API tests
against a stale binary is the most common way to get a confusing result here.

| Situation | Command |
|---|---|
| Changed Rust source | `pnpm dev:build` |
| Added a migration in `backend/db-app/migrations` | `pnpm dev:migrate` |
| Changed env values / `config.env` | `pnpm dev:restart` |
| Just want to know what's running | `pnpm dev:status` |
| Type-check only, no restart wanted | `cd backend && cargo check` |

`pnpm dev:status` flags a process that is older than its binary, which is the
signal that a build landed but the restart didn't take.

Notes:
- A plain `cargo build` also triggers a restart (the runner watches
  `backend/target/debug`), but returns before the app is back up. Prefer
  `pnpm dev:build` when the next thing you do is hit the API.
- `cargo check` never restarts anything — it produces no binary.
- Don't add a file watcher, `cargo watch`, or a build-on-save hook.
- Don't run `cargo run -p learn-api` while the stack is up; the port is taken.

Frontend changes need none of this — vite hot-reloads.

## Tests and checks

```bash
pnpm api-test        # API request tests; needs the dev stack up
pnpm lint            # oxlint
pnpm lint:style      # stylelint
pnpm format:check    # prettier
cd backend && cargo test
```

`pnpm api-test` resets the database through api-test-helper, so it wipes
whatever is in the dev database.

## Conventions

- Local dev config lives in `tools/scripts/dev.mjs` (`DEFAULTS`) and
  `tools/scripts/tts/config.env`; see `docs/ADD_ENV.md` before adding an env var.
- There is no local Kubernetes or container dev path. CI builds the production
  `backend/*/Dockerfile` images and deploys `tools/k8s/ci/`.
- Audio comes from the TTS cache in R2, indexed in Postgres — see `docs/TTS.md`
  before touching anything TTS-related. "No audio" is almost always cache or
  credentials, not code.
