import { THEME_OPTIONS, ACCENT_OPTIONS, FONT_OPTIONS, THEME_LABELS, ACCENT_LABELS, FONT_LABELS } from '@haru/learning'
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
  const { state, saveStatus, saveError, updatePreferences, previewAppearance } = usePreferences()

  const [draft, setDraft] = useState<LearningPreferencesInput>({
    showRomanization: state.preferences.showRomanization,
    audioSpeed: state.preferences.audioSpeed,
    textScale: state.preferences.textScale,
    theme: state.preferences.theme,
    accentColor: state.preferences.accentColor,
    interfaceFont: state.preferences.interfaceFont,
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
        theme: state.preferences.theme,
        accentColor: state.preferences.accentColor,
        interfaceFont: state.preferences.interfaceFont,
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
      setLocalFeedback('Đã lưu cài đặt học tập.')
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
      onClose={() => { previewAppearance(null); onClose() }}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          previewAppearance(null)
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
            onClick={() => { previewAppearance(null); onClose() }}
          >
            Đóng
          </button>
        </div>

        {state.status === 'error' && (
          <div className="status-panel error" role="alert">
            <p>{state.errorMessage}</p>
          </div>
        )}

        <div className="settings-groups"><p className="setting-help">Màu sắc và kiểu chữ thay đổi ngay để xem trước. Nhấn Lưu cài đặt để giữ lựa chọn.</p>
          <div className="settings-fixed-grid">
            <div className="settings-fixed-card"><span aria-hidden="true">🇻🇳</span><strong>Tiếng Việt</strong><small>Ngôn ngữ giao diện</small></div>
            <div className="settings-fixed-card"><span aria-hidden="true">♫</span><strong>Yuna · 한국어</strong><small>Giọng đọc tiếng Hàn</small></div>
          </div>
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
                    {speedLabel(speed)}{selected && <span aria-hidden="true"> ✓</span>}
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
                    {scaleLabel(scale)}{selected && <span aria-hidden="true"> ✓</span>}
                  </button>
                )
              })}
            </div>
          </fieldset>
          <fieldset className="setting-fieldset"><legend className="setting-title">Chế độ</legend><div className="segmented-options">
            {THEME_OPTIONS.map((theme) => <button key={theme} type="button" aria-pressed={draft.theme === theme} className={`segmented-btn ${draft.theme === theme ? 'is-selected' : ''}`} onClick={() => { setLocalFeedback(null); setDraft(prev => ({ ...prev, theme })); previewAppearance({ ...draft, theme }) }}>{THEME_LABELS[theme]} {draft.theme === theme ? '✓' : ''}</button>)}
          </div></fieldset>
          <fieldset className="setting-fieldset"><legend className="setting-title">Màu chủ đạo</legend><div className="appearance-colors">
            {ACCENT_OPTIONS.map((accentColor) => <button key={accentColor} type="button" aria-pressed={draft.accentColor === accentColor} className="appearance-swatch" data-color={accentColor} onClick={() => { setLocalFeedback(null); setDraft(prev => ({ ...prev, accentColor })); previewAppearance({ ...draft, accentColor }) }}><span aria-hidden="true" className="swatch-chip">{draft.accentColor === accentColor ? '✓' : ''}</span>{ACCENT_LABELS[accentColor]}</button>)}
          </div></fieldset>
          <fieldset className="setting-fieldset"><legend className="setting-title">Kiểu chữ</legend><div className="segmented-options">
            {FONT_OPTIONS.map((interfaceFont) => <button key={interfaceFont} type="button" aria-pressed={draft.interfaceFont === interfaceFont} data-font={interfaceFont} className={`segmented-btn ${draft.interfaceFont === interfaceFont ? 'is-selected' : ''}`} onClick={() => { setLocalFeedback(null); setDraft(prev => ({ ...prev, interfaceFont })); previewAppearance({ ...draft, interfaceFont }) }}>Aa 한글<br />{FONT_LABELS[interfaceFont]} {draft.interfaceFont === interfaceFont ? '✓' : ''}</button>)}
          </div><p className="setting-help">Kiểu chữ áp dụng cho giao diện tiếng Việt. Chữ Hàn giữ font dễ đọc.</p></fieldset>
          <section data-font={draft.interfaceFont} className="settings-preview" data-scale={draft.textScale} aria-label="Xem trước chữ Hàn"><strong>Xem trước</strong><p lang="ko">안녕하세요. 한국어를 공부해요.</p>{draft.showRomanization && <p>Annyeonghaseyo. Hangugeoreul gongbuhaeyo.</p>}<small>Xin chào. Tôi học tiếng Hàn.</small></section>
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
            onClick={() => { previewAppearance(null); onClose() }}
          >
            Đóng
          </button>
        </div>
      </div>
    </dialog>
  )
}
