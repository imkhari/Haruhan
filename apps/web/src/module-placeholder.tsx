import { Link } from 'react-router'

export function ModulePlaceholderPage({
  title,
  subtitle,
  plannedFocus,
}: {
  title: string
  subtitle: string
  plannedFocus: string
}) {
  return (
    <section className="page-content placeholder-page" aria-labelledby="placeholder-title">
      <p className="pill pill-upcoming">Sắp ra mắt</p>
      <h1 id="placeholder-title">{title}</h1>
      <p className="placeholder-subtitle">{subtitle}</p>
      <div className="status-panel">
        <p>{plannedFocus}</p>
        <div className="status-actions">
          <Link className="button" to="/learn">
            Học Chặng 1: Hangeul
          </Link>
          <Link className="button button-secondary" to="/">
            Về trang chủ
          </Link>
        </div>
      </div>
    </section>
  )
}
