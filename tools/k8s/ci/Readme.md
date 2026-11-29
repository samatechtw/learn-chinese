# CI cluster

The k3d cluster CI stands up to run the API request tests (`web/api-test`)
against the production images. Local development doesn't use it — see
[docs/DEV.md](../../../docs/DEV.md).

- `cluster-config.yaml` — the k3d cluster. It maps host ports `4051` → learn-api
  and `4052` → api-test-helper, which is why CI's `API_URL` is `:4051` even
  though local dev serves learn-api on `:4010`.
- `shared/`, `db/`, `api/` — the SendGrid, Postgres and app manifests, applied
  in that order by `.github/actions/cluster-setup`.
- `build-all.sh` — builds the three `backend/*/Dockerfile` prod images locally,
  with the same placeholder build args as `.github/workflows/pr-commit.yml`.

The images copy prebuilt binaries from `backend/target/release`, so run
`cd backend && cargo build --release` before `build-all.sh`.
