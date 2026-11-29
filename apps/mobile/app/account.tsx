import { StyleSheet, Text, TextInput, View } from 'react-native'
import Constants from 'expo-constants'
import * as WebBrowser from 'expo-web-browser'
import { useAccount, useAccountActions } from '@haru/account'
import { googleCallback } from '../src/auth-client'
import { useLearning } from '../src/learning-context'
import { ActionButton, PrimaryLink, Screen, colors, styles } from '../src/ui'

export default function AccountScreen() {
  const auth = useAccount()
  const { importGuestProgress } = useLearning()
  const googleEnabled = process.env.EXPO_PUBLIC_SUPABASE_GOOGLE_ENABLED === 'true'
  const canUseGoogle = Constants.executionEnvironment !== 'storeClient'
  const actions = useAccountActions(async () => {
    const url = await auth.startGoogle(googleCallback)
    const result = await WebBrowser.openAuthSessionAsync(url, googleCallback)
    if (result.type !== 'success') return
    const callback = new URL(result.url)
    const code = callback.searchParams.get('code')
    if (callback.protocol !== 'haru:' || callback.host !== 'auth' || callback.pathname !== '/callback' || !code) {
      throw new Error('Không nhận được mã đăng nhập Google. Vui lòng thử lại.')
    }
    await auth.finishGoogle(code, callback.searchParams.get('sb_flow_id') ?? undefined)
  }, importGuestProgress)

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Tài khoản Haru</Text>
      {!auth.client ? (
        <Text style={styles.body}>Bạn có thể học với tư cách khách. Đăng nhập sẽ khả dụng khi cấu hình Supabase.</Text>
      ) : auth.account ? (
        <View style={accountStyle.panel}>
          <Text style={styles.body}>Đã đăng nhập{auth.account.email ? ` bằng ${auth.account.email}` : ''}.</Text>
          <Text style={styles.body}>Tiến độ mới được lưu vào tài khoản này.</Text>
          {actions.confirmImport ? (
            <>
              <Text style={styles.body}>Chỉ nhập nếu tiến độ khách trên thiết bị này là của bạn. Bản lưu khách sẽ được giữ lại.</Text>
              <ActionButton label="Xác nhận nhập" disabled={actions.busy} onPress={() => void actions.importProgress()} />
              <ActionButton label="Hủy" secondary disabled={actions.busy} onPress={() => actions.setConfirmImport(false)} />
            </>
          ) : <ActionButton label="Nhập tiến độ khách" disabled={actions.busy} onPress={() => actions.setConfirmImport(true)} />}
          <ActionButton label="Đăng xuất" secondary disabled={actions.busy} onPress={() => void actions.signOut()} />
        </View>
      ) : (
        <View style={accountStyle.panel}>
          <Text style={styles.body}>Đăng nhập để xem tiến độ trên các thiết bị của bạn.</Text>
          {googleEnabled && (
            canUseGoogle
              ? <ActionButton label="Tiếp tục với Google" secondary disabled={actions.busy} onPress={() => void actions.startGoogle()} />
              : <Text style={styles.body}>Đăng nhập Google dùng bản development build hoặc bản cài Haru.</Text>
          )}
          {actions.sentTo ? (
            <>
              <Text style={styles.body}>Mã xác minh gửi đến {actions.sentTo}.</Text>
              <Text style={styles.body}>Mã xác minh</Text>
              <TextInput accessibilityLabel="Mã xác minh" style={accountStyle.input} keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} editable={!actions.busy} value={actions.code} onChangeText={actions.setCode} />
              <ActionButton label="Đăng nhập" disabled={actions.busy} onPress={() => void actions.verifyCode()} />
              <ActionButton label="Gửi lại mã" secondary disabled={actions.busy} onPress={() => void actions.sendCode()} />
              <ActionButton label="Đổi email" secondary disabled={actions.busy} onPress={actions.editEmail} />
            </>
          ) : (
            <>
              <Text style={styles.body}>Email</Text>
              <TextInput accessibilityLabel="Email" style={accountStyle.input} autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="email" keyboardType="email-address" editable={!actions.busy} value={actions.email} onChangeText={actions.setEmail} />
              <ActionButton label="Gửi mã đăng nhập" disabled={actions.busy} onPress={() => void actions.sendCode()} />
            </>
          )}
        </View>
      )}
      {actions.status && <Text accessibilityRole={actions.status.error ? 'alert' : undefined} accessibilityLiveRegion="polite" style={styles.body}>{actions.status.text}</Text>}
      <PrimaryLink href="/learn" label="Về lộ trình" secondary />
    </Screen>
  )
}

const accountStyle = StyleSheet.create({
  panel: { gap: 12, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  input: { minHeight: 48, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.line, color: colors.ink, fontSize: 16 },
})
