import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { textbookUnits } from './catalog'
import { usePreferences } from './preferences-context'

export function GrammarPage() {
  const { state: preferencesState } = usePreferences()
  const showRomanization = preferencesState.preferences.showRomanization
  const [selectedUnitId, setSelectedUnitId] = useState<string>('all')

  const filteredUnits = useMemo(
    () =>
      selectedUnitId === 'all'
        ? textbookUnits
        : textbookUnits.filter((unit) => unit.id === selectedUnitId),
    [selectedUnitId],
  )

  return (
    <section className="page-content grammar-page" aria-labelledby="grammar-heading">
      <header className="lesson-header">
        <p className="eyebrow">Chặng 4 · Giáo trình Sơ cấp 1</p>
        <h1 id="grammar-heading">Ngữ pháp tiếng Hàn</h1>
        <p className="page-lead">
          Tổng hợp cấu trúc câu nền tảng kèm công thức ghép và ví dụ đối chiếu tiếng Việt theo từng bài giáo trình.
        </p>
      </header>

      {textbookUnits.length === 0 ? (
        <div className="status-panel">
          <p>Nội dung ngữ pháp đang chờ duyệt xuất bản.</p>
          <div className="status-actions">
            <Link className="button" to="/learn">Học lộ trình Hangeul</Link>
            <Link className="button button-secondary" to="/">Về trang chủ</Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mode-tablist vocab-topics" role="group" aria-label="Lọc ngữ pháp theo bài">
            <button
              type="button"
              className={selectedUnitId === 'all' ? 'mode-tab is-active' : 'mode-tab'}
              aria-pressed={selectedUnitId === 'all'}
              onClick={() => setSelectedUnitId('all')}
            >
              Tất cả ({textbookUnits.reduce((acc, unit) => acc + unit.grammar.length, 0)})
            </button>
            {textbookUnits.map((unit) => (
              <button
                key={unit.id}
                type="button"
                className={selectedUnitId === unit.id ? 'mode-tab is-active' : 'mode-tab'}
                aria-pressed={selectedUnitId === unit.id}
                onClick={() => setSelectedUnitId(unit.id)}
              >
                Bài {unit.order}: {unit.titleVi}
              </button>
            ))}
          </div>

          <div className="unit-grammar-sections">
            {filteredUnits.map((unit) => (
              <section key={unit.id} className="vocab-topic-section" aria-labelledby={`grammar-unit-${unit.id}`}>
                <div className="stage-card-top">
                  <h2 id={`grammar-unit-${unit.id}`}>
                    Bài {unit.order}: <span lang="ko">{unit.titleKo}</span> — {unit.titleVi}
                  </h2>
                  <Link className="button button-secondary button-compact" to={`/textbook/${unit.volumeId}/${unit.slug}`}>
                    Mở bài học
                  </Link>
                </div>

                <ol className="unit-grammar-list">
                  {unit.grammar.map((point) => (
                    <li key={point.id} className="grammar-card">
                      <div className="stage-card-top">
                        <span className="pill pill-ready">Mẫu {point.order}</span>
                        <span className="grammar-pattern" lang="ko">{point.pattern}</span>
                      </div>
                      <h3>{point.titleVi}</h3>
                      <p>{point.explanationVi}</p>
                      <ul className="grammar-examples">
                        {point.examples.map((example) => (
                          <li key={example.korean} className="grammar-example-item">
                            <p className="grammar-example-ko" lang="ko">{example.korean}</p>
                            {showRomanization && example.romanization && (
                              <p className="lesson-note">{example.romanization}</p>
                            )}
                            <p>{example.vietnamese}</p>
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
