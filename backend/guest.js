const mongoose = require('mongoose')
const jwt = require('jsonwebtoken')
const { randomBytes } = require('node:crypto')
const User = require('./models/User')
const Post = require('./models/Post')
const Comment = require('./models/Comment')

const local = `mongodb://127.0.0.1:${process.env.GUEST_DB_PORT || '27019'}/chautari_guest`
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
  const schema = new mongoose.Schema({
    guest: String, post: String, reaction: { type:String, enum:['like','dislike'] },
    expires: { type:Date, expires:0 }
  })
  schema.index({guest:1,post:1},{unique:true})
  const Reaction = mongoose.model('GuestReaction', schema)
  let remaining = 60
  setInterval(() => { remaining = 60 }, 60000).unref()
  app.post('/api/auth/guest', (_req, res) => {
    if (remaining <= 0) return res.status(429).set('Retry-After', '60').json({msg:'Try again in a minute.'})
    remaining--
    const user = { id: randomBytes(16).toString('hex'), username:'Guest' }
    const token = jwt.sign({ user }, process.env.SESSION_SIGNING_KEY, { expiresIn:'1h', audience:'chautari-guest' })
    res.json({ token, user })
  })
  app.use((req,res,next) => {
    if (req.method === 'GET' && /^\/api\/(health|posts|posts\/[0-9a-f]{24}(\/comments)?)$/.test(req.path)) return next()
    try {
      const auth = req.get('authorization')
      if (!auth?.startsWith('Bearer ')) return res.sendStatus(401)
      const decoded = jwt.verify(auth.slice(7), process.env.SESSION_SIGNING_KEY, {algorithms:['HS256'],audience:'chautari-guest'})
      req.guest = decoded.user.id
      req.expires = new Date(decoded.exp * 1000)
      next()
    } catch { res.sendStatus(401) }
  })
  app.get('/api/reactions', async (req,res) => {
    try {
      const data = await Reaction.find({guest:req.guest})
      res.json(Object.fromEntries(data.map(r=>[r.post,r.reaction])))
    } catch { res.sendStatus(503) }
  })
  app.put('/api/reactions/:post', async (req,res) => {
    const post = req.params.post
    const reaction = req.body?.reaction
    if (!/^[0-9a-f]{24}$/.test(post) || !['like','dislike',null].includes(reaction)) return res.sendStatus(400)
    try {
      if (!await Post.exists({_id:post,status:'approved'})) return res.sendStatus(404)
      const filter = {guest:req.guest,post}
      if (reaction === null) await Reaction.deleteOne(filter)
      else await Reaction.updateOne(filter,{$set:{ reaction, expires:req.expires }},{upsert:true})
      res.json({ reaction })
    } catch { res.sendStatus(503) }
  })
  app.use((req,res,next) => {
    if (req.method === 'GET' && /^\/api\/(health|posts|posts\/[0-9a-f]{24}(\/comments)?)$/.test(req.path)) return next()
    res.status(403).json({msg:'Guests can read discussions and react privately.'})
  })
}

module.exports = { seed, install }
