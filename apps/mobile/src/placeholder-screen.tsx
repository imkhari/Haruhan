import { StyleSheet, Text, View } from 'react-native'
import { PrimaryLink, Screen, colors, styles } from './ui'

export function ModulePlaceholderScreen({
  title,
  subtitle,
  plannedFocus,
}: {
  title: string
  subtitle: string
  plannedFocus: string
}) {
  return (
    <Screen>
      <View style={[styles.badge, styles.badgeTodo]}>
        <Text style={[styles.badgeText, styles.badgeTodoText]}>Sắp ra mắt</Text>
      </View>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      <Text style={styles.body}>{subtitle}</Text>
      <View style={[styles.statusPanel, localStyles.card]}>
        <Text style={styles.body}>{plannedFocus}</Text>
        <View style={styles.actionRow}>
          <PrimaryLink href="/learn" label="Học Chặng 1: Hangeul" />
          <PrimaryLink href="/" label="Về trang chủ" secondary />
        </View>
      </View>
    </Screen>
  )
}

const localStyles = StyleSheet.create({
  card: {
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
})
