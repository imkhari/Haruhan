import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { AuthClient } from './client'

type Account = { id: string; email?: string }
type AccountContext = {
  client: AuthClient | null
  account: Account | null
  sendEmailCode: (email: string) => Promise<void>
  verifyEmailCode: (email: string, code: string) => Promise<void>
  startGoogle: (redirectTo: string) => Promise<string>
  finishGoogle: (code: string, flowId?: string) => Promise<void>
  signOut: () => Promise<void>
}

const Context = createContext<AccountContext | null>(null)

export function AccountProvider({
  client, children, fallback,
}: { client: AuthClient | null; children: ReactNode; fallback: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null)
  const [ready, setReady] = useState(client === null)
  const exchange = useRef<{ code: string; result: Promise<void> } | null>(null)

  useEffect(() => {
    if (!client) return
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      setAccount(session ? { id: session.user.id, email: session.user.email } : null)
      setReady(true)
    })
    return () => subscription.unsubscribe()
  }, [client])

  function auth() {
    if (!client) throw new Error('Chưa cấu hình kết nối tài khoản cho Haru.')
    return client.auth
  }

  async function sendEmailCode(email: string) {
    const { error } = await auth().signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } })
    if (error) throw new Error('Không gửi được mã. Kiểm tra email và thử lại sau.')
  }

  async function verifyEmailCode(email: string, code: string) {
    const { error } = await auth().verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    if (error) throw new Error('Mã xác minh chưa đúng hoặc đã hết hạn.')
  }

  async function startGoogle(redirectTo: string) {
    if (!globalThis.crypto?.subtle || typeof TextEncoder === 'undefined') {
      throw new Error('Thiết bị cần kết nối an toàn hỗ trợ đăng nhập Google.')
    }
    const { data, error } = await auth().signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true },
    })
    if (error || !data.url) throw new Error('Không mở được đăng nhập Google. Vui lòng thử lại.')
    return data.url
  }

  function finishGoogle(code: string, flowId?: string) {
    if (exchange.current?.code === code) return exchange.current.result
    const result = auth().exchangeCodeForSession(code, { flowId }).then(({ error }) => {
      if (error) throw new Error('Không hoàn tất được đăng nhập Google. Vui lòng thử lại.')
    })
    exchange.current = { code, result }
    return result
  }

  async function signOut() {
    const { error } = await auth().signOut({ scope: 'local' })
    if (error) throw new Error('Không đăng xuất được. Vui lòng thử lại.')
  }

  if (!ready) return fallback

  return (
    <Context.Provider value={{ client, account, sendEmailCode, verifyEmailCode, startGoogle, finishGoogle, signOut }}>
      {children}
    </Context.Provider>
  )
}

export function useAccount() {
  const context = useContext(Context)
  if (!context) throw new Error('useAccount requires AccountProvider.')
  return context
}
