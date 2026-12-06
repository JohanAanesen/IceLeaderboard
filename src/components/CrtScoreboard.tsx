import { Score, formatTime } from '../hooks/useScores'
import './CrtScoreboard.css'

const PINNED = 3 // top scores that never scroll
const VISIBLE = 8 // rows of the rest visible at once before it starts scrolling
const SECONDS_PER_ROW = 1.6

export default function CrtScoreboard({
  scores,
  loading,
  error,
}: {
  scores: Score[]
  loading: boolean
  error: string | null
}) {
  const row = (s: Score, i: number) => (
    <li key={s.id} className={`crt-row rank-${i + 1}`}>
      <span className='crt-rank'>{String(i + 1).padStart(2, '0')}</span>
      <span className='crt-name'>{s.name}</span>
      <span className='crt-dots' />
      <span className='crt-gap' title={i > 0 ? `behind ${scores[i - 1].name}` : undefined}>
        {i > 0 ? `+${formatTime(s.time - scores[i - 1].time)}` : ''}
      </span>
      <span className='crt-time'>{formatTime(s.time)}</span>
    </li>
  )

  const top = scores.slice(0, PINNED)
  const rest = scores.slice(PINNED)
  const scrolling = rest.length > VISIBLE
  // The list is rendered twice and shifted by exactly one copy (rows + a spacer row),
  // so the loop is seamless.
  const loopRows = rest.length + 1

  return (
    <div className='crt-shell'>
     <div className='crt-bezel'>
      <div className='crt-screen'>
        <div className='crt-content'>
          <h2 className='crt-title'>HIGH SCORES</h2>
          <div className='crt-sub'>FASTEST ICE · TIME IN SECONDS</div>

          {loading && <ol className='crt-rows'><li className='crt-row crt-blink'>LOADING...</li></ol>}
          {error && <ol className='crt-rows'><li className='crt-row'>ERROR: NO SIGNAL</li></ol>}

          <ol className='crt-rows'>{top.map((s, i) => row(s, i))}</ol>

          {rest.length > 0 && (
            <div
              className={`crt-viewport ${scrolling ? 'is-scrolling' : ''}`}
              style={{ ['--visible' as string]: VISIBLE }}
            >
              <ol
                className='crt-rows crt-track'
                style={{
                  ['--n' as string]: loopRows,
                  ['--dur' as string]: `${loopRows * SECONDS_PER_ROW}s`,
                }}
              >
                {rest.map((s, i) => row(s, i + PINNED))}
                {scrolling && <li className='crt-row crt-spacer crt-dup' aria-hidden='true' />}
                {scrolling && (
                  <>
                    {rest.map((s, i) => (
                      <li key={`dup-${s.id}`} className='crt-row crt-dup' aria-hidden='true'>
                        <span className='crt-rank'>{String(i + PINNED + 1).padStart(2, '0')}</span>
                        <span className='crt-name'>{s.name}</span>
                        <span className='crt-dots' />
                        <span className='crt-gap'>
                          {`+${formatTime(s.time - scores[i + PINNED - 1].time)}`}
                        </span>
                        <span className='crt-time'>{formatTime(s.time)}</span>
                      </li>
                    ))}
                    <li className='crt-row crt-spacer crt-dup' aria-hidden='true' />
                  </>
                )}
              </ol>
            </div>
          )}

          <div className='crt-footer'>
            <span>CREDIT {String(scores.length).padStart(2, '0')}</span>
            <span className='crt-blink'>INSERT ICE</span>
          </div>
        </div>
      </div>
     </div>
     <div className='crt-panel'>
       <span className='crt-brand'>ICEVISION</span>
       <span className='crt-vents' />
       <span className='crt-knob k1' />
       <span className='crt-knob k2' />
       <span className='crt-led' title='power' />
     </div>
    </div>
  )
}
