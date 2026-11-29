import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native'
import {
  AUDIO_SPEED_OPTIONS,
  TEXT_SCALE_OPTIONS,
  type AudioSpeed,
  type LearningPreferencesInput,
  type TextScale,
} from '@haru/learning'
import { usePreferences } from '../src/preferences-context'
import { ActionButton, PrimaryLink, Screen, colors, styles } from '../src/ui'

export default function SettingsScreen() {
  const { state, saveStatus, saveError, updatePreferences } = usePreferences()
  const [draft, setDraft] = useState<LearningPreferencesInput>({
    showRomanization: state.preferences.showRomanization,
    audioSpeed: state.preferences.audioSpeed,
    textScale: state.preferences.textScale,
  })
  const [savedNote, setSavedNote] = useState<string | null>(null)

  useEffect(() => {
    setDraft({
      showRomanization: state.preferences.showRomanization,
      audioSpeed: state.preferences.audioSpeed,
      textScale: state.preferences.textScale,
    })
  }, [state.preferences])

  async function handleSave() {
    setSavedNote(null)
    const ok = await updatePreferences(draft)
    if (ok) {
      setSavedNote('Đã lưu cài đặt học tập vào PostgreSQL.')
    }
  }

  function speedText(speed: AudioSpeed): string {
    return speed === 0.8 ? '0.8x Chậm' : speed === 1 ? '1.0x Chuẩn' : '1.25x Nhanh'
  }

  function scaleText(scale: TextScale): string {
    return scale === 'default' ? 'Tiêu chuẩn' : 'Lớn'
  }

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Cài đặt học tập</Text>
      <Text style={styles.body}>Thay đổi cách hiển thị chữ Hàn và tốc độ âm thanh cho tài khoản của bạn.</Text>

      <View style={settingsStyle.card}>
        <View style={settingsStyle.switchRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.lessonTitle}>Hiển thị phiên âm Latinh</Text>
            <Text style={styles.body}>Hiển thị gợi ý chữ Latinh trong màn hình học chữ cái.</Text>
          </View>
          <Switch
            accessibilityLabel="Hiển thị phiên âm Latinh"
            value={draft.showRomanization}
            onValueChange={(value) => {
              setSavedNote(null)
              setDraft((prev) => ({ ...prev, showRomanization: value }))
            }}
            trackColor={{ false: colors.line, true: colors.brand }}
          />
        </View>
      </View>

      <View style={settingsStyle.card}>
        <Text style={styles.lessonTitle}>Tốc độ phát âm</Text>
        <View style={settingsStyle.optionRow} accessibilityRole="radiogroup" accessibilityLabel="Tốc độ phát âm">
          {AUDIO_SPEED_OPTIONS.map((speed) => {
            const selected = draft.audioSpeed === speed
            return (
              <Pressable
                key={speed}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={[settingsStyle.optionChip, selected && settingsStyle.optionChipSelected]}
                onPress={() => {
                  setSavedNote(null)
                  setDraft((prev) => ({ ...prev, audioSpeed: speed }))
                }}
              >
                <Text style={[settingsStyle.chipText, selected && settingsStyle.chipTextSelected]}>
                  {speedText(speed)}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      <View style={settingsStyle.card}>
        <Text style={styles.lessonTitle}>Cỡ chữ tiếng Hàn</Text>
        <View style={settingsStyle.optionRow} accessibilityRole="radiogroup" accessibilityLabel="Cỡ chữ tiếng Hàn">
          {TEXT_SCALE_OPTIONS.map((scale) => {
            const selected = draft.textScale === scale
            return (
              <Pressable
                key={scale}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={[settingsStyle.optionChip, selected && settingsStyle.optionChipSelected]}
                onPress={() => {
                  setSavedNote(null)
                  setDraft((prev) => ({ ...prev, textScale: scale }))
                }}
              >
                <Text style={[settingsStyle.chipText, selected && settingsStyle.chipTextSelected]}>
                  {scaleText(scale)}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      {saveError && (
        <View style={[styles.statusPanel, styles.statusPanelError]}>
          <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>{saveError}</Text>
        </View>
      )}
      {savedNote && (
        <View style={[styles.statusPanel, styles.statusPanelSuccess]}>
          <Text accessibilityLiveRegion="polite" style={styles.statusSuccessText}>{savedNote}</Text>
        </View>
      )}

      <View style={styles.actionRow}>
        <ActionButton
          label={saveStatus === 'saving' ? 'Đang lưu…' : 'Lưu cài đặt'}
          disabled={saveStatus === 'saving'}
          onPress={() => { void handleSave() }}
        />
        <PrimaryLink href="/learn" label="Về lộ trình" secondary />
      </View>
    </Screen>
  )
}

const settingsStyle = StyleSheet.create({
  card: {
    padding: 16,
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.background,
    justifyContent: 'center',
  },
  optionChipSelected: {
    borderWidth: 2,
    borderColor: colors.brand,
    backgroundColor: colors.soft,
  },
  chipText: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: colors.brandDark,
    fontWeight: '700',
  },
})
