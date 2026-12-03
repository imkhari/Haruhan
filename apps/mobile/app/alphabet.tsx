import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { alphabetGroups } from '../src/catalog'
import { CharacterPicker } from '../src/character-picker'
import { stopPronunciation } from '../src/pronunciation'
import { Screen, useUi } from '../src/ui'

export default function AlphabetScreen() {
  const { colors, styles } = useUi()

  const [groupId, setGroupId] = useState(alphabetGroups[0]?.id)
  const selected = alphabetGroups.find(({ id }) => id === groupId)

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Bảng chữ cái Hangeul</Text>
      {selected ? (
        <>
          <Text style={styles.body}>Chọn một nhóm, rồi chọn chữ để xem cách viết và ví dụ.</Text>
          <View style={styles.actionRow}>
            {alphabetGroups.map(({ id, titleVi }) => (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityState={{ selected: id === groupId }}
                style={[styles.button, styles.secondaryButton, id === groupId && { backgroundColor: colors.soft }]}
                onPress={() => { stopPronunciation(); setGroupId(id) }}
              >
                <Text style={styles.secondaryText}>{titleVi}</Text>
              </Pressable>
            ))}
          </View>
          <CharacterPicker key={selected.id} characters={selected.characters} />
        </>
      ) : <Text style={styles.body}>Đang chuẩn bị bảng chữ cái.</Text>}
    </Screen>
  )
}
