const { test } = require("node:test")
const assert = require("node:assert/strict")
const { randomBytes } = require("node:crypto")
const verification = require("./verification")
const auth = require("./controllers/authController")
const middleware = require("./middlewares/authMiddleware")
const User = require("./models/User")

test("codes are purpose-bound, throttled and single-use", () => {
  const email = "reader@example.test"
  const code = verification.issue("register", email)
  assert.equal(verification.issue("register", email), null)
  assert.equal(verification.verify("reset", email, code), null)
  const proof = verification.verify("register", email, code)
  assert.ok(proof)
  assert.equal(verification.verify("register", email, code), null)
  assert.equal(verification.consume("reset", email, proof), false)
  assert.equal(verification.consume("register", email, proof), true)
  assert.equal(verification.consume("register", email, proof), false)
})

test("failed verification expires the code and admin verification never grants a reset", () => {
  const email = "manager@example.test"
  const code = verification.issue("admin", email)
  for (let i = 0; i < 5; i++) assert.equal(verification.verify("admin", email, "000000"), null)
  assert.equal(verification.verify("admin", email, code), null)
  assert.equal(verification.consume("reset", email, undefined), false)
})

test("registration and reset require proof and resetting revokes previous sessions", async t => {
  process.env.SESSION_SIGNING_KEY = randomBytes(48).toString("hex")
  let stored
  t.mock.method(User, "findOne", async () => stored)
  t.mock.method(User, "findById", () => ({ select: async () => stored }))
  t.mock.method(User.prototype, "save", async function () { stored = this })
  const call = async (handler, body) => {
    const res = {
      code: 200,
      status(code) { this.code = code; return this },
      json(value) { this.result = value }
    }
    await handler({ body }, res)
    await new Promise(resolve => setImmediate(resolve))
    return res
  }
  const email = "member@example.test"
  const form = { username: "member", email, password: "Temporary8!", dateOfBirth: "1994-12-02" }
  assert.equal((await call(auth.registerUser, form)).code, 400)
  const signup = await call(auth.verifyOtp, { email, otp: verification.issue("register", email) })
  const registered = await call(auth.registerUser, { ...form, proof: signup.result.proof })
  assert.ok(registered.result.token)
  const current = async () => {
    let valid = false
    await middleware({ headers: { authorization: "Bearer " + registered.result.token } },
      { sendStatus() {} }, () => { valid = true })
    return valid
  }
  assert.equal(await current(), true)
  const change = { email, newPassword: "Changed8!" }
  const reset = await call(auth.verifyResetOtp, { email, otp: verification.issue("reset", email) })
  assert.equal((await call(auth.resetPassword, change)).code, 400)
  change.proof = reset.result.proof
  assert.equal((await call(auth.resetPassword, change)).code, 200)
  assert.equal(await current(), false)
  assert.equal((await call(auth.resetPassword, change)).code, 400)
})
