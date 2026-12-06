import { useEffect, useState } from 'react'
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db } from '../firebase'

export interface Score {
  id: string
  name: string
  time: number
}

export function useScores() {
  const [scores, setScores] = useState<Score[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const q = query(collection(db, 'scores'), orderBy('time', 'asc'))
    return onSnapshot(
      q,
      (snap) => {
        setScores(
          snap.docs.map((d) => ({
            id: d.id,
            name: d.data().name as string,
            time: d.data().time as number,
          })),
        )
        setLoading(false)
      },
      (err) => {
        setError(err.message)
        setLoading(false)
      },
    )
  }, [])

  return { scores, loading, error }
}

export const formatTime = (t: number) => t.toFixed(2).replace('.', ',')

// Accepts "4,84" or "4.84"
export const parseTime = (s: string) => Number(s.trim().replace(',', '.'))
