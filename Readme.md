<h2 align='center'>Learn Chinese</h2>

<p align='center'>Study aids, quizzes, and flashcards for learning traditional Chinese mandarin.</p>

<br>

#### Docs

- [TTS audio cache (R2 + restore/warm scripts)](docs/TTS.md)
- [k3d local setup](docs/K3D_SETUP.md)

#### Prerequisites

- [PNPM](https://pnpm.io/)
- For the local backend: Docker, [k3d](https://k3d.io), kubectl, and
  [Skaffold](https://skaffold.dev) (see [k3d local setup](docs/K3D_SETUP.md))

#### Setup

```bash
# Clone monorepo
git clone git@github.com:samatechtw/learn-chinese

# Install packages
pnpm i
```

#### Run

Local development uses k3d + Skaffold for backend and Vite for frontend.

```bash
# Start the backend (learn-api, api-test-helper, postgres) in k3d.
pnpm skaffold:basic

# In another terminal, run the frontend in dev mode
pnpm dev:web:run
```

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
