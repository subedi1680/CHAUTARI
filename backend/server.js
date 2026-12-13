// server.js

const express = require("express")
const mongoose = require("mongoose")
const dotenv = require("dotenv")
const cors = require("cors")
const http = require("http")
const { Server } = require("socket.io")
const jwt = require("jsonwebtoken")

if (process.env.NODE_ENV !== "production") dotenv.config()

// Require a new key instead of accepting an old JWT_SECRET from a checkout.
if (!process.env.SESSION_SIGNING_KEY || process.env.SESSION_SIGNING_KEY.length < 32)
  throw new Error("Set a fresh SESSION_SIGNING_KEY of at least 32 random characters")

// Connect to MongoDB first, before importing routes
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ Connected to MongoDB")
    startServer()
  })
  .catch((err) => console.error("❌ MongoDB connection error:", err))

function startServer() {
  // Import routes after MongoDB connection
  const authRoutes = require("./routes/authRoutes")
  const postRoutes = require("./routes/postRoutes")
  const userRoutes = require("./routes/userRoutes")
  const commentRoutes = require("./routes/commentRoutes")
  const replyRoutes = require("./routes/replyRoutes")
  const notificationRoutes = require("./routes/notificationRoutes")
  const adminRoutes = require("./routes/adminRoutes") // Add admin routes
  const reportRoutes = require("./routes/reportRoutes") // Add report routes
  const userManagementRoutes = require("./routes/userManagementRoutes")

  const app = express()
  const PORT = process.env.PORT || 5000
  const guest = process.env.PORTFOLIO_GUEST === "true"
  const origin = process.env.FRONTEND_URL || "http://localhost:5173"

  // Create HTTP server for socket.io
  const server = http.createServer(app)

  app.disable("x-powered-by")
  app.use((_req, res, next) => {
    res.set({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'", "Referrer-Policy": "no-referrer" })
    next()
  })

  // Set up Socket.io
  const io = new Server(server, {
    cors: {
      origin,
      methods: ["GET", "POST", "DELETE", "PUT"],
      credentials: true,
    },
    // Add these options for better performance
    transports: ["websocket", "polling"],
    pingTimeout: 30000,
    pingInterval: 25000,
    upgradeTimeout: 10000,
    maxHttpBufferSize: 8192,
    allowRequest: (_req, done) => done(null, !guest),
  })

  // Make io available globally
  global.io = io

  // Only the verified token may select a private notification room.
  io.use(async (socket, next) => {
    if (guest) return next(new Error("Unavailable in guest mode"))
    const token = socket.handshake.auth?.token
    if (!token) return next() // public feed only
    try {
      const identity = jwt.verify(token, process.env.SESSION_SIGNING_KEY, { algorithms: ["HS256"] })
      if (identity.admin?.id && await require("./models/Admin").exists({ _id: identity.admin.id, active: true })) {
        socket.data.admin = true
      } else if (await require("./middlewares/authMiddleware").currentUser(identity.user)) {
        socket.data.userId = identity.user.id
      } else throw new Error()
      if (!identity.exp) throw new Error()
      socket.data.expires = identity.exp * 1000
      next()
    } catch {
      next(new Error("Invalid session"))
    }
  })
  io.on("connection", socket => {
    if (socket.data.expires) {
      const timer = setTimeout(() => socket.disconnect(true), Math.max(0, socket.data.expires - Date.now()))
      socket.once("disconnect", () => clearTimeout(timer))
    }
    if (socket.data.admin) socket.join("admins")
    if (socket.data.userId) {
      socket.join(socket.data.userId)
      socket.emit("socketConnected", { userId: socket.data.userId, socketId: socket.id })
    }
  })

  // Middlewares
  app.use(
    cors({
      origin,
      credentials: true,
    }),
  )
  app.use(express.json({ limit: guest ? "8kb" : "50mb" }))
  app.use(express.urlencoded({ extended: true, limit: guest ? "8kb" : "50mb" }))
  if (guest) require("./guest").install(app)
  app.use("/api/auth", (req, res, next) => {
    if (req.method === "POST" && (!req.body || typeof req.body !== "object" || Array.isArray(req.body))) return res.sendStatus(400)
    next()
  })

  // Make io available to routes
  app.use((req, res, next) => {
    req.io = io
    next()
  })

  app.get("/api/health", (_req, res) => {
    const ready = mongoose.connection.readyState === 1
    res.status(ready ? 200 : 503).json({ ready })
  })

  // API Routes
  app.use("/api/auth", authRoutes)
  app.use("/api/posts", postRoutes)
  app.use("/api/users", userRoutes)
  app.use("/api", commentRoutes)
  app.use("/api", replyRoutes)
  app.use("/api/notifications", notificationRoutes)
  app.use("/api/admin", adminRoutes) // Add admin routes
  app.use("/api/reports", reportRoutes) // Register report routes
  app.use("/api/admin/users", userManagementRoutes)

  // Start server
  server.listen(PORT, process.env.BIND_HOST || "0.0.0.0", () => console.log(`✅ Server running on http://localhost:${PORT}`))
}
