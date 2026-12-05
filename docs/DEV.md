# Local development

`pnpm dev` runs the whole stack as host processes plus one Postgres container.

```bash
pnpm i
pnpm dev
```

| Piece             | How it runs                          | Address                          |
|-------------------|--------------------------------------|----------------------------------|
| `postgres`        | docker container `learn-dev-postgres`| `127.0.0.1:5433`                 |
| `db-app`          | runs once (migrate + seed), exits    | —                                |
| `learn-api`       | host process                         | `http://127.0.0.1:4010`          |
| `api-test-helper` | host process                         | `http://127.0.0.1:4052`          |
| static frontend   | host process                         | `http://127.0.0.1:3050`          |

Ctrl-C stops every process it started; the Postgres container is left running so
the next start is instant.

## Changing backend (Rust) code

**Nothing rebuilds Rust automatically.** There is no source watcher — a
background cargo build is expensive on a machine running several agents, so
compiling is always something you (or an agent) ask for:

```bash
pnpm dev:build
```

That runs `cargo build`, and — if the build produced a new binary — waits until
`learn-api` is actually answering again before it exits. Compiler errors go
straight to your terminal and the command exits non-zero, leaving the old
process running.

The runner *does* watch `backend/target/debug`, so a plain `cargo build` from
any terminal restarts the affected app too. The difference is only that
`pnpm dev:build` blocks until the new binary is serving, which is what you want
before hitting the API. `cargo check` never triggers a restart, because it does
not produce a binary.

| Command            | What it does                                                     |
|--------------------|------------------------------------------------------------------|
| `pnpm dev:build`   | compile, restart what changed, wait until it's serving            |
| `pnpm dev:migrate` | run `db-app` migrations against the dev database, then restart    |
| `pnpm dev:restart` | restart the apps without compiling (e.g. after an env change)     |
| `pnpm dev:status`  | what's up, and whether a process is older than its binary         |

Use `pnpm dev:migrate` after adding a migration under
`backend/db-app/migrations` — `pnpm dev:build` compiles `db-app` but does not
apply anything.

## Changing frontend code

`pnpm dev` and the frontend-only `pnpm dev:web:run` build in development mode and serve
`web/frontend/tmp/dev-dist` on port 3050. After editing the frontend or either language
package, run `pnpm dev:web:build` and refresh the browser. The rebuild reads the same
`config.env` as startup. Supply any shell environment overrides to both commands.
Production builds use a separate directory, `web/frontend/dist`.

## Flags

```bash
pnpm dev --no-web        # backend only
pnpm dev --no-api        # postgres + migrations only, e.g. to `cargo run` by hand
pnpm dev --reset-db      # drop, recreate and reseed the app database first
pnpm dev --restore-tts   # rebuild the tts_cache index from R2 (see TTS.md)
pnpm dev:stop            # stop and remove the postgres container (keeps its data)
node tools/scripts/dev.mjs --clean   # ...and delete the data volume too
```

The database **persists** across restarts. `db-app` wipes and reseeds when
`EXEC_ENV=dev`, so the runner gives it `EXEC_ENV=ci` unless you pass
`--reset-db`.

## Configuration

Three layers, later wins:

1. `DEFAULTS` in `tools/scripts/dev.mjs` — the dev placeholder secrets and
   ports. This is the source of truth for local dev values.
2. `tools/scripts/tts/config.env` — your box-local file (gitignored). Real R2
   credentials, `OPENAI_TTS_BASE_URL`, and any port you want to move. Copy it
   from `config.env.example`.
3. The environment `pnpm dev` inherits — `APP_API_PORT=4020 pnpm dev` just works.

The `backend/*/.env` files still exist and hold the same values, so a bare
`cargo run -p learn-api` behaves the same as running under `pnpm dev`. dotenvy
does not overwrite variables that are already set, so the runner's values win
when both are present.

## Ports

`4051` is **BreezyVoice**, the Chinese TTS server (`tools/scripts/tts/start-breezyvoice.sh`),
which is why learn-api sits on `4010`. Postgres is on `5433` because `5432` is
usually taken by another project's database. Both are overridable, per above.

If you reach the app through a reverse proxy (e.g. an HTTPS host name so a phone
on the LAN can use it), point the proxy at the static frontend on `127.0.0.1:3050` (or your configured port).
Set `VITE_API_HOST` in `config.env` to the API’s public URL before building and include
the public frontend origin in `APP_API_CORS`.

## API tests

```bash
pnpm dev --no-web        # in one terminal
pnpm api-test            # in another
```

The tests reset the database through `api-test-helper`, so they will clear
whatever is in the dev database. The same reset by hand, and a health check:

```bash
curl -X POST http://127.0.0.1:4052/actions/reset/db-app
curl http://127.0.0.1:4010/api/healthz
```

## Containers and Kubernetes

There is no local container/cluster path any more — `pnpm dev` is the only dev
setup. Images are built and deployed by CI: `.github/workflows/` builds the
production `backend/*/Dockerfile` images and deploys `tools/k8s/ci/`.

## Troubleshooting

**"Port N is already in use"** — something else holds the port. Either stop it or
override the port (`APP_API_PORT`, `API_TEST_HELPER_PORT`,
`VITE_LEARN_FRONTEND_PORT`, `DB_PORT`) in `config.env`.

**A code change isn't showing up** — the API is still running the old binary.
Run `pnpm dev:status`; it flags a process older than its binary. Then
`pnpm dev:build`.

**Audio is silent / missing** — that is the TTS cache, not the runner. See
[TTS.md](./TTS.md).

**Postgres won't start** — `docker logs learn-dev-postgres`. To start over:
`node tools/scripts/dev.mjs --clean && pnpm dev`.
