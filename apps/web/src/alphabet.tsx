import { useState } from 'react'
import { alphabetGroups } from './catalog'
import { CharacterPicker } from './character-picker'
import { stopPronunciation } from './pronunciation'

export function AlphabetPage() {
  const [groupId, setGroupId] = useState(alphabetGroups[0]?.id)
  const selected = alphabetGroups.find(({ id }) => id === groupId)

  return (
    <section className="page-content alphabet-page" aria-labelledby="alphabet-heading">
      <header className="lesson-header">
        <p className="eyebrow">Chặng 1 · Hangeul</p>
        <h1 id="alphabet-heading">Bảng chữ cái Hangeul</h1>
        <p className="page-lead">Chọn một nhóm, rồi chọn chữ để xem cách viết và ví dụ.</p>
      </header>
      {selected ? (
        <>
          <div className="mode-tablist alphabet-groups" role="group" aria-label="Nhóm chữ">
            {alphabetGroups.map(({ id, titleVi }) => (
              <button
                key={id}
                type="button"
                className={id === groupId ? 'mode-tab is-active' : 'mode-tab'}
                aria-pressed={id === groupId}
                onClick={() => { stopPronunciation(); setGroupId(id) }}
              >
                {titleVi}
              </button>
            ))}
          </div>
          <CharacterPicker key={selected.id} characters={selected.characters} />
        </>
      ) : <p className="status-panel">Đang chuẩn bị bảng chữ cái.</p>}
    </section>
  )
}
