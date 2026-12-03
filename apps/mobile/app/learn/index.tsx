import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { ResumeCard } from '../../src/resume-card'
import { useStudy } from '../../src/study-context'
import { groupHangeulItems, resolveStudyResume } from '@haru/learning'
import { lessonCatalog, lessonGroups, textbookVolumes, textbookUnits } from '../../src/catalog'
import { usePathOverview } from '../../src/use-path-overview'
import { useLearning } from '../../src/learning-context'
import { useSession } from '../../src/session-context'
import { ActionButton, LessonCard, PrimaryLink, ProgressSummary, Screen, useUi } from '../../src/ui'

export default function LearningPath() {
  const { colors, styles } = useUi()

  const { state, refresh } = useLearning()
  const overview = usePathOverview()
  const { resume } = useStudy()
  const hasResume = Boolean(resolveStudyResume(resume.checkpoint, lessonCatalog.list(), textbookUnits, textbookVolumes))
  const [expanded, setExpanded] = useState(false)
  const { startGuestSession, state: sessionState } = useSession()
  const isMember = sessionState.status === 'ready' && !sessionState.user.isGuest
  const fallbackLessons = lessonCatalog.list()

  const items = state.status === 'ready'
    ? state.path.items
    : fallbackLessons.map((lesson) => ({ lesson, completed: false, isNext: false }))
  const groupedLessons = groupHangeulItems(lessonGroups, items)

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Lộ trình học tiếng Hàn</Text>
      <Text style={styles.body}>Từ Hangeul đến sáu quyển Tiếng Hàn tổng hợp. Học theo nhịp của bạn.</Text>

      {state.status === 'loading' && (
        <Text accessibilityLiveRegion="polite" style={styles.body}>Đang tải tiến độ…</Text>
      )}

      {state.status === 'error' && (
        <View style={[styles.statusPanel, styles.statusPanelError]}>
          <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>
            ⚠ {state.errorMessage}
          </Text>
          <ActionButton label="Thử lại" onPress={() => { void refresh() }} />
        </View>
      )}

      {state.status === 'unauthenticated' && (
        <View style={[styles.statusPanel, { borderColor: colors.line, backgroundColor: colors.surface }]}>
          <Text style={styles.body}>Bạn đang đăng xuất. Bật phiên khách hoặc đăng nhập để lưu tiến độ.</Text>
          <View style={styles.actionRow}>
            <ActionButton label="Học thử ngay (Khách)" onPress={() => { void startGuestSession() }} />
            <PrimaryLink href="/account" label="Đăng nhập" secondary />
          </View>
        </View>
      )}

      <View style={{ padding: 16, borderWidth: 2, borderColor: colors.ink, borderRadius: 6, gap: 12, backgroundColor: colors.surface }}><Text style={styles.subtitle}>Hành trình của bạn ⚑</Text>{isMember ? <ResumeCard /> : <Text style={styles.body}>Chọn chặng học phù hợp với bạn.</Text>}</View>
      {state.status === 'ready' && state.path.totalCount > 0 && (
        <>
          <ProgressSummary
            completedCount={state.path.completedCount}
            totalCount={state.path.totalCount}
          />
          {state.path.nextLesson && !hasResume && (
            <PrimaryLink
              href={{ pathname: '/learn/hangeul/[slug]', params: { slug: state.path.nextLesson.slug } }}
              label={state.path.completedCount > 0 ? 'Tiếp tục học' : 'Bắt đầu học'}
            />
          )}
        </>
      )}

      <View style={{ padding: 16, gap: 8, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.surface, borderRadius: 6 }}>
        <Text style={styles.lessonTitle}>한글 · Nhập môn Hangeul</Text>
        <Text style={styles.body}>Nguyên âm, phụ âm, ghép âm tiết và quy tắc phát âm.</Text>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: colors.brandDark, fontWeight: '700' }}>{expanded ? 'Thu gọn' : 'Xem 7 bài Hangeul'} {expanded ? '−' : '+'}</Text></Pressable>
      </View>
      {expanded && (groupedLessons.length > 0 ? groupedLessons.map((group) => (
        <View key={group.id} style={{ gap: 8 }}>
          <Text accessibilityRole="header" style={styles.subtitle}>Nhóm {group.order} · {group.titleVi}</Text>
          {group.items.map((item) => (
            <LessonCard
              key={item.lesson.id}
              item={item}
              showProgress={state.status === 'ready'}
              completedCount={state.status === 'ready' ? state.path.completedCount : 0}
            />
          ))}
        </View>
      )) : (
        <Text style={styles.body}>Bài Hangeul đầu tiên đang được chuẩn bị.</Text>
      ))}

      {overview.error && <View style={styles.statusPanel}><Text style={styles.body}>Chưa tải được tiến độ giáo trình.</Text><ActionButton label="Thử lại tiến độ giáo trình" onPress={() => { void overview.refresh() }} /></View>}
      {textbookVolumes.map((volume) => {
        const summary = overview.summaries?.find((entry) => entry.volume.id === volume.id)
        const total = textbookUnits.filter((unit) => unit.volumeId === volume.id).length
        return <View key={volume.id} style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderRadius: 5, borderColor: '#172930', backgroundColor: ['#06b6c9','#67d5ef','#ffca28','#c4a4fa','#ffa4bc','#ff8894'][volume.number - 1] }}><Text style={{ color: '#172930', fontSize: 20, fontWeight: '800' }}>{volume.number}</Text></View>
          <View style={{ flex: 1, padding: 16, gap: 12, borderRadius: 6, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.surface }}>
            <Text style={{ color: colors.brandDark, fontWeight: '700' }}>Quyển {volume.number} · Tiếng Hàn tổng hợp</Text>
            <Text style={styles.subtitle}>{volume.titleVi}</Text>
            <Text style={styles.body}>{volume.subtitleVi}</Text>
            {volume.status === 'active' && total > 0 ? <>
              <Text style={styles.body}>Từ vựng · Ngữ pháp · Luyện tập</Text>
              {summary ? <ProgressSummary completedCount={summary.completedUnitCount} totalCount={total} /> : <Text style={styles.body}>{overview.error ? 'Chưa tải được tiến độ' : state.status === 'unauthenticated' ? 'Đăng nhập để xem tiến độ' : 'Đang tải tiến độ…'}</Text>}
              <PrimaryLink href={{ pathname: '/textbook/[volume]', params: { volume: volume.slug } }} label="Vào học →" />
            </> : <Text style={styles.body}>Đang chuẩn bị</Text>}
          </View>
        </View>
      })}
      <PrimaryLink href="/alphabet" label="Mở bảng chữ cái" secondary />
    </Screen>
  )
}
