import type { CheckpointState, createCheckpointWriter } from '@haru/learning'
import { Text, View } from 'react-native'
import { ActionButton, useUi } from './ui'
export function CheckpointNotice({
  tracking,
}: {
  tracking: { state: CheckpointState; writer: ReturnType<typeof createCheckpointWriter> }
}) {
  const { styles } = useUi()

  const { state, writer } = tracking
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityLiveRegion="polite" style={styles.body}>
        {state.status === 'loading'
          ? 'Đang tải vị trí học…'
          : (state.error ??
            (state.pending
              ? 'Đang lưu vị trí…'
              : state.saved
                ? 'Vị trí đã lưu. Khi quay lại, bạn sẽ tiếp tục từ đây.'
                : 'Vị trí sẽ được lưu khi bạn chuyển mục học.'))}
      </Text>
      {(state.status === 'error' || state.status === 'conflict') && (
        <>
          <ActionButton
            label="Tải vị trí mới"
            secondary
            onPress={() => {
              void writer.reload()
            }}
          />
          <ActionButton
            label={state.status === 'conflict' ? 'Lưu vị trí đang học' : 'Kiểm tra và thử lưu lại'}
            onPress={() => {
              void writer.retry(state.status === 'conflict')
            }}
          />
        </>
      )}
    </View>
  )
}
