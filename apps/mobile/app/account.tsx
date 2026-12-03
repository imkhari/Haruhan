import { DeleteAccount } from '../src/delete-account'
import { useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { AccountSecurity } from '../src/account-security'
import { useSession } from '../src/session-context'
import { ActionButton, PrimaryLink, Screen, useUi, withInterfaceFont } from '../src/ui'

type AuthMode = 'register' | 'login'

export default function AccountScreen() {
  const { colors, styles } = useUi()
  const accountStyle = makeaccountStyle(colors)

  const {
    state,
    retryConnection,
    startGuestSession,
    registerAccount,
    loginAccount,
    logoutAccount,
  } = useSession()

  const [mode, setMode] = useState<AuthMode>('register')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null)

  async function handleSubmit() {
    if (busy) return
    if (mode === 'register' && password !== confirmation) { setStatus({ error: true, text: 'Hai mật khẩu chưa khớp.' }); return }
    setBusy(true)
    setStatus(null)
    try {
      if (mode === 'register') {
        await registerAccount(email, password)
        setStatus({ error: false, text: 'Đã tạo tài khoản. Tiến độ học thử được giữ nguyên.' })
      } else {
        await loginAccount(email, password)
        setStatus({ error: false, text: 'Đăng nhập thành công.' })
      }
      setPassword('')
      setConfirmation('')
    } catch (error) {
      setStatus({
        error: true,
        text: error instanceof Error ? error.message : 'Không xử lý được yêu cầu tài khoản.',
      })
    } finally {
      setBusy(false)
    }
  }

  async function handleLogout() {
    if (busy) return
    setBusy(true)
    setStatus(null)
    try {
      await logoutAccount()
      setStatus({ error: false, text: 'Đã đăng xuất.' })
    } catch (error) {
      setStatus({
        error: true,
        text: error instanceof Error ? error.message : 'Chưa thể đăng xuất.',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Tài khoản Haru</Text>

      {state.status === 'loading' && (
        <Text accessibilityLiveRegion="polite" style={styles.body}>Đang kiểm tra phiên với máy chủ…</Text>
      )}

      {state.status === 'error' && (
        <View style={[styles.statusPanel, styles.statusPanelError]}>
          <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>⚠ {state.errorMessage}</Text>
          <ActionButton label="Thử lại" onPress={() => { void retryConnection() }} />
        </View>
      )}

      {state.status === 'ready' && !state.user.isGuest && (
        <View style={accountStyle.panel}>
          <Text style={styles.body}>✓ Đang đăng nhập bằng {state.user.email}.</Text>
          <Text style={styles.body}>Tiến độ và cài đặt được lưu theo tài khoản của bạn.</Text>
          <ActionButton label={busy ? 'Đang đăng xuất…' : 'Đăng xuất'} secondary disabled={busy} onPress={() => { void handleLogout() }} />
        </View>
      )}

      {state.status === 'ready' && !state.user.isGuest && <><AccountSecurity /><DeleteAccount /></>}
      {(state.status === 'signed_out' || (state.status === 'ready' && state.user.isGuest)) && (
        <View style={accountStyle.panel}>
          {state.status === 'ready' && state.user.isGuest ? (
            <Text style={styles.body}>
              Bạn đang dùng phiên khách. Tạo tài khoản để lưu tiến độ lâu dài trên nhiều thiết bị.
            </Text>
          ) : (
            <>
              <Text style={styles.body}>Bạn đã đăng xuất hoặc phiên hết hạn. Đăng nhập lại để mở tiến độ tài khoản; học thử sẽ tạo phiên khách riêng.</Text>
              <ActionButton label="Tiếp tục học thử (Khách)" secondary disabled={busy} onPress={() => { void startGuestSession() }} />
            </>
          )}

          <View style={styles.actionRow}>
            <ActionButton
              label="Đăng ký"
              disabled={busy}
              secondary={mode !== 'register'}
              onPress={() => {
                setMode('register'); setPassword(''); setConfirmation('')
                setStatus(null)
              }}
            />
            <ActionButton
              label="Đăng nhập"
              disabled={busy}
              secondary={mode !== 'login'}
              onPress={() => {
                setMode('login'); setPassword(''); setConfirmation('')
                setStatus(null)
              }}
            />
          </View>

          <Text style={styles.lessonTitle}>Email</Text>
          <TextInput
            accessibilityLabel="Email"
            style={accountStyle.input}
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            autoComplete="email"
            keyboardType="email-address"
            editable={!busy}
            value={email}
            onChangeText={setEmail}
            placeholder="ban@example.com"
          />

          <Text style={styles.lessonTitle}>Mật khẩu (tối thiểu 8 ký tự)</Text>
          <TextInput
            accessibilityLabel="Mật khẩu"
            style={accountStyle.input}
            secureTextEntry={!showPassword}
            maxLength={128}
            autoCapitalize="none"
            autoCorrect={false}
            editable={!busy}
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
          />

          <ActionButton label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} secondary onPress={() => setShowPassword(!showPassword)} />
          {mode === 'register' && <><Text style={styles.body}>Nhập lại mật khẩu</Text><TextInput accessibilityLabel="Nhập lại mật khẩu" style={accountStyle.input} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={128} editable={!busy} value={confirmation} onChangeText={setConfirmation} /></>}
          {mode === 'login' && <Text style={styles.body}>Đăng nhập mở tiến độ tài khoản có sẵn, không tự gộp tiến độ khách. Khôi phục mật khẩu qua email chưa được hỗ trợ trong bản thử nghiệm.</Text>}
          <ActionButton
            label={busy ? 'Đang xử lý…' : mode === 'register' ? 'Tạo tài khoản Haru' : 'Đăng nhập'}
            disabled={busy}
            onPress={() => { void handleSubmit() }}
          />
        </View>
      )}

      {status && (
        <Text accessibilityRole={status.error ? 'alert' : undefined} accessibilityLiveRegion="polite" style={status.error ? styles.statusErrorText : styles.statusSuccessText}>
          {status.text}
        </Text>
      )}

      <PrimaryLink href="/learn" label="Về lộ trình" secondary />
    </Screen>
  )
}

const makeaccountStyle = (colors: ReturnType<typeof useUi>['colors']) => withInterfaceFont(StyleSheet.create({
  panel: { gap: 12, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  input: { minHeight: 48, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.line, color: colors.ink, fontSize: 16 },
}), colors.fontFamily)
