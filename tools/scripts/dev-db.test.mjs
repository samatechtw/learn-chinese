// Run with node --test tools/scripts/dev-db.test.mjs in the local Docker context.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { PG_IMAGE, postgres } from './dev-db.mjs'

test('database recovery preserves rows across clears and failed restores', (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'learn-db-'))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  const docker = (...args) =>
    execFileSync('docker', args, { encoding: 'utf8', timeout: 30000 }).trim()
  const id = docker(
    'run',
    '--rm',
    '-d',
    '--network',
    'none',
    '--tmpfs',
    '/var/lib/postgresql',
    '-e',
    'POSTGRES_PASSWORD=test',
    PG_IMAGE,
  )
  t.after(() => docker('rm', '-f', id))
  docker(
    'exec',
    id,
    'sh',
    '-c',
    'until pg_isready -h 127.0.0.1 -U postgres; do sleep 0.2; done',
  )
  const db = postgres(id, 'app', directory)
  const query = (sql) =>
    docker('exec', id, 'psql', '-U', 'postgres', '-d', 'app', '-Atc', sql)
  assert.equal(db.prepare(false), true)
  db.sql('CREATE DATABASE app')
  query("CREATE TABLE users (name text); INSERT INTO users VALUES ('保留')")
  db.beforeClean()
  const file = db.latest()
  assert.equal(statSync(file).mode & 0o777, 0o600)
  db.sql('DROP DATABASE app')
  assert.equal(db.prepare(false), false)
  assert.equal(query('SELECT name FROM users'), '保留')

  query("UPDATE users SET name = 'changed'")
  assert.equal(db.prepare(false), false)
  const broken = join(directory, 'broken.dump')
  writeFileSync(broken, 'broken')
  assert.throws(() => db.restore(broken))
  assert.equal(query('SELECT name FROM users'), 'changed')
  db.restore(file)
  assert.equal(query('SELECT name FROM users'), '保留')
  db.sql('CREATE DATABASE extra')
  assert.throws(() => db.beforeClean(), /other databases/)
  assert.equal(db.prepare(true), true)
  assert.equal(db.sql("SELECT 1 FROM pg_database WHERE datname = 'app'"), '')
})
