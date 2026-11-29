import { searchGrammar } from '@haru/learning'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { textbookUnits, textbookVolumes } from './catalog'
import { usePreferences } from './preferences-context'

export function GrammarPage() {
  const { volume: volumeSlug, unit: unitSlug, point: pointId } = useParams()
  const { state: { preferences } } = usePreferences()
  const [query, setQuery] = useState('')
  const results = useMemo(() => searchGrammar(textbookUnits, query), [query])
  const volume = textbookVolumes.find((item) => item.slug === volumeSlug)
  const units = textbookUnits.filter((item) => item.volumeId === volume?.id).sort((a, b) => a.order - b.order)
  const unit = units.find((item) => item.slug === unitSlug)
  const point = unit?.grammar.find((item) => item.id === pointId)
  const unitUrl = (slug: string) => `/grammar/${volumeSlug}/${slug}`
  const pointUrl = (vol: string, slug: string, id: string) => `/grammar/${vol}/${slug}/${id}`
  const back = (to: string, label: string) => <Link className="back-link" to={to}>‹ {label}</Link>

  if ((volumeSlug && !volume) || (unitSlug && !unit) || (pointId && !point)) return <section className="page-content"><h1>Không tìm thấy nội dung ngữ pháp</h1><Link to="/grammar">Về ngữ pháp</Link></section>

  return <section className="page-content grammar-explorer" aria-labelledby="grammar-heading">
    {point && unit && volume ? <>
      {back(unitUrl(unit.slug), `Bài ${unit.order}: ${unit.titleVi}`)}
      <header className="grammar-intro"><p className="eyebrow">{volume.titleVi} · Bài {unit.order} · Mẫu {point.order}</p><h1 id="grammar-heading" lang="ko">{point.pattern}</h1><p className="page-lead">{point.titleVi}</p></header>
      <div className="grammar-detail-grid"><article className="grammar-panel"><span className="grammar-tag">Cấu trúc</span><p className="grammar-pattern" lang="ko">{point.pattern}</p></article><article className="grammar-panel"><span className="grammar-tag">Cách dùng</span><p>{point.explanationVi}</p></article></div>
      <h2>Ví dụ</h2><div className="grammar-detail-grid">{point.examples.map((example) => <article className="grammar-panel grammar-example" key={example.korean}><p lang="ko" className="grammar-example-ko">{example.korean}</p>{preferences.showRomanization && example.romanization && <p className="lesson-note">{example.romanization}</p>}<p>{example.vietnamese}</p></article>)}</div>
      <p className="lesson-note">Bài tập riêng cho mẫu này đang được chuẩn bị.</p><Link className="button button-secondary" to={`/textbook/${volume.slug}/${unit.slug}`}>Mở bài giáo trình</Link>
    </> : unit && volume ? <>
      {back(`/grammar/${volume.slug}`, volume.titleVi)}<header className="grammar-intro"><p className="eyebrow">Bài {unit.order} · {unit.grammar.length} mẫu ngữ pháp</p><h1 id="grammar-heading">{unit.titleVi}</h1><p className="page-lead" lang="ko">{unit.titleKo}</p></header>
      <div className="grammar-grid">{unit.grammar.map((item) => <Link className="grammar-tile" key={item.id} to={pointUrl(volume.slug, unit.slug, item.id)}><span className="grammar-tag">Mẫu {item.order}</span><strong className="grammar-pattern" lang="ko">{item.pattern}</strong><h2>{item.titleVi}</h2>{item.examples[0] && <div className="grammar-example"><span lang="ko">{item.examples[0].korean}</span><span>{item.examples[0].vietnamese}</span></div>}<span className="grammar-more">Xem cách dùng →</span></Link>)}</div>
    </> : volume ? <>
      {back('/grammar', 'Danh sách giáo trình')}<header className="grammar-intro"><p className="eyebrow">Quyển {volume.number} · {volume.levelLabel}</p><h1 id="grammar-heading">{volume.titleVi}</h1><p className="page-lead">Chọn một bài để khám phá các cấu trúc ngữ pháp.</p></header>
      {units.length ? <div className="grammar-grid">{units.map((item) => <Link className="grammar-tile grammar-unit-tile" key={item.id} to={unitUrl(item.slug)}><span className="grammar-number">{item.order}</span><div><h2>{item.titleVi}</h2><p lang="ko">{item.titleKo}</p><p className="lesson-note">{item.grammar.length} mẫu ngữ pháp</p><span className="grammar-more">Xem bài →</span></div></Link>)}</div> : <p className="status-panel">Giáo trình này đang được chuẩn bị.</p>}
    </> : <>
      <header className="grammar-intro"><p className="eyebrow">HỌC THEO GIÁO TRÌNH</p><h1 id="grammar-heading">Ngữ pháp tiếng Hàn</h1><p className="page-lead">Tìm hiểu từng cấu trúc và học theo nhịp của bạn.</p></header>
      <div className="grammar-search"><label htmlFor="grammar-query">Tìm mẫu ngữ pháp</label><div className="grammar-search-row"><input id="grammar-query" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ví dụ: 은/는, kính ngữ, thời gian…" />{query && <button className="button button-secondary button-compact" onClick={() => setQuery('')}>Xóa</button>}</div></div>
      {query.trim() ? <><h2>Kết quả tìm kiếm ({results.length})</h2>{results.length ? <div className="grammar-grid">{results.map(({ unit: foundUnit, point: foundPoint }) => <Link className="grammar-tile" key={foundPoint.id} to={pointUrl(foundUnit.volumeId, foundUnit.slug, foundPoint.id)}><span className="grammar-tag">Bài {foundUnit.order} · {foundUnit.titleVi}</span><strong className="grammar-pattern" lang="ko">{foundPoint.pattern}</strong><span>{foundPoint.titleVi}</span></Link>)}</div> : <p className="status-panel">Không tìm thấy mẫu phù hợp. Hãy thử từ khóa khác.</p>}</> : <><h2>Chọn giáo trình</h2>{textbookUnits.length === 0 && <p className="status-panel">Nội dung ngữ pháp đang chờ duyệt xuất bản.</p>}<div className="grammar-grid">{textbookVolumes.map((item) => {const matches = textbookUnits.filter((entry) => entry.volumeId === item.id); const body = <><span className={`grammar-book grammar-book-${item.number}`} aria-hidden="true"><small>HARU</small><b>{item.number}</b><small>{item.levelLabel}</small></span><div><span className="grammar-tag">Quyển {item.number}</span><h3>{item.titleVi}</h3><p>{item.subtitleVi}</p><span className="lesson-note">{matches.length ? `${matches.length} bài · ${matches.reduce((sum, entry) => sum + entry.grammar.length, 0)} mẫu` : 'Sắp ra mắt'}</span></div></>; return matches.length ? <Link className="grammar-tile grammar-volume-tile" to={`/grammar/${item.slug}`} key={item.id}>{body}</Link> : <article className="grammar-tile grammar-volume-tile is-upcoming" key={item.id}>{body}</article>})}</div></>}
    </>}
  </section>
}
