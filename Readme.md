<h2 align='center'>Learn Chinese</h2>

<p align='center'>Study aids, quizzes, and flashcards for learning traditional Chinese mandarin.</p>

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

The frontend hot-reloads. Rust is never rebuilt in the background — compiling is
always explicit, and `pnpm dev:build` restarts the affected app for you. See
[docs/DEV.md](docs/DEV.md) for ports, flags and configuration.

**Build**

```bash
# Build web app for production
pnpm prod:web:build

# Preview the production build
pnpm prod:web:preview
```

### Development

**Add a new frontend folder/module**

- Create the folder in `web/src`
- Create `index.ts` and export any files used externally
- Add to tsconfig `paths`

**Generate pinyin/zhuyin from characters**
npx esno --tsconfig ./tools/scripts/tsconfig.json ./tools/scripts/character-info.ts
