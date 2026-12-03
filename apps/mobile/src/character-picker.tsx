import { useState } from 'react'
import type { HangeulCharacter } from '@haru/learning'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { findAudio } from './catalog'
import { usePreferences } from './preferences-context'
import { Pronunciation, stopPronunciation } from './pronunciation'
import { useUi, withInterfaceFont } from './ui'

export function CharacterPicker({ characters, selectedId: controlledId, onSelect }: { characters: readonly HangeulCharacter[]; selectedId?: string; onSelect?: (id:string)=>void }) {
  const { colors, styles } = useUi()
  const lessonStyle = makelessonStyle(colors)

  const { state: { preferences } } = usePreferences()
  const { showRomanization } = preferences
  const isLargeText = preferences.textScale === 'large'
  const [selectedId, setSelectedId] = useState(characters[0]?.id)
  const selected = characters.find(({ id }) => id === (controlledId??selectedId)) ?? characters[0]
  if (!selected) return null
  const audio = selected.audio && findAudio(selected.audio.src, selected.audio.creditId)

  return (
    <>
      <Text accessibilityRole="header" style={styles.subtitle}>Chọn để xem chi tiết</Text>
      <View style={lessonStyle.grid}>
        {characters.map((character) => (
          <Pressable
            key={character.id}
            accessibilityRole="button"
            accessibilityLabel={character.glyph}
            accessibilityLanguage="ko-KR"
            accessibilityState={{ selected: character.id === selected.id }}
            onPress={() => { stopPronunciation(); setSelectedId(character.id); onSelect?.(character.id) }}
            style={[lessonStyle.tile, character.id === selected.id && lessonStyle.selected]}
          >
            <Text style={[lessonStyle.glyph, isLargeText && lessonStyle.glyphLarge]}>{character.glyph}</Text>
          </Pressable>
        ))}
      </View>

      <View style={lessonStyle.detail}>
        <Text accessibilityRole="header" accessibilityLanguage="ko-KR" style={[lessonStyle.glyph, isLargeText && lessonStyle.glyphLarge]}>{selected.glyph}</Text>
        {selected.nameKo && <Text style={styles.body}>Tên hoặc cách đọc <Text accessibilityLanguage="ko-KR" style={styles.lessonTitle}>{selected.nameKo}</Text></Text>}
        {selected.example && (
          <Text style={styles.body}>
            {selected.kind === 'vowel' ? 'Ví dụ ghép với ㅇ: ' : 'Ví dụ: '}
            <Text accessibilityLanguage="ko-KR" style={styles.lessonTitle}>{selected.example}</Text>
          </Text>
        )}
        {showRomanization && selected.romanization ? (
          <Text style={styles.body}>Phiên âm: <Text style={styles.lessonTitle}>{selected.romanization}</Text></Text>
        ) : selected.romanization ? (
          <Text style={styles.body}>Phiên âm Latinh đang tắt trong Cài đặt học tập.</Text>
        ) : null}
        <Text accessibilityLiveRegion="polite" style={styles.body}>{selected.descriptionVi}</Text>
        {audio ? <Pronunciation key={selected.id} {...audio} glyph={selected.glyph} /> : (
          <Text style={styles.body}>Chưa có bản ghi phát âm.</Text>
        )}
      </View>
    </>
  )
}

const makelessonStyle = (colors: ReturnType<typeof useUi>['colors']) => withInterfaceFont(StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { minWidth: 60, minHeight: 64, flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 7, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 2, borderRadius: 12 },
  selected: { backgroundColor: colors.soft, borderColor: colors.brand },
  glyph: { color: colors.brandDark, fontSize: 34 },
  glyphLarge: { fontSize: 44 },
  detail: { padding: 16, gap: 10, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
}), colors.fontFamily)
