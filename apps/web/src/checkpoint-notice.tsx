import type { CheckpointState, createCheckpointWriter } from '@haru/learning'
export function CheckpointNotice({
  tracking,
}: {
  tracking: { state: CheckpointState; writer: ReturnType<typeof createCheckpointWriter> }
}) {
  const { state, writer } = tracking
  return (
    <aside className="checkpoint-notice" aria-label="Vị trí học">
      <p role="status">
        {state.status === 'loading'
          ? 'Đang tải vị trí học…'
          : (state.error ??
            (state.pending
              ? 'Đang lưu vị trí…'
              : state.saved
                ? 'Vị trí đã lưu. Khi quay lại, bạn sẽ tiếp tục từ đây.'
                : 'Vị trí sẽ được lưu khi bạn chuyển mục học.'))}
      </p>
      {(state.status === 'error' || state.status === 'conflict') && (
        <div className="status-actions">
          <button
            type="button"
            className="button button-secondary button-compact"
            onClick={() => {
              void writer.reload()
            }}
          >
            Tải vị trí mới
          </button>
          <button
            type="button"
            className="button button-compact"
            onClick={() => {
              void writer.retry(state.status === 'conflict')
            }}
          >
            {state.status === 'conflict' ? 'Lưu vị trí đang học' : 'Kiểm tra và thử lưu lại'}
          </button>
        </div>
      )}
    </aside>
  )
}
