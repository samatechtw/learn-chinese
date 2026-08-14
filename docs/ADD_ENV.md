# Adding Environment Variables (Dev + Prod)

Where to add a new environment variable, and how to override it in dev.

## Where env values live

- **Local dev (`pnpm dev`)**: the `DEFAULTS` map in `tools/scripts/dev.mjs`, plus
  the per-app `apiEnv` / `helperEnv` / `webEnv` objects that decide which app
  receives it. Box-local overrides and real secrets go in
  `tools/scripts/tts/config.env` (gitignored). See [DEV.md](./DEV.md).
- **Bare `cargo run`**: `backend/learn-api/.env` (and the other services' `.env`
  files). These mirror the dev runner's values so both paths behave the same.
- **Prod image build-time args**: `backend/*/Dockerfile`.
- **Prod/CI runtime**: `tools/k8s/ci/**/**.k8s-config.yaml`.
- **Frontend (Vite)**: `web/frontend` reads `VITE_*` via `import.meta.env`; the
  files are `web/frontend/.env.development` and `web/frontend/.env.production`.

## 1) Backend/API

1) **Dev runner**
   - Add the key to `DEFAULTS` in `tools/scripts/dev.mjs` with a dev-safe
     placeholder value.
   - Add it to the app that needs it — `apiEnv` for learn-api, `helperEnv` for
     api-test-helper — as `MY_NEW_VAR: cfg('MY_NEW_VAR')`.
   - If the variable should only ever come from the real environment and never
     from `config.env`, add it to `ENV_ONLY` (as `AZURE_TTS_*` does, so a stale
     key can't disable the mock-audio fallback).
   - If it is optional and an empty value would break the app, follow the
     `OPENAI_TTS_BASE_URL` pattern — only set when it has a value.

2) **Local `.env`**
   - Add the key to `backend/learn-api/.env` (and to `backend/api-test-helper/.env`
     or `backend/db-app/.env` if those apps also need it), so `cargo run` works
     without the runner.

3) **Prod Dockerfile**
   - Add to `backend/learn-api/Dockerfile`, near the related vars:
     ```dockerfile
     ARG MY_NEW_VAR
     ENV MY_NEW_VAR=$MY_NEW_VAR
     ```

4) **K8s ConfigMap (prod/CI runtime)**
   - Add the key to `tools/k8s/ci/api/api.k8s-config.yaml` (or the relevant
     shared file). No change is needed in `api.k8s-deployment.yaml` unless you
     are adding a whole new ConfigMap.

5) **CI image build args (only if needed at build time)**
   - If the value must be present when the image is built rather than at
     runtime, add a `--build-arg` for it in `tools/k8s/ci/build-all.sh`.

## 2) Frontend env var (Vite)

Frontend values are `VITE_*` prefixed. For a new frontend variable:

1) **Add the env value**
   - Development: `web/frontend/.env.development`
   - Production: `web/frontend/.env.production`

2) **Type definition (optional, but recommended)**
   - Add the key to `web/frontend/src/vite-env.d.ts`.

3) **Read it in code**
   - Use `import.meta.env.VITE_MY_NEW_VAR` from `web/frontend/src/...`.

Note: `web/frontend` is the Vite root for both Chinese and Vietnamese apps, so frontend
env values belong there unless a future package becomes its own Vite app.

To have `pnpm dev` pass a `VITE_*` value through, add it to `webEnv` in
`tools/scripts/dev.mjs` — vite picks up `VITE_*` variables from its environment,
which is how `VITE_API_HOST` is overridden for a reverse proxy.

## 3) Overriding the variable in dev

Three layers, later wins (see [DEV.md](./DEV.md#configuration)):

```bash
# 1. the DEFAULTS in tools/scripts/dev.mjs

# 2. tools/scripts/tts/config.env — persistent, box-local, gitignored
echo 'MY_NEW_VAR=local-override' >> tools/scripts/tts/config.env

# 3. the environment, for a one-off
MY_NEW_VAR=local-override pnpm dev
```

Env changes are read at process start, so apply one to a running stack with:

```bash
pnpm dev:restart
```

## 4) Verify the value reached the app

The apps run as host processes, so read it straight off the process:

```bash
pnpm dev:status                       # confirm which pid is serving
tr '\0' '\n' < /proc/$(pgrep -f 'target/debug/learn-api')/environ | grep MY_NEW_VAR
```
