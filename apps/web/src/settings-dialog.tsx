import {
  AUDIO_SPEED_OPTIONS,
  TEXT_SCALE_OPTIONS,
  type AudioSpeed,
  type LearningPreferencesInput,
  type TextScale,
} from '@haru/learning'
import { useEffect, useId, useRef, useState } from 'react'
import { usePreferences } from './preferences-context'

export function SettingsDialog({
  open,
  onClose,
}: {
  open: boolean
  onClose(): void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const { state, saveStatus, saveError, updatePreferences } = usePreferences()

  const [draft, setDraft] = useState<LearningPreferencesInput>({
    showRomanization: state.preferences.showRomanization,
    audioSpeed: state.preferences.audioSpeed,
    textScale: state.preferences.textScale,
  })
  const [localFeedback, setLocalFeedback] = useState<string | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      setDraft({
        showRomanization: state.preferences.showRomanization,
        audioSpeed: state.preferences.audioSpeed,
        textScale: state.preferences.textScale,
      })
      setLocalFeedback(null)
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open, state.preferences])

  async function handleSave() {
    setLocalFeedback(null)
    const ok = await updatePreferences(draft)
    if (ok) {
      setLocalFeedback('Đã lưu cài đặt học tập vào PostgreSQL.')
    }
  }

  function speedLabel(speed: AudioSpeed): string {
    if (speed === 0.8) return '0.8x · Chậm'
    if (speed === 1) return '1.0x · Chuẩn'
    return '1.25x · Nhanh'
  }

  function scaleLabel(scale: TextScale): string {
    return scale === 'default' ? 'Tiêu chuẩn' : 'Lớn'
  }

  return (
    <dialog
      ref={dialogRef}
      className="settings-dialog"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onClose()
        }
      }}
    >
      <div className="settings-dialog-surface">
        <div className="settings-dialog-header">
          <div>
            <p className="eyebrow">Tùy chỉnh phiên học</p>
            <h1 id={titleId}>Cài đặt học tập</h1>
          </div>
          <button
            type="button"
            className="button button-secondary button-compact"
            onClick={onClose}
          >
            Đóng
          </button>
        </div>

        {state.status === 'error' && (
          <div className="status-panel error" role="alert">
            <p>{state.errorMessage}</p>
          </div>
        )}

        <div className="settings-groups">
          <div className="setting-row">
            <div className="setting-copy">
              <label htmlFor="pref-romanization" className="setting-title">
                Hiển thị phiên âm Latinh
              </label>
              <p className="setting-help">
                Bật hoặc ẩn chữ Latinh gợi ý khi luyện nhận diện Hangeul.
              </p>
            </div>
            <input
              id="pref-romanization"
              type="checkbox"
              className="setting-checkbox"
              checked={draft.showRomanization}
              onChange={(event) => {
                setLocalFeedback(null)
                setDraft((prev) => ({ ...prev, showRomanization: event.target.checked }))
              }}
            />
          </div>

          <fieldset className="setting-fieldset">
            <legend className="setting-title">Tốc độ phát âm</legend>
            <div className="segmented-options" role="radiogroup" aria-label="Tốc độ phát âm">
              {AUDIO_SPEED_OPTIONS.map((speed) => {
                const selected = draft.audioSpeed === speed
                return (
                  <button
                    key={speed}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={selected ? 'segmented-btn is-selected' : 'segmented-btn'}
                    onClick={() => {
                      setLocalFeedback(null)
                      setDraft((prev) => ({ ...prev, audioSpeed: speed }))
                    }}
                  >
                    {speedLabel(speed)}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <fieldset className="setting-fieldset">
            <legend className="setting-title">Cỡ chữ tiếng Hàn</legend>
            <div className="segmented-options" role="radiogroup" aria-label="Cỡ chữ tiếng Hàn">
              {TEXT_SCALE_OPTIONS.map((scale) => {
                const selected = draft.textScale === scale
                return (
                  <button
                    key={scale}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={selected ? 'segmented-btn is-selected' : 'segmented-btn'}
                    onClick={() => {
                      setLocalFeedback(null)
                      setDraft((prev) => ({ ...prev, textScale: scale }))
                    }}
                  >
                    {scaleLabel(scale)}
                  </button>
                )
              })}
            </div>
          </fieldset>
        </div>

        {(saveError || localFeedback) && (
          <div
            className={saveError ? 'status-panel error' : 'status-panel success'}
            role={saveError ? 'alert' : 'status'}
          >
            <p>{saveError ?? localFeedback}</p>
          </div>
        )}

        <div className="settings-dialog-actions">
          <button
            type="button"
            className="button"
            disabled={saveStatus === 'saving'}
            onClick={() => { void handleSave() }}
          >
            {saveStatus === 'saving' ? 'Đang lưu…' : 'Lưu cài đặt'}
          </button>
          <button
            type="button"
            className="button button-secondary"
            disabled={saveStatus === 'saving'}
            onClick={onClose}
          >
            Đóng
          </button>
        </div>
      </div>
    </dialog>
  )
}
