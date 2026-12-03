import { ApiRequestError } from './api'
import { useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import { useSession } from './session-context'
import { ActionButton, useUi } from './ui'

export function DeleteAccount() {
  const { colors, styles } = useUi()

  const { deleteAccount, checkSession } = useSession()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit() {
    if (busy) return
    if (confirmation !== 'XÓA') { setError('Hãy gõ XÓA để xác nhận.'); return }
    setBusy(true); setError('')
    try { await deleteAccount(password, confirmation) }
    catch (e) { if (e instanceof ApiRequestError && e.status === 401) { await checkSession(); return }; setError(e instanceof Error ? e.message : 'Chưa xác minh được kết quả xóa.') }
    finally { setBusy(false) }
  }
  async function check() {
    setBusy(true)
    try { await checkSession(); setError('Nếu phiên còn hoạt động, tài khoản vẫn có thể truy cập. Bạn có thể thử lại yêu cầu xóa.') }
    catch { setError('Chưa thể kiểm tra trạng thái. Hãy kiểm tra kết nối rồi thử lại.') }
    finally { setBusy(false) }
  }
  const input = { minHeight: 48, borderWidth: 1, borderColor: colors.line, padding: 12, color: colors.ink }
  return <View style={styles.statusPanel}>
    <Text accessibilityRole="header" style={styles.lessonTitle}>Xóa tài khoản</Text>
    <Text style={styles.body}>Xóa vĩnh viễn tài khoản, tiến độ, cài đặt và lịch ôn tập. Không thể khôi phục dữ liệu này.</Text>
    {!open ? <ActionButton label="Tôi muốn xóa tài khoản" secondary onPress={() => setOpen(true)} /> : <>
      <Text style={styles.body}>Mật khẩu để xóa tài khoản</Text>
      <TextInput autoFocus accessibilityLabel="Mật khẩu để xóa tài khoản" style={input} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={128} editable={!busy} value={password} onChangeText={setPassword} />
      <Text style={styles.body}>Gõ XÓA để xác nhận</Text>
      <TextInput accessibilityLabel="Gõ XÓA để xác nhận" style={input} autoCorrect={false} editable={!busy} value={confirmation} onChangeText={setConfirmation} />
      <ActionButton label={busy ? 'Đang xử lý…' : 'Xóa vĩnh viễn tài khoản'} disabled={busy} onPress={() => { void submit() }} />
      <ActionButton label="Hủy xóa tài khoản" secondary disabled={busy} onPress={() => { setOpen(false); setPassword(''); setConfirmation(''); setError('') }} />
    </>}
    {!!error && <><Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.body}>{error}</Text><ActionButton label="Kiểm tra trạng thái tài khoản" secondary disabled={busy} onPress={() => { void check() }} /></>}
  </View>
}
