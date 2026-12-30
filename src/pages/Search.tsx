import Loader from '../components/Loader'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { parseQuery, searchPeople, searchPosts, searchPostsByTag, searchTags, type PersonLite, type PostRow, type TagCount } from '../lib/supabase'
import PostCard from '../components/PostCard'
import PeopleList from '../components/PeopleList'
import LoginPrompt from '../components/LoginPrompt'
import { useMeta } from '../lib/useMeta'

type Tab = 'posts' | 'people' | 'tags'

// Halaman hasil cari: /search?q=...  Kata biasa -> 3 tab (Postingan, Orang, Tag). #tag / @nama -> langsung hasilnya.
export default function Search() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const raw = (params.get('q') ?? '').trim()
  const q = useMemo(() => parseQuery(raw), [raw])
  useMeta({ title: raw ? `Cari "${raw}" — Lingkar` : 'Cari — Lingkar', path: '/search', noindex: true }) // hasil cari jangan masuk Google

  const [posts, setPosts] = useState<PostRow[]>([])
  const [people, setPeople] = useState<PersonLite[]>([])
  const [tags, setTags] = useState<TagCount[]>([])
  const [tab, setTab] = useState<Tab>('posts')
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [prompt, setPrompt] = useState('')

  const load = useCallback(
    async (quiet = false) => {
      if (q.kind === 'empty' || q.kind === 'short') {
        setPosts([]); setPeople([]); setTags([]); setErr(''); setLoading(false)
        return
      }
      if (!quiet) setLoading(true)
      try {
        const [p, pe, t] = await Promise.all([
          q.kind === 'user' ? [] : q.kind === 'tag' ? searchPostsByTag(q.term) : searchPosts(q.term),
          q.kind === 'tag' ? [] : searchPeople(q.term),
          q.kind === 'text' ? searchTags(q.term) : [],
        ])
        setPosts(p); setPeople(pe); setTags(t); setErr('')
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Pencarian gagal')
      }
      setLoading(false)
    },
    [q],
  )
  useEffect(() => {
    setTab('posts')
    load()
  }, [load])

  const active: Tab = q.kind === 'user' ? 'people' : q.kind === 'tag' ? 'posts' : tab
  const anything = posts.length + people.length + tags.length > 0

  return (
    <>
      <h1 className="sr-only">Hasil pencarian</h1>
      {(q.kind === 'empty') && <p className="center muted">Ketik kata, kalimat, <b>@nama</b>, atau <b>#tag</b> di kotak cari.</p>}
      {q.kind === 'short' && <p className="center muted">Ketik minimal 2 huruf.</p>}
      {q.kind === 'tag' && <h2 className="search-title">#{q.term}</h2>}
      {q.kind === 'user' && <h2 className="search-title">Orang: @{q.term}</h2>}

      {q.kind === 'text' && (
        <div className="tabs" role="tablist">
          <button role="tab" className={`tab${active === 'posts' ? ' on' : ''}`} onClick={() => setTab('posts')}>Postingan <b>{posts.length}</b></button>
          <button role="tab" className={`tab${active === 'people' ? ' on' : ''}`} onClick={() => setTab('people')}>Orang <b>{people.length}</b></button>
          <button role="tab" className={`tab${active === 'tags' ? ' on' : ''}`} onClick={() => setTab('tags')}>Tag <b>{tags.length}</b></button>
        </div>
      )}

      {err && <p className="err">{err}</p>}
      {loading && <Loader label="Mencari..." />}

      {!loading && (q.kind === 'text' || q.kind === 'tag' || q.kind === 'user') && !anything && !err && (
        <p className="center muted">Tidak ada hasil untuk “{raw}”.</p>
      )}

      {!loading && active === 'posts' && posts.map((p) => (
        <PostCard key={p.id} post={p} meId={user?.id ?? null} onChanged={() => load(true)} onError={setErr} onNeedLogin={setPrompt} />
      ))}

      {!loading && active === 'people' && people.length > 0 && (
        <PeopleList people={people} empty="" onNeedLogin={setPrompt} onError={setErr} />
      )}

      {!loading && active === 'tags' && tags.length > 0 && (
        <div className="card tag-list">
          {tags.map((t) => (
            <Link key={t.tag} className="tag-chip" to={`/search?q=${encodeURIComponent('#' + t.tag)}`}>
              #{t.tag} <span>{t.count}</span>
            </Link>
          ))}
        </div>
      )}

      {prompt && <LoginPrompt action={prompt} onClose={() => setPrompt('')} />}
    </>
  )
}