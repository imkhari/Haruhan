import { useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { useSession } from '../src/session-context'
import { ActionButton, PrimaryLink, Screen, colors, styles } from '../src/ui'

type AuthMode = 'register' | 'login'

export default function AccountScreen() {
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
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null)

  async function handleSubmit() {
    if (busy) return
    setBusy(true)
    setStatus(null)
    try {
      if (mode === 'register') {
        await registerAccount(email, password)
        setStatus({ error: false, text: 'Đã đăng ký và đồng bộ tài khoản với PostgreSQL.' })
      } else {
        await loginAccount(email, password)
        setStatus({ error: false, text: 'Đăng nhập thành công.' })
      }
      setPassword('')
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
          <Text style={styles.body}>Tiến độ và cài đặt học tập được lưu trực tiếp trong PostgreSQL.</Text>
          <ActionButton label={busy ? 'Đang đăng xuất…' : 'Đăng xuất'} secondary disabled={busy} onPress={() => { void handleLogout() }} />
        </View>
      )}

      {(state.status === 'signed_out' || (state.status === 'ready' && state.user.isGuest)) && (
        <View style={accountStyle.panel}>
          {state.status === 'ready' && state.user.isGuest ? (
            <Text style={styles.body}>
              Bạn đang dùng phiên khách trên máy chủ PostgreSQL. Tạo tài khoản để lưu tiến độ lâu dài trên nhiều thiết bị.
            </Text>
          ) : (
            <>
              <Text style={styles.body}>Bạn đang ở trạng thái đăng xuất.</Text>
              <ActionButton label="Tiếp tục học thử (Khách)" secondary disabled={busy} onPress={() => { void startGuestSession() }} />
            </>
          )}

          <View style={styles.actionRow}>
            <ActionButton
              label="Đăng ký"
              secondary={mode !== 'register'}
              onPress={() => {
                setMode('register')
                setStatus(null)
              }}
            />
            <ActionButton
              label="Đăng nhập"
              secondary={mode !== 'login'}
              onPress={() => {
                setMode('login')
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
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            editable={!busy}
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
          />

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

const accountStyle = StyleSheet.create({
  panel: { gap: 12, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  input: { minHeight: 48, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.line, color: colors.ink, fontSize: 16 },
})
