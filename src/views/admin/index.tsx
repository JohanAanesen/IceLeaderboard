import { FormEvent, useEffect, useState } from 'react'
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import WindowBox from '../../components/WindowBox'
import { auth, db, googleProvider } from '../../firebase'
import { Score, formatTime, parseTime, useScores } from '../../hooks/useScores'
import '../ice/leaderboard80s.css'

// One-time import of the old hardcoded leaderboard.
const SEED: Array<[string, number]> = [
  ['Christian', 4.84],
  ['Robin', 4.91],
  ['Slinning', 6.66],
  ['André', 6.58],
  ['Jaran', 6.96],
  ['Bendik', 7.28],
  ['Johan', 7.95],
  ['Marius', 9.91],
  ['Jonathan', 13.51],
  ['Anndrea', 20.45],
  ['Ida', 22.79],
]

type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'denied'; user: User }
  | { status: 'admin'; user: User }

function useAdminAuth(): AuthState {
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      // guests are signed in anonymously by the public submit form - not admins
      if (!user || user.isAnonymous) return setState({ status: 'signedOut' })
      setState({ status: 'loading' })
      try {
        const snap = await getDoc(doc(db, 'admins', user.uid))
        setState(snap.exists() ? { status: 'admin', user } : { status: 'denied', user })
      } catch {
        setState({ status: 'denied', user })
      }
    })
  }, [])

  return state
}

function ScoreRow({ score, rank }: { score: Score; rank: number }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(score.name)
  const [time, setTime] = useState(formatTime(score.time))
  const [error, setError] = useState<string | null>(null)

  async function save() {
    const t = parseTime(time)
    if (!name.trim() || !isFinite(t) || t <= 0) return setError('Invalid name/time')
    try {
      await updateDoc(doc(db, 'scores', score.id), { name: name.trim(), time: t })
      setEditing(false)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function remove() {
    if (!confirm(`Delete ${score.name}?`)) return
    try {
      await deleteDoc(doc(db, 'scores', score.id))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <li className='flex items-center gap-2'>
      <span className='w-8'>{rank}.</span>
      {editing ? (
        <>
          <input className='flex-1 text-black px-1' value={name} onChange={(e) => setName(e.target.value)} />
          <input className='w-24 text-black px-1' value={time} onChange={(e) => setTime(e.target.value)} />
          <button className='btn' onClick={save}>Save</button>
          <button className='btn' onClick={() => setEditing(false)}>Cancel</button>
        </>
      ) : (
        <>
          <span className='flex-1'>{score.name}</span>
          <span className='w-24'>{formatTime(score.time)}</span>
          <button className='btn' onClick={() => setEditing(true)}>Edit</button>
          <button className='btn' onClick={remove}>Delete</button>
        </>
      )}
      {error && <span className='text-red-400'>{error}</span>}
    </li>
  )
}

interface Submission {
  id: string
  name: string
  time: number
}

function PendingSubmissions() {
  const [items, setItems] = useState<Submission[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const q = query(collection(db, 'submissions'), orderBy('createdAt', 'asc'))
    return onSnapshot(
      q,
      (snap) =>
        setItems(snap.docs.map((d) => ({ id: d.id, name: d.data().name, time: d.data().time }))),
      (err) => setError(err.message),
    )
  }, [])

  async function approve(s: Submission) {
    try {
      // atomically publish to the board and remove from the queue
      const batch = writeBatch(db)
      batch.set(doc(collection(db, 'scores')), {
        name: s.name,
        time: s.time,
        createdAt: serverTimestamp(),
      })
      batch.delete(doc(db, 'submissions', s.id))
      await batch.commit()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function reject(s: Submission) {
    try {
      await deleteDoc(doc(db, 'submissions', s.id))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function rejectAll() {
    if (!confirm(`Reject all ${items.length} pending submissions?`)) return
    try {
      const batch = writeBatch(db)
      items.slice(0, 500).forEach((s) => batch.delete(doc(db, 'submissions', s.id)))
      await batch.commit()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div className='mb-6'>
      <div className='flex items-center justify-between mb-2'>
        <h3>Pending submissions ({items.length})</h3>
        {items.length > 1 && <button className='btn' onClick={rejectAll}>Reject all</button>}
      </div>
      {error && <p className='text-red-400 mb-2'>{error}</p>}
      {items.length === 0 ? (
        <p className='opacity-70'>Nothing waiting for approval.</p>
      ) : (
        <ul className='leaderboard-list orbitron-font'>
          {items.map((s) => (
            <li key={s.id} className='flex items-center gap-2'>
              <span className='flex-1'>{s.name}</span>
              <span className='w-24'>{formatTime(s.time)}</span>
              <button className='btn' onClick={() => approve(s)}>Approve</button>
              <button className='btn' onClick={() => reject(s)}>Reject</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function AdminPanel({ user }: { user: User }) {
  const { scores, loading, error: loadError } = useScores()
  const [name, setName] = useState('')
  const [time, setTime] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function add(e: FormEvent) {
    e.preventDefault()
    const t = parseTime(time)
    if (!name.trim() || !isFinite(t) || t <= 0) return setError('Enter a name and a positive time')
    try {
      await addDoc(collection(db, 'scores'), {
        name: name.trim(),
        time: t,
        createdAt: serverTimestamp(),
      })
      setName('')
      setTime('')
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function seed() {
    if (!confirm('Import the original 11 entries? Only do this once.')) return
    const batch = writeBatch(db)
    SEED.forEach(([n, t]) =>
      batch.set(doc(collection(db, 'scores')), { name: n, time: t, createdAt: serverTimestamp() }),
    )
    try {
      await batch.commit()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <>
      <div className='flex items-center justify-between mb-4'>
        <span>Signed in as {user.email}</span>
        <button className='btn' onClick={() => signOut(auth)}>Sign out</button>
      </div>

      <PendingSubmissions />

      <form onSubmit={add} className='flex gap-2 mb-4'>
        <input
          className='flex-1 text-black px-1'
          placeholder='Name'
          maxLength={30}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className='w-28 text-black px-1'
          placeholder='Time (4,84)'
          inputMode='decimal'
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />
        <button className='btn' type='submit'>Add</button>
      </form>
      {error && <p className='text-red-400 mb-2'>{error}</p>}
      {loadError && <p className='text-red-400 mb-2'>{loadError}</p>}

      {loading ? (
        <p>Loading…</p>
      ) : scores.length === 0 ? (
        <button className='btn' onClick={seed}>Import original scores</button>
      ) : (
        <ul className='leaderboard-list orbitron-font'>
          {scores.map((s, i) => (
            <ScoreRow key={s.id} score={s} rank={i + 1} />
          ))}
        </ul>
      )}
    </>
  )
}

export function Admin() {
  const state = useAdminAuth()

  return (
    <div className='p-4 max-w-3xl mx-auto'>
      <WindowBox title='ICE Admin'>
        {state.status === 'loading' && <p>Loading…</p>}
        {state.status === 'signedOut' && (
          <button className='btn' onClick={() => signInWithPopup(auth, googleProvider)}>
            Sign in with Google
          </button>
        )}
        {state.status === 'denied' && (
          <>
            <p className='mb-2'>{state.user.email} is not an admin.</p>
            <p className='mb-2 text-sm opacity-70'>UID: {state.user.uid}</p>
            <button className='btn' onClick={() => signOut(auth)}>Sign out</button>
          </>
        )}
        {state.status === 'admin' && <AdminPanel user={state.user} />}
      </WindowBox>
    </div>
  )
}
