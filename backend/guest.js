const mongoose = require('mongoose')
const jwt = require('jsonwebtoken')
const { randomBytes } = require('node:crypto')
const User = require('./models/User')
const Post = require('./models/Post')
const Comment = require('./models/Comment')

const local = 'mongodb://127.0.0.1:27019/chautari_guest'
const threads = [
  ['Travel & Places', 'Where do you watch the sunrise in Pokhara?', 'I’m planning an early walk this weekend. Which viewpoint would you recommend?', 'Sarangkot on a clear morning. Bring a warm layer!'],
  ['Technology', 'What did you build while learning React?', 'I started with a reading list and added a search box as it grew. What was your first project?', 'A little timetable for our class. It was a good way to learn how filters work.'],
  ['Community Discussions', 'A book swap by the lake', 'What would you bring to a community book swap? I have some short stories to share.', 'I could bring a field guide to the birds of Nepal.'],
  ['Arts & Culture', 'Sketching the old city', 'I’m collecting ideas for a weekend sketch walk. Which details should we look for?', 'The wooden windows and carved doorways in the bazaar.']
]

async function seed(uri) {
  if (uri !== local) throw new Error('Only local guest data is allowed')
  await mongoose.connect(uri)
  const users = await User.create(['Guest', 'Maya', 'Asha', 'Hari'].map(username => ({
    username, email: username.toLowerCase() + '@example.com',
    password: randomBytes(32).toString('hex'), dateOfBirth: new Date('1995-01-01'),
    categories: threads.map(thread => thread[0]), categorySetupCompleted: true
  })))
  for (const [i, [category, title, content, reply]] of threads.entries()) {
    const post = await Post.create({ category, title, content, user: users[1 + i % 3]._id, status: 'approved' })
    const comment = await Comment.create({ post: post._id, user: users[1 + (i + 1) % 3]._id, content: reply })
    post.comments.push(comment._id)
    await post.save()
  }
  await mongoose.disconnect()
}

function install(app) {
  if (process.env.MONGO_URI !== local) throw new Error('Guest mode requires a temporary database')
  app.post('/api/auth/guest', async (_req, res) => {
    try {
      const guest = await User.findOne({ username: 'Guest' })
      const user = { id: guest.id, username: guest.username, categorySetupCompleted: true }
      const token = jwt.sign({ user }, process.env.JWT_SECRET, { expiresIn: '1h' })
      res.set('Cache-Control', 'no-store').json({ token, user })
    } catch { res.sendStatus(503) }
  })
  app.use((req, res, next) => {
    if (req.method === 'GET' && /^\/api\/(health|posts|users\/profile|users\/activity|comments|replies|notifications)(\/|$)/.test(req.path)) return next()
    if (req.method === 'POST' && /^\/api\/posts\/[0-9a-f]{24}\/(like|dislike)$/.test(req.path)) return next()
    res.status(403).json({ msg: 'Guests can read discussions and react to posts.' })
  })
}

module.exports = { seed, install }
