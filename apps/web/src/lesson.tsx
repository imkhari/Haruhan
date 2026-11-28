import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import type { AudioCredit, HangeulCharacter, HangeulLesson } from '@haru/learning'
import { findAudio } from './catalog'

type Playback = 'idle' | 'loading' | 'playing' | 'error'

function Pronunciation({ uri, credit, glyph }: {
  uri: string
  credit: AudioCredit
  glyph: string
}) {
  const ref = useRef<HTMLAudioElement>(null)
  const attempt = useRef(0)
  const [playback, setPlayback] = useState<Playback>('idle')
  const active = playback === 'loading' || playback === 'playing'

  useEffect(() => {
    const player = ref.current
    return () => {
      attempt.current++
      player?.pause()
    }
  }, [])

  async function togglePlayback() {
    const player = ref.current
    if (!player) return
    const request = ++attempt.current

    if (active) {
      player.pause()
      setPlayback('idle')
      return
    }

    if (playback === 'error') player.load()
    if (player.currentTime > 0) player.currentTime = 0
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
        onEnded={() => setPlayback('idle')}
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
          Audio của <a href={credit.sourceUrl}>{credit.author}</a>
          {' · '}{credit.licenseUrl ? <a href={credit.licenseUrl}>{credit.license}</a> : credit.license}
          {credit.changes && ` · ${credit.changes}`}
        </p>
      )}
    </div>
  )
}

function CharacterDetail({ character }: { character: HangeulCharacter }) {
  const source = character.audio && findAudio(character.audio.src, character.audio.creditId)

  return (
    <section className="character-detail" aria-labelledby="character-heading">
      <div className="character-heading">
        <h2 id="character-heading" lang="ko">{character.glyph}</h2>
        <div>
          {character.example && (
            <p>
              {character.kind === 'vowel' ? <>Ví dụ ghép với <span lang="ko">ㅇ</span></> : 'Ví dụ'}
              {': '}<strong lang="ko">{character.example}</strong>
            </p>
          )}
          {character.romanization && <p>Phiên âm: <strong>{character.romanization}</strong></p>}
        </div>
      </div>
      <p className="character-description">{character.descriptionVi}</p>
      {source ? <Pronunciation {...source} glyph={character.glyph} /> : (
        <p className="lesson-note">Chưa có bản ghi phát âm cho ký tự này.</p>
      )}
    </section>
  )
}

export function LessonScreen({ lesson }: { lesson: HangeulLesson }) {
  const [selectedId, setSelectedId] = useState(lesson.characters[0].id)
  const selected = lesson.characters.find((character) => character.id === selectedId) ?? lesson.characters[0]

  return (
    <section className="page-content lesson-page">
      <Link className="back-link" to="/learn">Về lộ trình</Link>
      <h1>{lesson.titleVi}</h1>
      <p>{lesson.objectiveVi}</p>
      {lesson.status === 'draft' && <p className="draft-note">Bản xem trước · Đang chờ duyệt nội dung</p>}
      <div className="lesson-layout">
        <div>
          <h2 className="glyph-title">Chọn một ký tự</h2>
          <ul className="glyph-grid">
            {lesson.characters.map((character) => (
              <li key={character.id}>
                <button type="button" aria-pressed={character.id === selected.id} onClick={() => setSelectedId(character.id)}>
                  <span lang="ko">{character.glyph}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <CharacterDetail key={selected.id} character={selected} />
      </div>
    </section>
  )
}
