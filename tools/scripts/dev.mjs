#!/usr/bin/env node
// Local dev runner — starts the whole learn stack as host processes plus one
// isolated Postgres container.
//
//   postgres          docker container `learn-dev-postgres` on 127.0.0.1:5433
//   db-app            run once to migrate, then exits
//   learn-api         backend/target/debug/learn-api on 127.0.0.1:4010
//   frontend          static frontend on 127.0.0.1:3050
//
// Compiling is always explicit — this script never rebuilds Rust on its own,
// because a background cargo watcher is expensive on a machine running several
// agents. It does watch the *built binaries* in backend/target/debug, so an
// app restarts as soon as a new binary lands there. The flow is:
//
//   pnpm dev:build     # cargo build, then wait for the restart to serve it
//   cargo build        # same restart, but returns before the app is back up
//
// Config precedence (later wins):
//   1. DEFAULTS below
//   2. tools/scripts/tts/config.env  (gitignored; R2 secrets + box-local ports)
//   3. the environment this script was started with
//
// Usage: node tools/scripts/dev.mjs [options]
//   --web-build     rebuild the static frontend and exit
//   --web-only      build and serve the frontend alone
//   --no-web        don't start the static frontend
//   --no-api        only postgres + migrations (useful with `cargo run` by hand)
//   --backup-db     save a full dump of the running app database
//   --restore-db    restore a dump (defaults to the latest), then exit
//   --reset-db      back up the app database and start empty
//   --restore-tts   rebuild the tts_cache index from R2 after migrations
//   --stop          stop and remove the postgres container, then exit
//   --clean         back up before removing the container and volume
//   --help
//
// Commands for a stack that is already running (they talk to it and exit):
//   --build         cargo build, then block until the new binary is serving
//   --restart       restart learn-api without rebuilding
//   --migrate       run db-app migrations, then restart the apps
//   --status        report what the running stack is doing

import { homedir } from 'node:os'
import { postgres, PG_IMAGE } from './dev-db.mjs'
import { randomBytes, randomUUID } from 'node:crypto'
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, linkSync, readFileSync, unlinkSync, statSync, watch, writeFileSync } from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(SCRIPT_DIR, '../..')
const BACKEND = join(ROOT, 'backend')
const TARGET = join(BACKEND, 'target/debug')

const PG_CONTAINER = 'learn-dev-postgres'
const PG_VOLUME = 'learn-dev-pgdata-19'

const DEFAULTS = {
  DB_PORT: '5433',
  DB_NAME: 'db_app',
  APP_API_HOST: '127.0.0.1',
  APP_API_PORT: '4010',
  VITE_LEARN_FRONTEND_PORT: '3050',
  SENDGRID_API_KEY: 'dev',
  S3_URL: 'https://dev.r2.cloudflarestorage.com',
  S3_ACCESS_KEY_ID: 'dev',
  S3_SECRET_ACCESS_KEY: 'dev',
  // Left as placeholders on purpose: a real-but-wrong Azure key turns a TTS
  // cache miss into a 500, while "dev" makes it fall back to silent mock audio.
  AZURE_TTS_SUBSCRIPTION_KEY: 'dev',
  AZURE_TTS_REGION: 'dev',
  OPENAI_TTS_MODEL: 'MediaTek-Research/BreezyVoice-300M',
  OPENAI_TTS_VOICE: 'default',
}

// --- args --------------------------------------------------------------------
const argv = process.argv.slice(2)
const has = (flag) => argv.includes(flag)
if (has('--help') || has('-h')) {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n\n')[0])
  process.exit(0)
}
const opts = {
  web: !has('--no-web'),
  api: !has('--no-api'),
  resetDb: has('--reset-db'),
  restoreTts: has('--restore-tts'),
  stop: has('--stop') || has('--clean'),
  clean: has('--clean'),
  build: has('--build'),
  restart: has('--restart'),
  migrate: has('--migrate'),
  status: has('--status'),
}

// --- logging -----------------------------------------------------------------
// Set below, once `children` exists; bailing out early must not strand anything
// this script already spawned.
let killChildren = () => {}

const COLORS = { api: 36, helper: 35, web: 32, db: 33, dev: 96, err: 31 }
const log = (tag, msg) => {
  const color = COLORS[tag] ?? 37
  for (const line of String(msg).split('\n')) {
    process.stdout.write(`\x1b[${color}m[${tag}]\x1b[0m ${line}\n`)
  }
}
const fail = (msg) => {
  log('err', msg)
  killChildren()
  process.exit(1)
}

// --- env ---------------------------------------------------------------------
// Minimal KEY=VALUE parser: strips quotes and expands $HOME/${HOME} only, which
// is all tools/scripts/tts/config.env uses.
const parseEnvFile = (file) => {
  const out = {}
  if (!existsSync(file)) return out
  for (const raw of readFileSync(file, 'utf8').split('\n')) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq < 1) continue
    const key = line.slice(0, eq).trim()
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue
    let value = line.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    out[key] = value.replace(/\$\{?HOME\}?/g, process.env.HOME ?? '')
  }
  return out
}

const configEnvPath = join(SCRIPT_DIR, 'tts/config.env')
const fileEnv = parseEnvFile(configEnvPath)
if (fileEnv.DOCKER_CONTEXT && !process.env.DOCKER_HOST && !process.env.DOCKER_CONTEXT) {
  process.env.DOCKER_CONTEXT = fileEnv.DOCKER_CONTEXT
}
// `LEARN_API_PORT` is what the TTS tooling calls learn-api's port; treat it as
// an alias so one file can drive both.
if (fileEnv.LEARN_API_PORT && !fileEnv.APP_API_PORT) {
  fileEnv.APP_API_PORT = fileEnv.LEARN_API_PORT
}
// Keys deliberately *not* adopted from config.env. learn-api treats a literal
// "dev" Azure key as "return silent mock audio", so a real-but-stale key in
// config.env turns every TTS cache miss into a 500 instead. Export it yourself
// if you actually want Azure synthesis.
const ENV_ONLY = new Set(['AZURE_TTS_SUBSCRIPTION_KEY', 'AZURE_TTS_REGION'])

const signingKeys = ['APP_AUTH_SECRET', 'CONFIRM_SHARED_SECRET']
const testKeys = ['API_TEST_RESET_KEY', 'API_TEST_ADMIN_PASSWORD', 'API_TEST_USER_PASSWORD']
const randomSecret = () => randomBytes(32).toString('base64')
let generatedSecrets
const devSecrets = () => {
  if (generatedSecrets) return generatedSecrets
  const path = join(SCRIPT_DIR, 'tts', 'dev-secrets.env')
  if (!existsSync(path)) {
    const tmp = `${path}.${randomUUID()}.env`
    const values = signingKeys.map((key) => `${key}=${randomSecret()}`)
    values.push(`DB_PASSWORD=${randomBytes(32).toString('hex')}`)
    writeFileSync(tmp, values.join('\n') + '\n', { flag: 'wx', mode: 0o600 })
    try {
      linkSync(tmp, path)
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
    } finally {
      unlinkSync(tmp)
    }
  }
  generatedSecrets = parseEnvFile(path)
  return generatedSecrets
}

const cfg = (key) =>
  process.env[key] ?? (ENV_ONLY.has(key) ? undefined : fileEnv[key]) ?? DEFAULTS[key] ??
  (signingKeys.includes(key) ? devSecrets()[key] : undefined)

const DB_PORT = cfg('DB_PORT')
const DB_NAME = cfg('DB_NAME')
const backupDir = join(process.env.XDG_STATE_HOME || join(homedir(), '.local/state'), 'learn/backups', DB_NAME)
const db = postgres(PG_CONTAINER, DB_NAME, backupDir)
const DB_PASSWORD = cfg('DB_PASSWORD') ?? cfg('PGPASSWORD') ?? devSecrets().DB_PASSWORD
const API_PORT = cfg('APP_API_PORT')
const WEB_PORT = cfg('VITE_LEARN_FRONTEND_PORT')
const localUrl = `postgres://postgres:${encodeURIComponent(DB_PASSWORD)}@127.0.0.1:${DB_PORT}/`
const DATABASE_URL = cfg('DATABASE_URL') ?? localUrl

// Browser origins for local access (see docs/DEV.md for a public reverse proxy).
const CORS = cfg('APP_API_CORS') ??
  [
    `http://127.0.0.1:${WEB_PORT}`,
    `http://localhost:${WEB_PORT}`,
    'http://localhost:8080',
    'http://127.0.0.1:8080',
  ].join(',')

const sharedEnv = {
  ...process.env,
  EXEC_ENV: 'dev',
  DATABASE_URL,
  DB_NAME,
}

const apiEnv = {
  ...sharedEnv,
  APP_AUTH_SECRET: cfg('APP_AUTH_SECRET'),
  APP_API_HOST: cfg('APP_API_HOST'),
  APP_API_PORT: API_PORT,
  APP_API_CORS: CORS,
  APP_WEB_URL: cfg('APP_WEB_URL') ?? `http://127.0.0.1:${WEB_PORT}`,
  CONFIRM_SHARED_SECRET: cfg('CONFIRM_SHARED_SECRET'),
  SENDGRID_API_KEY: cfg('SENDGRID_API_KEY'),
  S3_URL: cfg('S3_URL'),
  S3_ACCESS_KEY_ID: cfg('S3_ACCESS_KEY_ID'),
  S3_SECRET_ACCESS_KEY: cfg('S3_SECRET_ACCESS_KEY'),
  AZURE_TTS_SUBSCRIPTION_KEY: cfg('AZURE_TTS_SUBSCRIPTION_KEY'),
  AZURE_TTS_REGION: cfg('AZURE_TTS_REGION'),
  OPENAI_TTS_MODEL: cfg('OPENAI_TTS_MODEL'),
  OPENAI_TTS_VOICE: cfg('OPENAI_TTS_VOICE'),
}
// learn-api runs on the host, so a host-local TTS server is reachable at the
// URL as written, and these are passed through only when actually set.
for (const key of ['OPENAI_TTS_BASE_URL', 'OPENAI_TTS_API_KEY', 'VIENEU_TTS_BASE_URL']) {
  const value = cfg(key)
  if (value) apiEnv[key] = value
}

// db-app must only migrate, even on later SIGUSR2 requests after a reset.
const dbEnv = { ...sharedEnv, EXEC_ENV: 'ci' }

const webEnv = {
  ...process.env,
  VITE_LEARN_FRONTEND_PORT: WEB_PORT,
  VITE_API_HOST: cfg('VITE_API_HOST') ?? `http://127.0.0.1:${API_PORT}`,
}
if (cfg('VITE_S3_TTS_ASSETS_URL')) webEnv.VITE_S3_TTS_ASSETS_URL = cfg('VITE_S3_TTS_ASSETS_URL')

// --- small process helpers ---------------------------------------------------
const sh = (cmd, args, options = {}) =>
  spawnSync(cmd, args, { encoding: 'utf8', ...options })

const docker = (...args) => sh('docker', args)

const portFree = (port) =>
  new Promise((res) => {
    const server = net
      .createServer()
      .once('error', () => res(false))
      .once('listening', () => server.close(() => res(true)))
      .listen(Number(port), '127.0.0.1')
  })

const sleep = (ms) => new Promise((res) => setTimeout(res, ms))

// --- postgres ----------------------------------------------------------------
const containerState = () => {
  const res = docker('inspect', '-f', '{{.State.Status}}', PG_CONTAINER)
  return res.status === 0 ? res.stdout.trim() : null
}

const checkedDocker = (...args) => {
  const result = docker(...args)
  if (result.status !== 0) fail(result.stderr?.trim() || result.error?.message || 'Docker failed')
  return result.stdout.trim()
}

const checkPostgresPort = () => {
  const binding = checkedDocker('port', PG_CONTAINER, '5432/tcp')
  if (binding !== `127.0.0.1:${DB_PORT}`) fail(`Unexpected Postgres binding: ${binding}`)
}

const stopPostgres = async () => {
  checkedDocker('info')
  if (opts.clean) {
    const volumes = checkedDocker('volume', 'ls', '-q').split('\n')
    if (!volumes.includes(PG_VOLUME)) fail(`Missing data volume ${PG_VOLUME}`)
    await startPostgres()
    const volume = checkedDocker('inspect', '-f',
      '{{range .Mounts}}{{if eq .Destination "/var/lib/postgresql"}}{{.Name}}{{end}}{{end}}', PG_CONTAINER)
    if (volume !== PG_VOLUME) fail(`Unexpected volume on ${PG_CONTAINER}`)
    db.beforeClean()
  }
  if (containerState()) {
    log('db', `Removing container ${PG_CONTAINER}`)
    checkedDocker('stop', PG_CONTAINER)
    checkedDocker('rm', PG_CONTAINER)
  }
  if (opts.clean) {
    log('db', `Removing volume ${PG_VOLUME}`)
    checkedDocker('volume', 'rm', PG_VOLUME)
  }
}

const startPostgres = async () => {
  const state = containerState()
  if (state) {
    const image = docker('inspect', '-f', '{{.Config.Image}}', PG_CONTAINER).stdout.trim()
    if (image !== PG_IMAGE) {
      fail(`Existing ${PG_CONTAINER} uses ${image}. Dump and restore its data into a new volume for ${PG_IMAGE}.`)
    }
  }
  if (state === 'running') {
    log('db', `${PG_CONTAINER} already running on 127.0.0.1:${DB_PORT}`)
  } else if (state) {
    log('db', `Starting existing ${PG_CONTAINER}`)
    if (docker('start', PG_CONTAINER).status !== 0) fail(`Could not start ${PG_CONTAINER}`)
  } else {
    if (!(await portFree(DB_PORT))) {
      fail(
        `Port ${DB_PORT} is in use by something else. Set DB_PORT to a free port ` +
          `(and match it in DATABASE_URL) or stop the other process.`,
      )
    }
    log('db', `Creating ${PG_CONTAINER} (${PG_IMAGE}) on 127.0.0.1:${DB_PORT}`)
    const res = docker(
      'run', '-d',
      '--name', PG_CONTAINER, '--restart', 'unless-stopped',
      '-p', `127.0.0.1:${DB_PORT}:5432`,
      '-e', 'POSTGRES_USER=postgres',
      '-e', `POSTGRES_PASSWORD=${DB_PASSWORD}`,
      '-v', `${PG_VOLUME}:/var/lib/postgresql`,
      PG_IMAGE,
    )
    if (res.status !== 0) fail(`docker run failed: ${res.stderr?.trim()}`)
  }

  checkPostgresPort()
  if (state && checkedDocker('inspect', '-f', '{{.HostConfig.RestartPolicy.Name}}', PG_CONTAINER) === 'no')
    checkedDocker('update', '--restart', 'unless-stopped', PG_CONTAINER)
  for (let i = 0; i < 60; i++) {
    if (docker('exec', PG_CONTAINER, 'pg_isready', '-h', '127.0.0.1', '-U', 'postgres').status === 0) return
    await sleep(500)
  }
  fail('Postgres did not become ready in 30s')
}

// --- cargo -------------------------------------------------------------------
const cargoBuild = () =>
  new Promise((res) => {
    const child = spawn('cargo', ['build'], { cwd: BACKEND, stdio: ['ignore', 'pipe', 'pipe'] })
    let stderr = ''
    child.stderr.on('data', (d) => (stderr += d))
    child.on('close', (code) => {
      if (code !== 0) {
        log('err', stderr.trim() || 'cargo build failed')
      }
      res(code === 0)
    })
  })

// `--build` runs cargo in the foreground instead, so compiler errors reach
// whoever (or whatever) invoked it verbatim, and the exit code is cargo's.
const cargoBuildInherit = () =>
  new Promise((res) => {
    const child = spawn('cargo', ['build'], { cwd: BACKEND, stdio: 'inherit' })
    child.on('close', (code) => res(code ?? 1))
  })

// --- supervised child processes ----------------------------------------------
const children = new Map() // tag -> ChildProcess
let shuttingDown = false

killChildren = () => {
  shuttingDown = true
  for (const child of children.values()) {
    try {
      process.kill(-child.pid, 'SIGKILL')
    } catch {
      /* already gone */
    }
  }
  children.clear()
}

const startProcess = (tag, cmd, args, env, cwd = ROOT) => {
  const child = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] })
  children.set(tag, child)
  const pipe = (stream) => {
    let buffer = ''
    stream.setEncoding('utf8')
    stream.on('data', (chunk) => {
      buffer += chunk
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) if (line.trim()) log(tag, line)
    })
  }
  pipe(child.stdout)
  pipe(child.stderr)
  child.on('close', (code) => {
    if (children.get(tag) === child) children.delete(tag)
    if (!shuttingDown && code !== 0 && code !== null) log('err', `${tag} exited with code ${code}`)
  })
  return child
}

const stopProcess = async (tag) => {
  const child = children.get(tag)
  if (!child) return
  children.delete(tag)
  try {
    process.kill(-child.pid, 'SIGTERM')
  } catch {
    /* already gone */
  }
  for (let i = 0; i < 40; i++) {
    if (child.exitCode !== null || child.signalCode !== null) return
    await sleep(50)
  }
  try {
    process.kill(-child.pid, 'SIGKILL')
  } catch {
    /* already gone */
  }
}

// --- app definitions ---------------------------------------------------------
const APPS = {
  api: { bin: join(TARGET, 'learn-api'), env: () => apiEnv },
}
const APP_TAGS = Object.keys(APPS)

// How `--build`/`--restart`/`--migrate` find the running stack. Lives under
// backend/target/, which is gitignored; a stale file from a killed run is
// detected by probing supervisorPid.
const STATE_FILE = join(BACKEND, 'target/dev-state.json')

const readState = () => {
  try {
    return JSON.parse(readFileSync(STATE_FILE, 'utf8'))
  } catch {
    return null
  }
}

const pidAlive = (pid) => {
  if (!pid) return false
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

const mtimeOf = (file) => {
  try {
    return statSync(file).mtimeMs
  } catch {
    return 0
  }
}

const state = {
  supervisorPid: process.pid,
  apiPort: API_PORT,
  webPort: WEB_PORT,
  dbPort: DB_PORT,
  // tag -> epoch ms of the most recent (re)start; `--build` waits for these to advance
  startedAt: {},
}
const writeState = () => {
  try {
    writeFileSync(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`)
  } catch {
    /* target/ may not exist yet; the next write picks it up */
  }
}

// Run from backend/ so the log files these apps create land in backend/logs/,
// which is gitignored, exactly as a bare `cargo run` would.
const startApp = (tag) => {
  const app = APPS[tag]
  if (!existsSync(app.bin)) fail(`${app.bin} is missing — run \`cargo build\` in backend/`)
  startProcess(tag, app.bin, [], app.env(), BACKEND)
  state.startedAt[tag] = Date.now()
  writeState()
}

const restartApps = async (tags) => {
  for (const tag of tags) await stopProcess(tag)
  for (const tag of tags) startApp(tag)
  log('dev', `Restarted: ${tags.join(', ')}`)
}

// --- health probes -----------------------------------------------------------
const httpOk = (url) =>
  new Promise((res) => {
    const req = http.get(url, (r) => {
      r.resume()
      res(r.statusCode >= 200 && r.statusCode < 500)
    })
    req.on('error', () => res(false))
    req.setTimeout(1000, () => {
      req.destroy()
      res(false)
    })
  })

const appHealthy = () => httpOk(`http://127.0.0.1:${API_PORT}/api/healthz`)

const waitHealthy = async (tags, timeoutMs = 30_000) => {
  const deadline = Date.now() + timeoutMs
  const pending = new Set(tags)
  while (pending.size && Date.now() < deadline) {
    for (const tag of pending) {
      if (await appHealthy(tag)) pending.delete(tag)
    }
    if (pending.size) await sleep(250)
  }
  return [...pending]
}

// Stop db-app when it finishes migrations and enters its Kubernetes sleep loop.
const runMigrations = (env = dbEnv) =>
  new Promise((res) => {
    const bin = join(TARGET, 'db-app')
    if (!existsSync(bin)) fail(`${bin} is missing — run \`cargo build\` in backend/`)
    const child = spawn(bin, [], { cwd: BACKEND, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] })
    let done = false
    const finish = (ok) => {
      if (done) return
      done = true
      clearTimeout(timer)
      try {
        process.kill(-child.pid, 'SIGKILL')
      } catch {
        /* already gone */
      }
      res(ok)
    }
    const timer = setTimeout(() => {
      log('err', 'db-app timed out after 120s')
      finish(false)
    }, 120_000)
    const onData = (chunk) => {
      for (const line of String(chunk).split('\n')) {
        if (!line.trim()) continue
        if (line.includes('Sleeping for a few years')) return finish(true)
        log('db', line)
      }
    }
    child.stdout.on('data', onData)
    child.stderr.on('data', onData)
    child.on('close', () => finish(false))
  })

// --- binary watching ---------------------------------------------------------
// Sources are deliberately *not* watched: nothing here ever runs cargo on your
// behalf. What is watched is backend/target/debug, so that a binary produced by
// an explicit `cargo build` (from any terminal, or an agent) replaces the
// running process. cargo hardlinks the finished binary into place atomically,
// so an event means the file is complete; the debounce only coalesces the burst
// cargo emits while linking several crates.
const startWatching = () => {
  const byBasename = new Map(APP_TAGS.map((tag) => [basename(APPS[tag].bin), tag]))
  const seen = new Map(APP_TAGS.map((tag) => [tag, mtimeOf(APPS[tag].bin)]))
  let pending = new Set()
  let timer = null
  let restarting = false

  const flush = async () => {
    if (restarting) return
    restarting = true
    while (pending.size > 0) {
      const tags = [...pending].filter((tag) => {
        const mtime = mtimeOf(APPS[tag].bin)
        if (mtime === seen.get(tag)) return false // touched, but the same build
        seen.set(tag, mtime)
        return true
      })
      pending = new Set()
      if (tags.length) {
        log('dev', `New binary: ${tags.join(', ')}`)
        await restartApps(tags)
      }
    }
    restarting = false
  }

  watch(TARGET, (_event, filename) => {
    const tag = filename && byBasename.get(filename)
    if (!tag) return
    pending.add(tag)
    clearTimeout(timer)
    timer = setTimeout(flush, 400)
  })
  log('dev', 'Watching backend/target/debug — an explicit `cargo build` restarts the apps')
}

// --- shutdown ----------------------------------------------------------------
const shutdown = async () => {
  if (shuttingDown) return
  shuttingDown = true
  process.stdout.write('\n')
  log('dev', 'Shutting down (the postgres container keeps running; `pnpm dev:stop` removes it)')
  await Promise.all([...children.keys()].map(stopProcess))
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

// --- control signals ---------------------------------------------------------
// How `--restart` and `--migrate` reach a running stack. Signals keep the
// supervisor free of a socket or a port of its own.
// Serialized, because two agents can ask for a restart at the same moment.
let controlBusy = false
const onControl = (handler) => async () => {
  if (shuttingDown || controlBusy) return
  controlBusy = true
  try {
    await handler(APP_TAGS.filter((tag) => children.has(tag)))
  } finally {
    controlBusy = false
  }
}

process.on(
  'SIGHUP',
  onControl((running) => restartApps(running)),
)
process.on(
  'SIGUSR2',
  onControl(async (running) => {
    log('db', 'Running migrations on request')
    for (const tag of running) await stopProcess(tag)
    const ok = await runMigrations()
    log(ok ? 'db' : 'err', ok ? 'Migrations finished' : 'Migrations failed')
    for (const tag of running) startApp(tag)
    if (running.length) log('dev', `Restarted: ${running.join(', ')}`)
  }),
)

// --- client commands ---------------------------------------------------------
// These run as a separate short-lived process and drive the supervisor found in
// STATE_FILE. Anything that must be visible to the caller (compiler errors, a
// non-zero exit code) happens here rather than in the supervisor.
const liveState = () => {
  const found = readState()
  return found && pidAlive(found.supervisorPid) ? found : null
}

const noStack = (what) => {
  log('err', `No dev stack is running, so ${what} has nothing to talk to.`)
  log('err', 'Start one with `pnpm dev`.')
  return 1
}

// Resolve once the supervisor reports a start newer than `since` and the app
// answers. Restarting is the supervisor's job; this only waits for it.
const waitRestarted = async (tags, since, timeoutMs = 30_000) => {
  const deadline = Date.now() + timeoutMs
  const pending = new Set(tags)
  while (pending.size && Date.now() < deadline) {
    const current = readState()
    for (const tag of pending) {
      if ((current?.startedAt?.[tag] ?? 0) > (since[tag] ?? 0)) pending.delete(tag)
    }
    if (pending.size) await sleep(200)
  }
  if (pending.size) return [...pending]
  return waitHealthy(tags, Math.max(1000, deadline - Date.now()))
}

const buildCommand = async () => {
  const before = Object.fromEntries(APP_TAGS.map((tag) => [tag, mtimeOf(APPS[tag].bin)]))
  const running = liveState()
  const since = { ...running?.startedAt }

  const code = await cargoBuildInherit()
  if (code !== 0) {
    log('err', 'cargo build failed — nothing was restarted')
    return code
  }

  const rebuilt = APP_TAGS.filter((tag) => mtimeOf(APPS[tag].bin) !== before[tag])
  if (!rebuilt.length) {
    log('dev', 'Build is up to date; no restart needed')
    return 0
  }
  if (!running) {
    log('dev', `Built: ${rebuilt.join(', ')} (no dev stack running, so nothing was restarted)`)
    return 0
  }

  const stuck = await waitRestarted(rebuilt, since)
  if (stuck.length) {
    log('err', `Timed out waiting for: ${stuck.join(', ')} — check the \`pnpm dev\` output`)
    return 1
  }
  log('dev', `Serving the new binary: ${rebuilt.join(', ')}`)
  return 0
}

const signalCommand = async (signal, what) => {
  const running = liveState()
  if (!running) return noStack(what)
  const since = { ...running.startedAt }
  const tags = APP_TAGS.filter((tag) => tag in since)
  process.kill(running.supervisorPid, signal)
  const stuck = await waitRestarted(tags, since, 180_000)
  if (stuck.length) {
    log('err', `Timed out waiting for: ${stuck.join(', ')} — check the \`pnpm dev\` output`)
    return 1
  }
  log('dev', `${what} done: ${tags.join(', ')}`)
  return 0
}

const statusCommand = async () => {
  const running = liveState()
  if (!running) {
    log('dev', 'No dev stack is running. Start one with `pnpm dev`.')
    return 0
  }
  log('dev', `Supervisor pid ${running.supervisorPid}`)
  for (const tag of APP_TAGS) {
    const started = running.startedAt?.[tag]
    if (!started) {
      log('dev', `${tag}: not started`)
      continue
    }
    const healthy = await appHealthy(tag)
    const age = ((Date.now() - started) / 1000).toFixed(0)
    const stale = mtimeOf(APPS[tag].bin) > started
    log(
      'dev',
      `${tag}: ${healthy ? 'up' : 'NOT RESPONDING'}, started ${age}s ago` +
        (stale ? ' — binary is newer than the process, run `pnpm dev:build`' : ''),
    )
  }
  log('db', `postgres: 127.0.0.1:${running.dbPort} (container ${PG_CONTAINER})`)
  return 0
}

const frontend = (script) => ['--filter', '@samatech/frontend', 'run', script]
const buildWeb = () => {
  const result = sh('pnpm', frontend('build:dev'), { cwd: ROOT, env: webEnv, stdio: 'inherit' })
  if (result.status !== 0) fail('Frontend build failed')
}

const startWeb = async () => {
  if (!(await portFree(WEB_PORT))) fail(`Port ${WEB_PORT} (frontend) is already in use.`)
  buildWeb()
  return startProcess('web', 'pnpm', frontend('serve:dev'), webEnv)
}

// Tests repeatedly truncate users. Never point the reset helper at the app database.
const testPort = () => new Promise((resolve, reject) => {
  const server = net.createServer().once('error', reject)
  server.listen(0, '127.0.0.1', () => {
    const { port } = server.address()
    server.close(() => resolve(String(port)))
  })
})

async function apiTest() {
  const name = 'learn_test_' + randomUUID().replaceAll('-', '')
  checkPostgresPort()
  const secrets = Object.fromEntries([...signingKeys, ...testKeys].map(key => [key, randomSecret()]))
  const env = { ...dbEnv, ...secrets, DB_NAME: name, DATABASE_URL: localUrl, RUST_LOG: 'error' }
  const [apiPort, helperPort] = await Promise.all([testPort(), testPort()])
  const apiUrl = `http://127.0.0.1:${apiPort}`
  const helperUrl = `http://127.0.0.1:${helperPort}`
  db.sql(`CREATE DATABASE ${name}`)
  // Also clean up on Ctrl-C and early exits during startup.
  process.once('exit', () => {
    killChildren()
    db.sql(`DROP DATABASE ${name} WITH (FORCE)`)
  })
  if (!(await runMigrations(env))) fail('Test database migration failed')
  const api = startProcess('api', APPS.api.bin, [], {
    ...apiEnv, ...env, APP_API_HOST: '127.0.0.1', APP_API_PORT: apiPort,
    SENDGRID_API_KEY: 'dev', AZURE_TTS_SUBSCRIPTION_KEY: 'dev', APP_TTS_PROVIDER: 'azure',
    OPENAI_TTS_BASE_URL: undefined, VIENEU_TTS_BASE_URL: 'http://127.0.0.1:1',
  }, BACKEND)
  const helper = startProcess('helper', join(TARGET, 'api-test-helper'), [], {
    ...env, API_TEST_HELPER_HOST: '127.0.0.1', API_TEST_HELPER_PORT: helperPort,
  }, BACKEND)
  const deadline = Date.now() + 30_000
  while (!(await httpOk(apiUrl + '/api/healthz')) || await portFree(helperPort)) {
    if (Date.now() > deadline || api.exitCode !== null || helper.exitCode !== null)
      fail('Test servers failed to start')
    await sleep(100)
  }
  const args = ['run', '-r', './web/api-test', ...argv.filter(arg => arg !== '--api-test')]
  const suite = spawn('./web/api-test/node_modules/.bin/vitest', args, {
    cwd: ROOT, stdio: 'inherit', env: { ...env, API_URL: apiUrl, API_TEST_HELPER_URL: helperUrl },
  })
  suite.on('close', code => process.exit(code ?? 1))
}

// --- main --------------------------------------------------------------------
const main = async () => {
  if (DATABASE_URL !== localUrl && (opts.clean || opts.resetDb || has('--backup-db') || has('--restore-db')))
    fail('Database maintenance requires the managed Postgres container. Check DATABASE_URL.')
  if (has('--backup-db')) {
    checkPostgresPort()
    return db.backup()
  }
  if (has('--restore-db')) {
    const file = argv[argv.indexOf('--restore-db') + 1] ?? db.latest()
    await startPostgres()
    return db.restore(file)
  }
  if (has('--api-test')) return apiTest()
  if (has('--web-build')) return buildWeb()
  if (has('--web-only')) {
    const child = await startWeb()
    child.on('close', (code) => { process.exitCode = code ?? 1 })
    return
  }
  if (opts.stop) return stopPostgres()
  if (opts.build) return process.exit(await buildCommand())
  if (opts.restart) return process.exit(await signalCommand('SIGHUP', 'Restart'))
  if (opts.migrate) return process.exit(await signalCommand('SIGUSR2', 'Migrate'))
  if (opts.status) return process.exit(await statusCommand())

  if (opts.api && !(await portFree(API_PORT))) fail(`Port ${API_PORT} is already in use.`)
  checkedDocker('info')

  await startPostgres()

  log('dev', 'Building backend (cargo build)')
  const buildStart = Date.now()
  if (!(await cargoBuild())) fail('Backend build failed')
  log('dev', `Built in ${((Date.now() - buildStart) / 1000).toFixed(1)}s`)

  const fresh = DATABASE_URL === localUrl && db.prepare(opts.resetDb)
  log('db', 'Running migrations')
  if (!(await runMigrations())) fail('Database setup failed')

  // The tts_cache index is rebuildable from R2, so restore it when the database
  // is new (or on request). See docs/TTS.md.
  if (opts.restoreTts || (fresh && existsSync(configEnvPath))) {
    const restore = join(SCRIPT_DIR, 'tts/restore-cache.sh')
    if (existsSync(restore)) {
      log('dev', 'Rebuilding the TTS cache index from R2')
      const res = sh(restore, ['--all'], { cwd: ROOT, stdio: 'inherit' })
      if (res.status !== 0) log('err', 'TTS cache restore failed (non-fatal)')
    }
  }

  if (opts.api) {
    startApp('api')
    startWatching()
  }

  if (opts.web) await startWeb()

  const lines = [
    '',
    '=== learn dev stack (Ctrl-C to stop) ===',
    opts.api ? `learn-api:        http://127.0.0.1:${API_PORT}` : 'learn-api:        not started (--no-api)',
    `postgres:         127.0.0.1:${DB_PORT} (container ${PG_CONTAINER})`,
    opts.web
      ? `frontend:         http://127.0.0.1:${WEB_PORT}`
      : 'frontend:         not started (--no-web)',
    '',
    'Rust is never rebuilt automatically. After editing backend/ code:',
    '  pnpm dev:build      compile, then wait until the new binary is serving',
    '  pnpm dev:migrate    apply new db-app migrations, then restart',
    '========================================',
    '',
  ]
  process.stdout.write(lines.join('\n'))
}

main().catch((err) => fail(err?.stack ?? String(err)))
