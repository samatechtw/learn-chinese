<h2 align='center'>Learn Chinese</h2>

<p align='center'>Study aids, quizzes, and flashcards for learning traditional (Taiwanese) Mandarin, plus Vietnamese.</p>

<br>

#### Docs

- [Local development](docs/DEV.md)
- [Adding environment variables](docs/ADD_ENV.md)
- [TTS audio cache (R2 + restore/warm scripts)](docs/TTS.md)

#### Prerequisites

- [PNPM](https://pnpm.io/)
- Rust (stable) and Docker for the backend

#### Setup

```bash
# Clone monorepo
git clone git@github.com:samatechtw/learn-chinese

# Install packages
pnpm i
```

#### Run

```bash
# Postgres (docker), learn-api, api-test-helper and the vite dev server
pnpm dev

# After editing Rust: compile and wait for the API to serve the new binary
pnpm dev:build
```

The frontend hot-reloads. Rust isn't rebuilt automatically; `pnpm dev:build`
rebuilds and restarts the affected app. See [docs/DEV.md](docs/DEV.md) for details.

**Build**

```bash
# Build web app for production
pnpm prod:web:build

# Preview the production build
pnpm prod:web:preview
```

### Development

**Add a new shared frontend folder**

- Create the folder in `web/frontend/src` with an `index.ts` that exports its public API
- Add an `@frontend/...` entry to `paths` in `tsconfig.base.json` (vite reads its aliases from there)

Folders inside `web/learn-chinese/src` and `web/learn-vietnamese/src` need no setup;
`@learn-chinese/*` and `@learn-vietnamese/*` already cover them.

**Generate zhuyin for a character set** (looks each entry up in the MOE dictionary)

```bash
./node_modules/.bin/tsx --tsconfig ./tools/scripts/tsconfig.json ./tools/scripts/character-info.ts
```
