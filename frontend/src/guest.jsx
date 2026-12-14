import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import 'bootstrap-icons/font/bootstrap-icons.css'
import './guest.css'

const key = 'chautari-guest'
async function api(path, options = {}) {
  const token = sessionStorage.getItem(key)
  const response = await fetch('/api/' + path, {
    ...options, headers: {
      ...(token ? {Authorization:'Bearer '+token} : {}),
      ...(options.body ? {'Content-Type':'application/json'} : {})
    }
  })
  if (response.status === 401) sessionStorage.removeItem(key)
  if (!response.ok) throw new Error('The discussion couldn’t load. Please retry.')
  return response.json()
}
const icon = name => <i className={'bi bi-' + name} aria-hidden="true" />
const topics = {
  'All discussions': 'collection',
  'Travel & Places':'compass',
  'Technology':'braces',
  'Community Discussions':'people',
  'Arts & Culture':'palette'
}
export default function Feed() {
  const [posts,setPosts] = useState([])
  const [topic,setTopic] = useState('All discussions')
  const [query,setQuery] = useState('')
  const [error,setError] = useState('')
  const [loading,setLoading] = useState(true)
  const [waking,setWaking] = useState(false)
  const [busy,setBusy] = useState(false)
  const [expanded,setExpanded] = useState('')
  const [comments,setComments] = useState({})
  const [reactions,setReactions] = useState({})
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      const list = await api('posts', { signal })
      setPosts(list)
      if (sessionStorage.getItem(key)) {
        try { setReactions(await api('reactions', { signal })) }
        catch (err) { if(sessionStorage.getItem(key)) throw err }
      }
    }
    const notice = setTimeout(() => setWaking(true), 2500)
    const timeout = setTimeout(() => controller.abort(), 75000)
    function clearTimers() {
      clearTimeout(notice)
      clearTimeout(timeout)
    }
    load().catch(() => setError('The feed hasn’t loaded. Please try again in a moment.'))
      .finally(() => { clearTimers(); setLoading(false) })
    return () => { clearTimers(); controller.abort() }
  },[])
  async function toggle(id) {
    setError('')
    if (expanded===id) { setExpanded(''); return }
    setExpanded(id)
    if (!comments[id]) {
      try {
        const data = await api('posts/'+id+'/comments')
        setComments(old=>({...old,[id]:data}))
      } catch(err) { setError(err.message);setExpanded('') }
    }
  }
  async function react(id, type) {
    if(busy) return
    setBusy(true)
    setError('')
    try {
      if (!sessionStorage.getItem(key)) {
        const {token} = await api('auth/guest',{method:'POST'})
        sessionStorage.setItem(key,token)
      }
      const reaction = type === reactions[id] ? null : type
      await api('reactions/'+id,{method:'PUT',body:JSON.stringify({reaction})})
      setReactions(old=>({...old,[id]:reaction}))
    } catch {
      if (!sessionStorage.getItem(key)) setReactions({})
      setError('Couldn’t save your reaction. Please try again.')
    } finally { setBusy(false) }
  }
  const filtered = posts.filter(post =>
    (topic==='All discussions'||post.category===topic) &&
    [post.title,post.content,post.user.username,post.category].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  function clear() {setQuery('');setTopic('All discussions')}
  return <>
    <header><nav><a href="/" className="logo">{icon('tree-fill')}CHAUTARI</a>
      <label>{icon('search')}<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search discussions" aria-label="Search discussions"/></label>
      <span>{icon('person-circle')} Guest</span></nav></header>
    <main>
      <section className="welcome">
        <h1>Under the chautari</h1>
        <p>A place to pause, read and share a reaction.</p>
      </section>
      <div className="layout">
        <aside><h2>Topics</h2>
          <div className="topics">{Object.entries(topics).map(([name,glyph]) =>
            <button aria-pressed={topic===name} key={name} onClick={()=>setTopic(name)}>{icon(glyph)}{name==='Community Discussions'?'Community':name}</button>
          )}</div>
          <p>Explore fictional discussions as a guest. Your reactions are private and temporary.</p>
        </aside>
        <section>
          <div className="heading"><h2>{topic}</h2><span role="status">{!loading && filtered.length+' posts'}</span></div>
          {error && <p role="alert">{error} <button onClick={()=>location.reload()}>Retry</button></p>}
          {loading && <div className="notice startup" role="status" aria-atomic="true">
            <strong>Opening the feed…</strong>
            {waking && <span>The free demo server may be waking up. Discussions will appear here automatically, usually within a minute.</span>}
          </div>}
          {!loading && !filtered.length && !error && <div className="notice">No discussions found. <button onClick={clear}>Show all discussions</button></div>}
          {filtered.map(post=>{
            const id=post._id || post.id
            return <article key={id}>
              <div className="author"><span className="avatar">{post.user.username[0]}</span>{post.user.username}
                <button className="category" onClick={()=>setTopic(post.category)}>{post.category}</button></div>
              <h3>{post.title}</h3>
              <p>{post.content}</p>
              <div className="actions">
                {['like','dislike'].map(type =>
                  <button key={type} disabled={busy || loading} aria-pressed={reactions[id]===type} onClick={()=>react(id,type)}>
                    {icon(type==='like'?'hand-thumbs-up':'hand-thumbs-down')}{type==='like'?'Like':'Dislike'}
                  </button>)}
                <button aria-expanded={expanded===id} onClick={()=>toggle(id)}>{icon('chat-left')}{expanded===id?'Hide replies':post.commentCount===1?'1 reply':post.commentCount+' replies'}</button>
              </div>
              {expanded===id && <div className="replies">{comments[id] ? comments[id].map(c=>
                <div key={c._id}><strong>{c.user.username}</strong><p>{c.content}</p></div>) : 'Loading replies…'}</div>}
            </article>
          })}
        </section>
      </div>
    </main>
  </>
}
createRoot(document.getElementById('root')).render(<Feed />)
