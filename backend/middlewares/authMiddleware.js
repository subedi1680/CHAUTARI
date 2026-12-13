const jwt = require("jsonwebtoken")

const User = require("../models/User")

async function currentUser(identity) {
  if (!identity?.id || !Number.isInteger(identity.version)) return null
  const user = await User.findById(identity.id).select("sessionVersion isBanned banExpiresAt")
  return user && !user.isCurrentlyBanned() && identity.version === user.sessionVersion ? user : null
}

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ msg: "No token, authorization denied" })
  }

  const token = authHeader.split(" ")[1]

  try {
    const decoded = jwt.verify(token, process.env.SESSION_SIGNING_KEY, { algorithms: ["HS256"] })
    if (!(await currentUser(decoded.user))) return res.sendStatus(401)
    req.user = decoded.user
    next()
  } catch (err) {
    res.status(401).json({ msg: "Invalid token, authorization denied" })
  }
}

module.exports = authMiddleware
module.exports.currentUser = currentUser
