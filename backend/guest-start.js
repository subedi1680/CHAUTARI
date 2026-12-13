// Only the portfolio container uses this entrypoint. No external database or email provider.
const { spawn } = require('node:child_process')
const { mkdtempSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { randomBytes } = require('node:crypto')
const mongoose = require('mongoose')

const port = process.env.GUEST_DB_PORT || '27019'
if (!/^[0-9]{4,5}$/.test(port) || Number(port) > 65535) throw new Error('Invalid database port')
const store = mkdtempSync(join(tmpdir(), 'guest-'))
const db = spawn(process.env.MONGOD_BIN || 'mongod', [
  '--dbpath', store, '--bind_ip', '127.0.0.1', '--port', port,
  '--wiredTigerCacheSizeGB', '0.25', '--quiet', '--logpath', join(store, 'mongo.log')
], { stdio: 'inherit' })
db.once('exit', code => process.exit(code || 1))
const uri = `mongodb://127.0.0.1:${port}/chautari_guest`
async function launch() {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 45000 })
  await mongoose.disconnect()
  await require('./guest').seed(uri)
  const api = spawn(process.execPath, ['server.js'], {
    stdio: 'inherit',
    env: {
      ...process.env, NODE_ENV: 'production', PORTFOLIO_GUEST: 'true',
      MONGO_URI: uri, SESSION_SIGNING_KEY: randomBytes(48).toString('hex'),

      FRONTEND_URL: process.env.FRONTEND_URL || 'https://chautarii.vercel.app'
    }
  })
  api.once('exit', () => db.kill())
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.on(signal, () => { api.kill(); db.kill() })
  }
}
launch().catch(error => { console.error(error.message); db.kill() })
