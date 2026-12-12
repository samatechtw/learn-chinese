// Run PostgreSQL tools from the container so their version matches the server.
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
  closeSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readdirSync,
  renameSync,
  rmSync,
} from 'node:fs'
import { join } from 'node:path'

export const PG_IMAGE = 'postgres:19.0-trixie'

export function postgres(container, database, directory) {
  if (
    !/^[a-zA-Z_][a-zA-Z_0-9]{0,62}$/.test(database) ||
    /^(postgres|template[01])$/.test(database)
  )
    throw new Error('Invalid app database name')

  const run = (args, stdin = 'ignore', stdout = 'pipe') =>
    execFileSync('docker', ['exec', '-i', container, ...args], {
      stdio: [stdin, stdout, 'inherit'],
      encoding: 'utf8',
    })
  const sql = (query) =>
    run([
      'psql',
      '-XAt',
      '-U',
      'postgres',
      '-d',
      'postgres',
      '-v',
      'ON_ERROR_STOP=1',
      '-c',
      query,
    ]).trim()
  const exists = () =>
    sql(`SELECT 1 FROM pg_database WHERE datname = '${database}'`) === '1'

  function backup() {
    mkdirSync(directory, { recursive: true, mode: 0o700 })
    const stamp = new Date().toISOString().replaceAll(':', '-')
    const file = join(directory, `${stamp}-${randomUUID().slice(0, 8)}.dump`)
    const tmp = file + '.partial'
    const fd = openSync(tmp, 'wx', 0o600)
    try {
      try {
        run(['pg_dump', '-U', 'postgres', '-Fc', database], 'ignore', fd)
        fsyncSync(fd)
      } finally {
        closeSync(fd)
      }
      // Read the data blocks too, not just the archive header.
      readDump(tmp, ['--file=/dev/null'])
      renameSync(tmp, file)
      console.log(`[db] Saved ${file}`)
      return file
    } finally {
      rmSync(tmp, { force: true })
    }
  }

  function readDump(file, args) {
    const fd = openSync(file, 'r')
    try {
      run(['pg_restore', '-U', 'postgres', '--exit-on-error', ...args], fd)
    } finally {
      closeSync(fd)
    }
  }

  function latest() {
    let files
    try {
      files = readdirSync(directory)
    } catch (error) {
      if (error.code === 'ENOENT') return
      throw error
    }
    const name = files
      .filter((file) => file.endsWith('.dump'))
      .sort()
      .at(-1)
    return name && join(directory, name)
  }

  function requireIdle() {
    if (sql(`SELECT 1 FROM pg_stat_activity WHERE datname = '${database}' LIMIT 1`))
      throw new Error(`Stop the API and disconnect from ${database} before replacing it.`)
  }

  function beforeClean() {
    const extra = sql(`SELECT datname FROM pg_database
      WHERE NOT datistemplate AND datname NOT IN ('postgres', '${database}')`)
    if (extra)
      throw new Error(`Refusing to remove a volume containing other databases: ${extra}`)
    requireIdle()
    if (exists()) backup()
  }

  // Return true when migrations will create an empty database.
  function prepare(reset) {
    if (exists()) {
      if (!reset) return false
      requireIdle()
      backup()
      sql(`DROP DATABASE "${database}"`)
      return true
    }
    const file = !reset && latest()
    if (!file) return true
    restore(file)
    return false
  }

  function restore(file) {
    if (!file) throw new Error(`No backups found in ${directory}`)
    requireIdle()
    const id = randomUUID().replaceAll('-', '')
    const staged = 'learn_restore_' + id
    const previous = 'learn_previous_' + id
    sql(`CREATE DATABASE ${staged} TEMPLATE template0`)
    try {
      readDump(file, ['--single-transaction', '--dbname', staged])
      // Swap only after a complete restore. PostgreSQL refuses to rename a busy database.
      if (exists()) {
        backup()
        sql(`BEGIN;
          ALTER DATABASE "${database}" RENAME TO ${previous};
          ALTER DATABASE ${staged} RENAME TO "${database}";
          COMMIT`)
        sql(`DROP DATABASE ${previous}`)
      } else {
        sql(`ALTER DATABASE ${staged} RENAME TO "${database}"`)
      }
      console.log(`[db] Restored ${database} from ${file}`)
    } catch (error) {
      sql(`DROP DATABASE IF EXISTS ${staged}`)
      throw error
    }
  }

  return { backup, latest, beforeClean, prepare, restore, sql }
}
