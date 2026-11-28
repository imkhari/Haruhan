import type { PropsWithChildren } from 'react'
import { Link } from 'expo-router'
import type { Href } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import type { HangeulLesson } from '@haru/learning'

export const colors = {
  background: '#F8F7F2',
  surface: '#FFFFFF',
  brand: '#087553',
  brandDark: '#07513C',
  ink: '#172822',
  muted: '#465B50',
  soft: '#EAF1E5',
  line: '#DCE4DA',
  accent: '#E1EDB3',
} as const

export function Screen({ children }: PropsWithChildren) {
  return <ScrollView style={styles.screen} contentContainerStyle={styles.screenContent}>{children}</ScrollView>
}

export function PrimaryLink({ href, label, accent = false }: { href: Href; label: string; accent?: boolean }) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.button, accent && styles.accentButton])}>
        <Text style={[styles.buttonText, accent && styles.accentText]}>{label}</Text>
      </Pressable>
    </Link>
  )
}

export function LessonCard({ lesson }: { lesson: HangeulLesson }) {
  const href = { pathname: '/learn/hangeul/[slug]', params: { slug: lesson.slug } } as const
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${lesson.titleVi}. ${lesson.objectiveVi}${lesson.status === 'draft' ? ' Bản xem trước.' : ''}`}
        style={styles.lessonCard}
      >
        <View style={styles.lessonIcon} accessible={false}>
          <Text style={styles.lessonIconText}>한</Text>
        </View>
        <View style={styles.lessonCopy}>
          <Text style={styles.lessonTitle}>{lesson.titleVi}</Text>
          <Text style={styles.body}>{lesson.objectiveVi}</Text>
          {lesson.status === 'draft' && <Text style={styles.sample}>Bản xem trước</Text>}
        </View>
      </Pressable>
    </Link>
  )
}

export function MissingLesson() {
  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Không tìm thấy trang</Text>
      <Text style={styles.body}>Bạn có thể chọn một bài từ lộ trình Hangeul.</Text>
      <PrimaryLink href="/learn" label="Về lộ trình" />
    </Screen>
  )
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  screenContent: { padding: 20, gap: 16, maxWidth: 680, width: '100%', alignSelf: 'center' },
  title: { color: colors.ink, fontSize: 32, fontWeight: '800', letterSpacing: -0.9 },
  subtitle: { color: colors.ink, fontSize: 21, fontWeight: '700' },
  body: { color: colors.muted, fontSize: 16, lineHeight: 24 },
  textLink: { color: colors.brandDark, textDecorationLine: "underline" },
  button: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: 48, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.brand },
  buttonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  accentButton: { backgroundColor: colors.accent },
  accentText: { color: colors.brandDark },
  lessonCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  lessonIcon: { minWidth: 48, minHeight: 48, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.soft },
  lessonIconText: { fontSize: 23, fontWeight: '700', color: colors.brandDark },
  lessonCopy: { flex: 1, gap: 2 },
  lessonTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  sample: { color: colors.brandDark, fontSize: 14, fontWeight: '600' },
})
