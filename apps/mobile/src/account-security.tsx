import { ApiRequestError } from './api'
import { useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import { useSession } from './session-context'
import { ActionButton, useUi } from './ui'

export function AccountSecurity() {
  const { colors, styles } = useUi()

  const { apiClient, checkSession, handleUnauthorized } = useSession()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null)
  async function verifySession() {
    if (busy) return
    setBusy(true)
    try {
      await checkSession()
      setMessage({ error: false, text: 'Phiên này còn hoạt động. Nếu lần đổi mật khẩu bị mất phản hồi, hãy thử đăng nhập bằng mật khẩu mới trước khi đổi lại.' })
    } catch (error) {
      setMessage({ error: true, text: error instanceof Error ? error.message : 'Chưa kiểm tra được phiên.' })
    } finally { setBusy(false) }
  }
  async function perform(changePassword: boolean) {
    if (busy) return
    if (changePassword && (newPassword.length < 8 || newPassword !== confirmation)) {
      setMessage({ error: true, text: 'Mật khẩu mới cần ít nhất 8 ký tự và hai lần nhập phải khớp.' }); return
    }
    setBusy(true); setMessage(null)
    try {
      if (changePassword) await apiClient.changePassword(currentPassword, newPassword)
      else await apiClient.logoutOtherSessions()
      setCurrentPassword(''); setNewPassword(''); setConfirmation('')
      setMessage({ error: false, text: changePassword ? 'Đã đổi mật khẩu và đăng xuất các thiết bị khác. Thiết bị này vẫn đăng nhập.' : 'Đã đăng xuất các thiết bị khác.' })
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) { handleUnauthorized(); return } setMessage({ error: true, text: error instanceof Error ? error.message : 'Chưa xử lý được yêu cầu.' }) }
    finally { setBusy(false) }
  }
  return <View style={styles.statusPanel}>
    <Text accessibilityRole="header" style={styles.lessonTitle}>Bảo mật tài khoản</Text>
    <Text style={styles.body}>Đổi mật khẩu sẽ đăng xuất các thiết bị khác và giữ nguyên tiến độ.</Text>
    <Text style={styles.body}>Mật khẩu hiện tại</Text>
    <TextInput accessibilityLabel="Mật khẩu hiện tại" style={{ minHeight: 48, borderWidth: 1, borderColor: colors.line, padding: 12, borderRadius: 8, color: colors.ink }} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={128} editable={!busy} value={currentPassword} onChangeText={setCurrentPassword} />
    <Text style={styles.body}>Mật khẩu mới</Text>
    <TextInput accessibilityLabel="Mật khẩu mới" style={{ minHeight: 48, borderWidth: 1, borderColor: colors.line, padding: 12, borderRadius: 8, color: colors.ink }} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={128} editable={!busy} value={newPassword} onChangeText={setNewPassword} />
    <Text style={styles.body}>Nhập lại mật khẩu mới</Text>
    <TextInput accessibilityLabel="Nhập lại mật khẩu mới" style={{ minHeight: 48, borderWidth: 1, borderColor: colors.line, padding: 12, borderRadius: 8, color: colors.ink }} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={128} editable={!busy} value={confirmation} onChangeText={setConfirmation} />
    <ActionButton label={busy ? 'Đang xử lý…' : 'Đổi mật khẩu'} disabled={busy} onPress={() => { void perform(true) }} />
    <ActionButton label="Đăng xuất các thiết bị khác" secondary disabled={busy} onPress={() => { void perform(false) }} />
    {message?.error && <ActionButton label="Kiểm tra phiên đăng nhập" secondary disabled={busy} onPress={() => { void verifySession() }} />}
    {message && <Text accessibilityRole={message.error ? 'alert' : undefined} accessibilityLiveRegion="polite" style={styles.body}>{message.text}</Text>}
  </View>
}
