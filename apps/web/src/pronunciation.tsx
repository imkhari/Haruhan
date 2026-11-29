import { useCallback, useEffect, useRef, useState } from 'react'
import type { AudioCredit } from '@haru/learning'
import { usePreferences } from './preferences-context'

type Playback = 'idle' | 'loading' | 'playing' | 'error'

let stopCurrent: (() => void) | undefined

export function stopPronunciation() {
  stopCurrent?.()
}

export function Pronunciation({ uri, credit, glyph }: {
  uri: string
  credit: AudioCredit
  glyph: string
}) {
  const { state: preferencesState } = usePreferences()
  const audioSpeed = preferencesState.preferences.audioSpeed
  const ref = useRef<HTMLAudioElement>(null)
  const attempt = useRef(0)
  const [playback, setPlayback] = useState<Playback>('idle')
  const active = playback === 'loading' || playback === 'playing'

  useEffect(() => {
    const player = ref.current
    if (player) {
      player.playbackRate = audioSpeed
    }
  }, [audioSpeed])

  const stop = useCallback(() => {
    attempt.current++
    ref.current?.pause()
    if (stopCurrent === stop) stopCurrent = undefined
    setPlayback('idle')
  }, [])

  useEffect(() => {
    const player = ref.current
    return () => {
      attempt.current++
      if (stopCurrent === stop) stopCurrent = undefined
      player?.pause()
    }
  }, [stop])

  async function togglePlayback() {
    const player = ref.current
    if (!player) return
    if (active) {
      stop()
      return
    }

    stopPronunciation()
    stopCurrent = stop
    const request = ++attempt.current

    if (playback === 'error') player.load()
    if (player.currentTime > 0) player.currentTime = 0
    player.playbackRate = audioSpeed
    setPlayback('loading')
    try {
      await player.play()
      if (attempt.current === request) setPlayback('playing')
    } catch {
      if (attempt.current === request) setPlayback('error')
    }
  }

  const label = active ? 'Dừng nghe' : credit.testOnly ? 'Nghe âm thử' : 'Nghe phát âm'

  return (
    <div className="pronunciation">
      <audio
        ref={ref}
        src={uri}
        preload="none"
        onEnded={stop}
        onError={() => setPlayback('error')}
      />
      <button className="button" type="button" aria-label={`${label} cho ${glyph}`} onClick={() => { void togglePlayback() }}>
        {label}
      </button>
      <p role="status">
        {playback === 'error' && 'Không phát được audio. Bạn có thể thử lại.'}
        {playback === 'loading' && 'Đang tải âm thanh…'}
        {playback === 'playing' && 'Đang phát âm thanh.'}
      </p>
      {credit.testOnly ? (
        <p className="lesson-note">Âm thử kỹ thuật. Dùng để kiểm tra nút nghe.</p>
      ) : (
        <p className="audio-credit">
          {credit.synthetic ? 'Giọng tổng hợp từ ' : 'Audio của '}
          <a href={credit.sourceUrl}>{credit.author}</a>
          {' · '}{credit.licenseUrl ? <a href={credit.licenseUrl}>{credit.license}</a> : credit.license}
          {credit.changes && ` · ${credit.changes}`}
        </p>
      )}
    </div>
  )
}
