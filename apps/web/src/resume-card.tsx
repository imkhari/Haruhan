import { resolveStudyResume } from '@haru/learning'
import { Link } from 'react-router'
import { lessonCatalog, textbookUnits, textbookVolumes } from './catalog'
import { useStudy } from './study-context'
export function ResumeCard() {
  const { resume, refresh } = useStudy()
  const target = resolveStudyResume(
    resume.checkpoint,
    lessonCatalog.list(),
    textbookUnits,
    textbookVolumes,
  )
  if (resume.status === 'loading')
    return (
      <section className="study-summary-action">
        <p role="status">Đang tìm vị trí học gần nhất…</p>
      </section>
    )
  if (resume.status === 'error')
    return (
      <section className="study-summary-action">
        <p role="alert">Chưa tải được bài đang học. Bạn vẫn có thể mở lộ trình bên dưới.</p>
        <button className="button button-secondary" onClick={refresh}>
          Thử tải bài đang học
        </button>
      </section>
    )
  if (!target) return null
  const url =
    target.module === 'textbook'
      ? `/textbook/${target.volumeSlug}/${target.slug}`
      : `/learn/hangeul/${target.slug}`
  const pos = resume.checkpoint?.positions[resume.checkpoint.mode]
  return (
    <section className="study-summary-action resume-card" aria-labelledby="resume-title">
      <div>
        <p className="eyebrow">{target.reviewing ? 'Ôn lại' : 'Học tiếp mỗi ngày'}</p>
        <strong id="resume-title">{target.title}</strong>
        <p>
          {target.subtitle}
          {resume.checkpoint?.intent === 'studying' && pos ? ` · Mục ${pos.ordinal + 1}` : ''}
        </p>
      </div>
      <div className="status-actions">
        <Link className="button" to={url}>
          {target.reviewing ? 'Ôn lại bài' : 'Tiếp tục học'}
        </Link>
        <Link
          className="back-link"
          to={target.module === 'textbook' ? `/textbook/${target.volumeSlug}` : '/learn'}
        >
          Danh sách bài
        </Link>
      </div>
    </section>
  )
}
