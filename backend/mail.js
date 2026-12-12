const nodemailer = require("nodemailer")

module.exports = function createTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_SERVICE, EMAIL_USER, EMAIL_PASSWORD } = process.env
  const user = SMTP_USER || EMAIL_USER
  const pass = SMTP_PASS || EMAIL_PASSWORD
  if (!user || !pass) return null

  const port = Number(SMTP_PORT || 587)
  const settings = SMTP_HOST
    ? { host: SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465 }
    : { service: EMAIL_SERVICE || "gmail" }
  return nodemailer.createTransport({ ...settings, auth: { user, pass } })
}
