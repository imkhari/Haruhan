import { resolveStudyResume } from '@haru/learning'
import { Text, View } from 'react-native'
import { lessonCatalog, textbookUnits, textbookVolumes } from './catalog'
import { useStudy } from './study-context'
import { ActionButton, PrimaryLink, useUi } from './ui'
export function ResumeCard() {
  const { styles } = useUi()

  const { resume, refresh } = useStudy()
  const target = resolveStudyResume(
    resume.checkpoint,
    lessonCatalog.list(),
    textbookUnits,
    textbookVolumes,
  )
  if (resume.status === 'loading')
    return (
      <Text accessibilityLiveRegion="polite" style={styles.body}>
        Đang tìm vị trí học gần nhất…
      </Text>
    )
  if (resume.status === 'error')
    return (
      <View style={{ gap: 8 }}>
        <Text style={styles.body}>Chưa tải được bài đang học. Bạn vẫn có thể mở lộ trình.</Text>
        <ActionButton label="Thử tải bài đang học" onPress={refresh} />
      </View>
    )
  if (!target) return null
  const position = resume.checkpoint?.positions[resume.checkpoint.mode]
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.sample}>Học tiếp mỗi ngày</Text>
      <Text accessibilityRole="header" style={styles.subtitle}>
        {target.title}
      </Text>
      <Text style={styles.body}>{target.subtitle}{resume.checkpoint?.intent === 'studying' && position ? ` · Mục ${position.ordinal + 1}` : ''}</Text>
      {target.module === 'textbook' ? (
        <PrimaryLink
          href={{
            pathname: '/textbook/[volume]/[slug]',
            params: { volume: target.volumeSlug!, slug: target.slug, resume: '1' },
          }}
          label={target.reviewing ? 'Ôn lại bài' : 'Tiếp tục học'}
        />
      ) : (
        <PrimaryLink
          href={{ pathname: '/learn/hangeul/[slug]', params: { slug: target.slug, resume: '1' } }}
          label={target.reviewing ? 'Ôn lại bài' : 'Tiếp tục học'}
        />
      )}
      <PrimaryLink
        href={target.module === 'textbook' ? {pathname: '/textbook/[volume]', params: {volume: target.volumeSlug!}} : '/learn'}
        label="Danh sách bài"
        secondary
      />
    </View>
  )
}
