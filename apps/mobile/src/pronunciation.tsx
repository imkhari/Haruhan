import { useCallback, useEffect, useRef, useState } from 'react'
import { createAudioPlayer } from 'expo-audio'
import { useFocusEffect } from 'expo-router'
import { AppState, Linking, Pressable, Text, View } from 'react-native'
import type { AudioCredit } from '@haru/learning'
import { usePreferences } from './preferences-context'
import { useUi } from './ui'

type Playback = 'idle' | 'loading' | 'playing' | 'error'
type AudioPlayer = ReturnType<typeof createAudioPlayer>

let stopCurrent: (() => void) | undefined

export function stopPronunciation() {
  stopCurrent?.()
}

export function Pronunciation({ asset, credit, glyph }: { asset: number; credit: AudioCredit; glyph: string }) {
  const { styles } = useUi()

  const { state: preferencesState } = usePreferences()
  const audioSpeed = preferencesState.preferences.audioSpeed
  const current = useRef<{ player: AudioPlayer; unsubscribe: () => void } | null>(null)
  const [playback, setPlayback] = useState<Playback>('idle')

  useEffect(() => {
    if (current.current?.player) {
      current.current.player.setPlaybackRate(audioSpeed)
    }
  }, [audioSpeed])

  const release = useCallback(() => {
    const active = current.current
    current.current = null
    if (active) {
      active.unsubscribe()
      active.player.release()
    }
  }, [])

  const stop = useCallback(() => {
    release()
    if (stopCurrent === stop) stopCurrent = undefined
    setPlayback('idle')
  }, [release])

  useFocusEffect(useCallback(() => {
    setPlayback('idle')
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        stop()
      }
    })
    return () => {
      subscription.remove()
      if (stopCurrent === stop) stopCurrent = undefined
      release()
    }
  }, [release, stop]))

  const { licenseUrl } = credit
  const active = playback === 'loading' || playback === 'playing'

  function togglePlayback() {
    if (active) {
      stop()
      return
    }

    stopPronunciation()
    stopCurrent = stop
    setPlayback('loading')
    try {
      const player = createAudioPlayer(asset)
      current.current = { player, unsubscribe: () => {} }
      const events = player.addListener('playbackStatusUpdate', (status) => {
        if (current.current?.player !== player) return
        if (status.error) {
          release()
          setPlayback('error')
        }
        else if (status.didJustFinish) stop()
        else if (status.playing) setPlayback('playing')
        else if (status.isBuffering) setPlayback('loading')
        else if (status.isLoaded && !status.playing) setPlayback((phase) => phase === 'playing' ? 'idle' : phase)
      })
      current.current.unsubscribe = () => events.remove()
      player.setPlaybackRate(audioSpeed)
      player.play()
    } catch {
      release()
      setPlayback('error')
    }
  }

  const label = active ? 'Dừng nghe' : credit.testOnly ? 'Nghe âm thử' : 'Nghe phát âm'
  const status = {
    idle: '',
    loading: 'Đang tải âm thanh…',
    playing: 'Đang phát âm thanh.',
    error: 'Không phát được audio. Bạn có thể thử lại.',
  }[playback]

  return (
    <View style={{ gap: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} cho ${glyph}`}
        onPress={togglePlayback}
        style={styles.button}
      >
        <Text style={styles.buttonText}>{label}</Text>
      </Pressable>
      {status ? <Text accessibilityLiveRegion="polite" style={styles.body}>{status}</Text> : null}
      {credit.testOnly ? <Text style={styles.body}>Âm thử kỹ thuật. Dùng để kiểm tra nút nghe.</Text> : credit.synthetic ? null : (
        <Text style={styles.body}>
          Audio của{' '}
          <Text style={styles.textLink} accessibilityRole="link" onPress={() => { void Linking.openURL(credit.sourceUrl).catch(() => {}) }}>{credit.author}</Text>
          {' · '}{licenseUrl ? (
            <Text style={styles.textLink} accessibilityRole="link" onPress={() => { void Linking.openURL(licenseUrl).catch(() => {}) }}>{credit.license}</Text>
          ) : credit.license}
          {credit.changes && ` · ${credit.changes}`}
        </Text>
      )}
    </View>
  )
}
