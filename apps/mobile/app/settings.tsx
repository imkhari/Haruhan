import { THEME_OPTIONS, ACCENT_OPTIONS, FONT_OPTIONS, THEME_LABELS, ACCENT_LABELS, FONT_LABELS, appearanceTokens } from '@haru/learning'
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
import { ActionButton, PrimaryLink, Screen, useUi, withInterfaceFont } from '../src/ui'

export default function SettingsScreen() {
  const { colors, styles } = useUi()
  const settingsStyle = makesettingsStyle(colors)

  const { state, saveStatus, saveError, updatePreferences, previewAppearance } = usePreferences()
  const [draft, setDraft] = useState<LearningPreferencesInput>({
    showRomanization: state.preferences.showRomanization,
    audioSpeed: state.preferences.audioSpeed,
    textScale: state.preferences.textScale,
    theme: state.preferences.theme,
    accentColor: state.preferences.accentColor,
    interfaceFont: state.preferences.interfaceFont,
  })
  const [savedNote, setSavedNote] = useState<string | null>(null)

  useEffect(() => {
    setDraft({
      showRomanization: state.preferences.showRomanization,
      audioSpeed: state.preferences.audioSpeed,
      textScale: state.preferences.textScale,
      theme: state.preferences.theme,
      accentColor: state.preferences.accentColor,
      interfaceFont: state.preferences.interfaceFont,
    })
  }, [state.preferences])

  useEffect(() => () => previewAppearance(null), [previewAppearance])

  async function handleSave() {
    setSavedNote(null)
    const ok = await updatePreferences(draft)
    if (ok) {
      setSavedNote('Đã lưu cài đặt học tập.')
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

      <View style={settingsStyle.identityRow}><View style={settingsStyle.identityCard}><Text style={styles.lessonTitle}>🇻🇳 Tiếng Việt</Text><Text style={styles.body}>Ngôn ngữ giao diện</Text></View><View style={settingsStyle.identityCard}><Text style={styles.lessonTitle}>♫ Yuna</Text><Text style={styles.body}>Giọng đọc tiếng Hàn</Text></View></View>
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
                  {speedText(speed)}{selected ? ' ✓' : ''}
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
                  {scaleText(scale)}{selected ? ' ✓' : ''}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      {([{ title: 'Chế độ', key: 'theme', options: THEME_OPTIONS, labels: THEME_LABELS }, { title: 'Màu chủ đạo', key: 'accentColor', options: ACCENT_OPTIONS, labels: ACCENT_LABELS }, { title: 'Kiểu chữ', key: 'interfaceFont', options: FONT_OPTIONS, labels: FONT_LABELS }] as const).map(group => <View key={group.key} style={settingsStyle.card}><Text style={styles.lessonTitle}>{group.title}</Text><View style={settingsStyle.optionRow}>{group.options.map(option => {
        const selected = draft[group.key] === option
        const label = (group.labels as Record<string, string>)[option]
        return <Pressable key={option} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={() => { setSavedNote(null); setDraft(prev => ({ ...prev, [group.key]: option })); previewAppearance({ ...draft, [group.key]: option }) }} style={[settingsStyle.optionChip, selected && settingsStyle.optionChipSelected]}>
          {group.key === 'accentColor' && <View style={{ width: 24, height: 24, borderRadius: 4, backgroundColor: appearanceTokens({ ...state.preferences, accentColor: option as typeof ACCENT_OPTIONS[number] }, false).brand }} />}
          <Text style={[settingsStyle.chipText, selected && settingsStyle.chipTextSelected, group.key === 'interfaceFont' && { fontFamily: option === 'itim' ? 'Itim' : option === 'baloo' ? 'Baloo2' : 'NotoSans' }]}>{group.key === 'interfaceFont' ? 'Aa 한글\n' : ''}{label} {selected ? '✓' : ''}</Text></Pressable>
      })}</View></View>)}
      <View style={settingsStyle.card}><Text style={styles.lessonTitle}>Xem trước</Text><Text accessibilityLanguage="ko" style={{ color: colors.ink, fontSize: draft.textScale === 'large' ? 28 : 22 }}>안녕하세요. 한국어를 공부해요.</Text>{draft.showRomanization && <Text style={styles.body}>Annyeonghaseyo. Hangugeoreul gongbuhaeyo.</Text>}<Text style={styles.body}>Xin chào. Tôi học tiếng Hàn.</Text></View>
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

const makesettingsStyle = (colors: ReturnType<typeof useUi>['colors']) => withInterfaceFont(StyleSheet.create({
  identityRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  identityCard: { flex: 1, minWidth: 120, padding: 16, gap: 8, borderWidth: 2, borderColor: colors.brandDark, borderRadius: 8, backgroundColor: colors.subtle },
  card: {
    padding: 16,
    gap: 12,
    borderRadius: 8,
    borderWidth: 2,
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
    minHeight: 70,
    flexGrow: 1,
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
    backgroundColor: colors.brand,
  },
  chipText: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
}), colors.fontFamily)
