import { useEffect, useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Text } from 'react-native'
import { useAccount } from '@haru/account'
import { PrimaryLink, Screen, styles } from '../../src/ui'

export default function AuthCallback() {
  const { code, sb_flow_id: flowId } = useLocalSearchParams<{ code?: string; sb_flow_id?: string }>()
  const router = useRouter()
  const { finishGoogle, account } = useAccount()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (account) {
      router.replace('/account')
      return
    }
    if (typeof code !== 'string') return
    let active = true
    void finishGoogle(code, typeof flowId === 'string' ? flowId : undefined).then(() => {
      if (active) router.replace('/account')
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [account, code, finishGoogle, flowId, router])

  return (
    <Screen>
      <Text style={styles.body} accessibilityLiveRegion="polite">
        {failed || !code ? 'Không hoàn tất được đăng nhập Google.' : 'Đang hoàn tất đăng nhập…'}
      </Text>
      <PrimaryLink href="/account" label="Về tài khoản" />
    </Screen>
  )
}
