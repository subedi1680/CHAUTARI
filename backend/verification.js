const { randomInt, randomBytes, timingSafeEqual } = require("node:crypto")

// Single-process store. A restart cancels all pending verifications.
const entries = new Map()
const cooldown = new Map()
const keyFor = (purpose, email) => purpose + ":" + email

function validEmail(value) {
  return typeof value === "string" && value.length <= 254 &&
    /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value)
}

function issue(purpose, email) {
  const key = keyFor(purpose, email)
  const now = Date.now()
  if (cooldown.get(key) > now || entries.size >= 2000 || cooldown.size >= 2000) return null
  cooldown.set(key, now + 60000)
  const code = randomInt(100000, 1000000).toString()
  entries.set(key, { code, attempts: 5, expires: now + 300000 })
  return code
}

function verify(purpose, email, code) {
  const key = keyFor(purpose, email)
  const entry = entries.get(key)
  if (!entry?.code || entry.expires <= Date.now()) return null
  if (typeof code !== "string" || !/^\d{6}$/.test(code) ||
      !timingSafeEqual(Buffer.from(entry.code), Buffer.from(code))) {
    if (--entry.attempts === 0) entries.delete(key)
    return null
  }
  entries.delete(key)
  if (purpose === "admin") return true
  const proof = randomBytes(32).toString("hex")
  entries.set(key, { proof, expires: Date.now() + 600000 })
  return proof
}

function consume(purpose, email, proof) {
  const key = keyFor(purpose, email)
  const entry = entries.get(key)
  if (!entry?.proof || entry.expires <= Date.now() ||
      typeof proof !== "string" || !/^[a-f0-9]{64}$/.test(proof) ||
      !timingSafeEqual(Buffer.from(entry.proof), Buffer.from(proof))) return false
  entries.delete(key)
  return true
}

setInterval(() => {
  const now = Date.now()
  for (const [key, value] of entries) if (value.expires <= now) entries.delete(key)
  for (const [key, expires] of cooldown) if (expires <= now) cooldown.delete(key)
}, 60000).unref()

module.exports = { validEmail, issue, verify, consume }
