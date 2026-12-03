import { searchGrammar } from '@haru/learning'
import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { textbookUnits, textbookVolumes } from '../src/catalog'
import { usePreferences } from '../src/preferences-context'
import { PrimaryLink, Screen, useUi, withInterfaceFont } from '../src/ui'

export default function GrammarScreen() {
  const { colors, styles } = useUi()
  const grammarStyle = makegrammarStyle(colors)

  const { volume: volumeSlug, unit: unitSlug, point: pointId } = useLocalSearchParams<{ volume?: string; unit?: string; point?: string }>()
  const { state: { preferences } } = usePreferences()
  const [query, setQuery] = useState('')
  const matches = useMemo(() => searchGrammar(textbookUnits, query), [query])
  const volume = textbookVolumes.find((item) => item.slug === volumeSlug)
  const units = textbookUnits.filter((item) => item.volumeId === volume?.id).sort((a, b) => a.order - b.order)
  const unit = units.find((item) => item.slug === unitSlug)
  const point = unit?.grammar.find((item) => item.id === pointId)
  function go(params: { volume?: string; unit?: string; point?: string }) { router.push({ pathname: '/grammar', params }) }
  const card = (title: string, subtitle: string, onPress: () => void) => <Pressable accessibilityRole="link" onPress={onPress} style={grammarStyle.card}><Text style={styles.lessonTitle}>{title}</Text><Text style={styles.body}>{subtitle}</Text><Text style={grammarStyle.link}>Xem tiếp →</Text></Pressable>

  return <Screen>
    {volumeSlug && <Pressable accessibilityRole="button" onPress={() => router.back()}><Text style={grammarStyle.link}>‹ Quay lại</Text></Pressable>}
    {point && unit && volume ? <>
      <Text style={styles.sample}>Bài {unit.order} · Mẫu {point.order}</Text><Text accessibilityRole="header" accessibilityLanguage="ko-KR" style={styles.title}>{point.pattern}</Text><Text style={styles.subtitle}>{point.titleVi}</Text>
      <View style={grammarStyle.card}><Text style={grammarStyle.link}>CÁCH DÙNG</Text><Text style={styles.body}>{point.explanationVi}</Text></View>
      <Text accessibilityRole="header" style={styles.subtitle}>Ví dụ</Text>{point.examples.map((example) => <View key={example.korean} style={grammarStyle.example}><Text accessibilityLanguage="ko-KR" style={styles.lessonTitle}>{example.korean}</Text>{preferences.showRomanization && example.romanization && <Text style={styles.sample}>{example.romanization}</Text>}<Text style={styles.body}>{example.vietnamese}</Text></View>)}
      <Text style={styles.sample}>Bài tập riêng cho mẫu này đang được chuẩn bị.</Text><PrimaryLink href={{ pathname: '/textbook/[volume]/[slug]', params: { volume: volume.slug, slug: unit.slug } }} label="Mở bài giáo trình" secondary />
    </> : unit && volume ? <>
      <Text style={styles.sample}>Bài {unit.order} · {unit.grammar.length} mẫu ngữ pháp</Text><Text accessibilityRole="header" style={styles.title}>{unit.titleVi}</Text><Text accessibilityLanguage="ko-KR" style={styles.body}>{unit.titleKo}</Text>
      {unit.grammar.map((item) => <View key={item.id}>{card(item.pattern, `${item.titleVi}${item.examples[0] ? `\n${item.examples[0].korean} — ${item.examples[0].vietnamese}` : ''}`, () => go({ volume: volume.slug, unit: unit.slug, point: item.id }))}</View>)}
    </> : volume ? <>
      <Text style={styles.sample}>Quyển {volume.number} · {volume.levelLabel}</Text><Text accessibilityRole="header" style={styles.title}>{volume.titleVi}</Text><Text style={styles.body}>Chọn một bài để khám phá ngữ pháp.</Text>
      {units.map((item) => <View key={item.id}>{card(`Bài ${item.order}: ${item.titleVi}`, `${item.titleKo} · ${item.grammar.length} mẫu`, () => go({ volume: volume.slug, unit: item.slug }))}</View>)}
    </> : <>
      <Text style={styles.sample}>HỌC THEO GIÁO TRÌNH</Text><Text accessibilityRole="header" style={styles.title}>Ngữ pháp tiếng Hàn</Text><Text style={styles.body}>Tìm cấu trúc hoặc chọn giáo trình để bắt đầu.</Text>
      <TextInput accessibilityLabel="Tìm mẫu ngữ pháp" placeholder="Ví dụ: 은/는, kính ngữ…" value={query} onChangeText={setQuery} style={grammarStyle.input} />
      {query.trim() ? <><Text style={styles.subtitle}>Kết quả ({matches.length})</Text>{matches.length ? matches.map(({ unit: found, point: foundPoint }) => <View key={foundPoint.id}>{card(foundPoint.pattern, `Bài ${found.order} · ${foundPoint.titleVi}`, () => go({ volume: found.volumeId, unit: found.slug, point: foundPoint.id }))}</View>) : <Text style={styles.body}>Không tìm thấy mẫu phù hợp.</Text>}</> : <><Text accessibilityRole="header" style={styles.subtitle}>Chọn giáo trình</Text>{textbookVolumes.map((item) => {const available = textbookUnits.filter((entry) => entry.volumeId === item.id); return <View key={item.id}>{available.length ? card(item.titleVi, `${available.length} bài · ${available.reduce((sum, entry) => sum + entry.grammar.length, 0)} mẫu`, () => go({ volume: item.slug })) : <View style={grammarStyle.card}><Text style={styles.lessonTitle}>{item.titleVi}</Text><Text style={styles.sample}>Sắp ra mắt</Text></View>}</View>})}</>}
    </>}
  </Screen>
}

const makegrammarStyle = (colors: ReturnType<typeof useUi>['colors']) => withInterfaceFont(StyleSheet.create({
  card: { padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, gap: 8 },
  example: { padding: 16, borderRadius: 14, backgroundColor: colors.subtle, gap: 6 },
  input: { minHeight: 48, borderColor: colors.line, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, color: colors.ink, backgroundColor: colors.surface },
  link: { color: colors.brandDark, fontWeight: '700' },
}), colors.fontFamily)
