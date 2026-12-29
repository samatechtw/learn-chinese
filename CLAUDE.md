# Working in this repo

Traditional-Chinese (and Vietnamese) learning app. Rust backend, Vue 3 + Vite
frontend, Postgres.

```
backend/learn-api          the API server
backend/api-test-helper    test-only server used by web/api-test
backend/db-app             migrations + seeding (backend/db-app/migrations)
backend/lib-api            shared backend code
backend/lib-types          shared types
web/frontend               the Vite app shell: router, nav, auth, shared widgets
web/learn-chinese          Chinese pages, mounted into web/frontend
web/learn-vietnamese       Vietnamese pages, mounted into web/frontend
web/api-test               API request tests (vitest)
tools/scripts/dev.mjs      the local dev runner
tools/k8s/ci               manifests CI deploys — not used locally
```

## The dev stack

`pnpm dev` runs everything as host processes plus a Postgres container:
learn-api on `127.0.0.1:4010`, Postgres on `5433`,
the static frontend on `3050` (unless `tools/scripts/tts/config.env` moves them).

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
| Changed backend env values / `config.env` | Stop the supervisor and rerun `pnpm dev` |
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

## Frontend

Use `pnpm dev:web:run` for frontend-only work or `pnpm dev` for the full stack.
Both build the app and serve static files. After editing any web package or frontend
environment setting, run `pnpm dev:web:build`, wait for success, and refresh the browser.
Keep the existing server running. Never start the Vite dev server.

One vite app built from three packages. `web/learn-chinese` and
`web/learn-vietnamese` each export their routes (`chineseRoutes`,
`vietnameseRoutes`), which `web/frontend/src/router.ts` mounts. They have no
build of their own; vite aliases each to its `src/index.ts`.

Imports cross packages through aliases:
- `@frontend/<folder>` — each shared folder is a barrel `index.ts` with its own
  entry in `tsconfig.base.json` `paths`. Vite reads its aliases from there, so a
  new shared folder needs a new entry.
- `@learn-chinese/*`, `@learn-vietnamese/*`, `@theme/*` — wildcards, no setup.

Where things go in `web/learn-chinese/src` (Vietnamese mirrors the shape):
- **A page**: `views/<Name>Page.vue` plus a route in `routes.ts`. Its card on
  `/chinese` is an entry in the `tools` array of `components/home/HomeHero.vue`.
- **Lesson content** is TS data, not API data: phrases in
  `util/phrases/` (register unit lists in `allUnits` in `phrases.ts`),
  character sets in `util/characters/`, menu modules in `util/menus/` (below).
  Unit lists supply review cards and lesson questions. Add `blank` for a fill-in
  or use `ordered()` with spaces between word tiles for a word-order question.
- **A menu module** teaches one real menu, term by term, with mastery tracking
  (`store/menu-store.ts`). Its data file (`util/menus/dumpling-menu.ts`) uses only
  `import type` with relative paths, because the TTS tooling loads it under plain
  tsx; the photo is attached in `util/menus/index.ts`. `validateMenu` (run by
  `pnpm test:web`) fails if anything printed on the sheet isn't taught in a lesson.
- **Lesson flow**: `components/units/use-lesson-runner.ts` is the question state
  machine behind both `UnitLesson` and `MenuLesson`; `LessonStage.vue` renders its
  cards and hands unknown question types to a slot.
- **Types**: `types/<area>/i-*.ts`, re-exported through the barrels.
- **Persisted state**: a `@samatech/vue-store` `useModule` with
  `LocalStoragePlugin` (see `store/vocab-store.ts`), added to `ChineseStore` in
  `store/store.ts`. Bump the module's `version` when its state shape changes —
  that resets what browsers have stored.
- **UI strings**: `ts('key')` from `@frontend/i18n`, backed by one English table in
  `web/frontend/src/i18n.ts` shared by both languages. The unit lesson components
  hardcode English instead.

Audio comes from `@learn-chinese/util/speech`, and both helpers call
`GET /api/tts/chinese`. Use `sayChineseText(text)` for automatic playback; it
respects the user's audio toggle (`store.misc.playAudio`). Use
`playChineseAudio(text)` for an explicit 🔊 button, or the `AudioButton` widget
(`components/widgets`). Both take several texts to play in sequence. Uncached text
takes 5+ s to synthesize; the phrases page and the menu modules are pre-warmed
(`tools/scripts/tts/dump-phrases.mjs` lists what gets warmed).

A phrase or menu term's `audio` field replaces the TTS text when `zh` reads wrong.
BreezyVoice accepts inline 注音 to force a reading (`單價[:ㄐㄧㄚ4]`), but only at
the **end** of the text: its normalizer drops the character before a mid-text
annotation.

The dictionary popup is `components/vocab/MoeDictionaryModal.vue`, which queries
moedict.tw from the browser. A page mounts one and `provide`s an opener under
`DictionaryKey`, so any nested character can open it; see `components/phrases/`.

Styles are `<style lang="postcss" scoped>` with
`@import '@theme/css/defines.postcss'`, which supplies the `$color*` / `$text*`
variables and the `@mixin title` / `@mixin text` font mixins, plus the shared
`pill-button`, `surface-card`, `accent-button` and `accent-page` mixins. Those
draw their colors from accent variables: a page sets `--accent` (e.g. a unit's
`color`) and the `accent-scope` class, and everything inside re-tints. Question,
result and summary cards come from `@theme/css/lesson.postcss`, which applies
inside `.lesson-scope`. Page wrappers use
`.container`: set their vertical padding with `padding-top` / `padding-bottom`,
because the `padding` shorthand wipes the container's side padding and content
touches the screen edge on mobile.

## Tests and checks

```bash
pnpm api-test        # API request tests; needs the dev stack up
pnpm prod:web:build  # frontend build
pnpm lint            # oxlint
pnpm lint:style      # stylelint
pnpm format:check    # prettier
pnpm test:web        # learn-chinese unit tests (vitest)
cd backend && cargo test
```

`pnpm api-test` runs its own API and reset helper against a disposable database.
The app database persists across restarts. See `docs/DEV.md` for backup and recovery.

The frontend's only unit tests are `pnpm test:web` (menu data and question
building), and no check type-checks it. Vite strips types
without checking them, so a green `pnpm prod:web:build` says nothing about type
errors (`vue-tsc` currently reports ~24 pre-existing ones).

TypeScript is 7, which has no JS compiler API, so
`web/frontend/tsconfig-base-aliases.ts` reads `tsconfig.base.json` with
`JSON.parse`: keep that file free of comments and trailing commas. Its `paths`
start with `./` and resolve from the repo root; TypeScript 7 removed `baseUrl`.
vue-tsc can't run on TypeScript 7, so run it with `typescript@5.9`.

## Conventions

- Local dev config lives in `tools/scripts/dev.mjs` (`DEFAULTS`) and
  `tools/scripts/tts/config.env`; see `docs/ADD_ENV.md` before adding an env var.
- CI builds the `backend/*/Dockerfile` images and tests them with `tools/k8s/ci/`.
- Audio comes from the TTS cache in R2, indexed in Postgres — see `docs/TTS.md`
  before touching anything TTS-related. "No audio" is almost always cache or
  credentials, not code.
