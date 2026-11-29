import { useRef, useState } from 'react'
import { useAccount } from './account-provider'

export function useAccountActions(startGoogle: () => Promise<void>, importGuestProgress: () => Promise<number>) {
  const auth = useAccount()
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [code, setCode] = useState('')
  const [confirmImport, setConfirmImport] = useState(false)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ text: string; error: boolean }>()
  const pending = useRef(false)

  async function run(action: () => Promise<void>) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setStatus(undefined)
    try {
      await action()
    } catch (error) {
      setStatus({ error: true, text: error instanceof Error ? error.message : 'Có lỗi. Vui lòng thử lại.' })
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function sendCode() {
    const address = email.trim()
    return run(async () => {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) throw new Error('Nhập địa chỉ email hợp lệ.')
      await auth.sendEmailCode(address)
      setSentTo(address)
      setCode('')
      setStatus({ text: 'Đã gửi mã. Kiểm tra hộp thư của bạn.', error: false })
    })
  }

  function verifyCode() {
    return run(async () => {
      if (!/^\d{6}$/.test(code.trim())) throw new Error('Nhập mã xác minh gồm 6 chữ số.')
      await auth.verifyEmailCode(sentTo, code)
    })
  }

  function importProgress() {
    return run(async () => {
      if (!confirmImport) return
      const count = await importGuestProgress()
      setConfirmImport(false)
      setStatus({
        text: count ? `Đã nhập tiến độ của ${count} bài vào tài khoản.` : 'Thiết bị chưa có tiến độ khách để nhập.',
        error: false,
      })
    })
  }

  return {
    email, setEmail, sentTo, editEmail: () => { setSentTo(''); setStatus(undefined) },
    code, setCode, busy, status, sendCode, verifyCode, confirmImport, setConfirmImport, importProgress,
    startGoogle: () => run(startGoogle),
    signOut: () => run(auth.signOut),
  }
}
