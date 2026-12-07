import { FormEvent, useEffect, useRef, useState } from 'react'
import { signInAnonymously } from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { formatTime, parseTime } from '../hooks/useScores'

// Each visitor gets an anonymous Firebase identity; their submission doc id is their uid,
// so the rules allow only one pending submission per visitor.
// Guests can only *create* a document in `submissions`. They can't read it back,
// and nothing shows on the board until an admin approves it at /admin.
const NAME_KEY = 'ice-guest-name'
const loadName = () => {
  try {
    return localStorage.getItem(NAME_KEY) ?? ''
  } catch {
    return ''
  }
}

export default function GuestSubmit({
  stopwatchSeconds,
  running,
}: {
  stopwatchSeconds: number
  running: boolean
}) {
  const [name, setName] = useState(loadName)
  const nameRef = useRef<HTMLInputElement>(null)
  // What the visitor typed into the time field. null = not edited, so the field shows
  // the stopwatch time (if one is stopped) instead.
  const [typed, setTyped] = useState<string | null>(null)
  const [seenSeconds, setSeenSeconds] = useState(0)
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [honey, setHoney] = useState('') // honeypot: real users never see or fill this

  const fromStopwatch = typed === null && !running && stopwatchSeconds >= 1
  const time = typed ?? (fromStopwatch ? formatTime(stopwatchSeconds) : '')

  // A freshly stopped (or reset) stopwatch time arrived: forget any typed override and the
  // previous result message. (Adjusting state while rendering, as the React docs recommend
  // for state that depends on changing props.)
  if (!running && stopwatchSeconds !== seenSeconds) {
    setSeenSeconds(stopwatchSeconds)
    if (stopwatchSeconds >= 1) {
      setTyped(null)
      setStatus('idle')
      setMessage('')
    }
  }

  // Jump straight to the name field when a time is ready to submit.
  useEffect(() => {
    if (!running && stopwatchSeconds >= 1) nameRef.current?.focus()
  }, [running, stopwatchSeconds])

  async function submit(e: FormEvent) {
    e.preventDefault()
    const t = parseTime(time)
    const n = name.trim()
    if (!n || n.length > 30) return fail('Enter a name (max 30 characters)')
    if (!isFinite(t) || t < 1 || t > 600) return fail('Enter a valid time in seconds (1 to 600)')
    if (honey) return sent() // bot: pretend it worked

    setStatus('sending')
    try {
      const user = auth.currentUser ?? (await signInAnonymously(auth)).user
      await setDoc(doc(db, 'submissions', user.uid), {
        name: n,
        time: t,
        createdAt: serverTimestamp(),
      })
      sent()
    } catch (err) {
      if ((err as { code?: string }).code === 'permission-denied') {
        fail('You already have a score waiting for approval.')
      } else {
        fail('Could not submit. Try again later.')
      }
    }
  }

  function sent() {
    setStatus('sent')
    setMessage('Submitted! An admin has to approve it before it shows on the board.')
    try {
      localStorage.setItem(NAME_KEY, name.trim())
    } catch {
      /* private mode etc. - remembering the name is optional */
    }
    setTyped('')
  }

  function fail(msg: string) {
    setStatus('error')
    setMessage(msg)
  }

  return (
    <form onSubmit={submit} className='mt-4 flex flex-wrap items-center justify-center gap-2'>
      {fromStopwatch && status !== 'sent' && (
        <p className='w-full text-center'>
          ⏱ Your time: <strong>{time}s</strong>. Enter your name and submit it!
        </p>
      )}
      <input
        ref={nameRef}
        className='text-black px-2 py-1 w-40'
        placeholder='Your name'
        maxLength={30}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <input
        className='text-black px-2 py-1 w-28'
        placeholder='Time (4,84)'
        inputMode='decimal'
        value={time}
        onChange={(e) => setTyped(e.target.value)}
      />
      <input
        tabIndex={-1}
        autoComplete='off'
        aria-hidden='true'
        name='website'
        value={honey}
        onChange={(e) => setHoney(e.target.value)}
        style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
      />
      <button type='submit' className='btn' disabled={status === 'sending' || running}>
        Submit score
      </button>
      {message && (
        <p className={`w-full text-center text-sm ${status === 'error' ? 'text-red-600' : ''}`}>{message}</p>
      )}
    </form>
  )
}
