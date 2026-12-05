# Adding environment variables

## Backend

- Put local defaults in `tools/scripts/dev.mjs` and pass each value to the service that uses
  it through `apiEnv`, `helperEnv` or `dbEnv`. Put machine-specific values in the ignored
  `tools/scripts/tts/config.env`. Shell environment variables override them.
- For bare Cargo runs, add ordinary settings to the service’s `.env` and export its secrets.
- Supply production secrets at runtime. CI creates disposable Kubernetes Secrets in
  `.github/actions/cluster-setup`. CI settings live in the ConfigMaps under `tools/k8s/ci`.
- Restart the dev supervisor to reload its configuration. See [local development](./DEV.md).

## Frontend

- Define public `VITE_*` values in `web/frontend/.env.development` or `.env.production`.
  Access them through `import.meta.env` and declare their types in `web/frontend/src/vite-env.d.ts`.
- Add machine-specific overrides to the runner’s `webEnv`. Run `pnpm dev:web:build` after changes.
