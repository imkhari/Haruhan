import { useState } from 'react'
import type { HangeulCharacter } from '@haru/learning'
import { findAudio } from './catalog'
import { usePreferences } from './preferences-context'
import { Pronunciation, stopPronunciation } from './pronunciation'

function CharacterDetail({ character }: { character: HangeulCharacter }) {
  const { state: preferencesState } = usePreferences()
  const showRomanization = preferencesState.preferences.showRomanization
  const source = character.audio && findAudio(character.audio.src, character.audio.creditId)

  return (
    <section className="character-detail" aria-labelledby="character-heading">
      <div className="character-heading">
        <h2 id="character-heading" lang="ko">{character.glyph}</h2>
        <div>
          {character.nameKo && <p>Tên hoặc cách đọc <strong lang="ko">{character.nameKo}</strong></p>}
          {character.example && (
            <p>
              {character.kind === 'vowel' ? <>Ví dụ ghép với <span lang="ko">ㅇ</span></> : 'Ví dụ'}
              {': '}<strong lang="ko">{character.example}</strong>
            </p>
          )}
          {showRomanization && character.romanization ? (
            <p>Phiên âm: <strong>{character.romanization}</strong></p>
          ) : character.romanization ? (
            <p className="lesson-note">Phiên âm Latinh đang tắt trong Cài đặt học tập.</p>
          ) : null}
        </div>
      </div>
      <p className="character-description">{character.descriptionVi}</p>
      {source ? <Pronunciation {...source} glyph={character.glyph} /> : (
        <p className="lesson-note">Chưa có bản ghi phát âm.</p>
      )}
    </section>
  )
}

export function CharacterPicker({ characters, selectedId: controlledId, onSelect }: { characters: readonly HangeulCharacter[]; selectedId?: string; onSelect?: (id:string)=>void }) {
  const [selectedId, setSelectedId] = useState(characters[0]?.id)
  const selected = characters.find((character) => character.id === (controlledId??selectedId)) ?? characters[0]
  if (!selected) return null

  return (
    <div className="lesson-layout">
      <div>
        <h2 className="glyph-title">Chọn để xem chi tiết</h2>
        <ul className="glyph-grid">
          {characters.map((character) => (
            <li key={character.id}>
              <button type="button" aria-pressed={character.id === selected.id} onClick={() => { stopPronunciation(); setSelectedId(character.id); onSelect?.(character.id) }}>
                <span lang="ko">{character.glyph}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <CharacterDetail key={selected.id} character={selected} />
    </div>
  )
}
