import { useDictionary } from './use-dictionary'
import { findAudio, textbookUnits } from './catalog'
import { Pronunciation } from './pronunciation'
import { type DictionaryEntry } from '@haru/learning'
const pos:Record<string,string>={'명사':'Danh từ','대명사':'Đại từ','수사':'Số từ','조사':'Tiểu từ','동사':'Động từ','형용사':'Tính từ','관형사':'Định từ','부사':'Trạng từ','감탄사':'Thán từ','접사':'Phụ tố','의존 명사':'Danh từ phụ thuộc','보조 동사':'Trợ động từ','보조 형용사':'Trợ tính từ','어미':'Đuôi câu','품사 없음':'Cụm từ'}
const levels:Record<string,string>={'초급':'Sơ cấp','중급':'Trung cấp','고급':'Cao cấp'}
function Entry({entry}:{entry:DictionaryEntry}) {
  const known=textbookUnits.flatMap(unit=>unit.vocab).find(item=>item.korean===entry.word)
  const audio=known?.audio && findAudio(known.audio.src,known.audio.creditId)
  return <article className="dictionary-card" aria-labelledby={`word-${entry.id}`}>
    <div className="dictionary-card-top"><div className="dictionary-word-row">
      <h2 id={`word-${entry.id}`} lang="ko">{entry.word}</h2>
      {entry.pronunciation && <span lang="ko" className="dictionary-pronunciation">[{entry.pronunciation}]</span>}
      {entry.origin && <span className="dictionary-origin" lang="ko">{entry.origin}</span>}
    </div><a className="dictionary-source-link" href={entry.sourceUrl} target="_blank" rel="noreferrer">Xem từ điển gốc ↗</a></div>
    <div className="dictionary-tags">{entry.partOfSpeech && <span>{pos[entry.partOfSpeech]??entry.partOfSpeech}</span>}{entry.level && <span>{levels[entry.level]??entry.level}</span>}</div>
    {audio && <div className="dictionary-audio"><Pronunciation {...audio} glyph={entry.word}/><small>Bản ghi trong giáo trình Haru</small></div>}
    <ol className="dictionary-senses">{entry.senses.map((sense,index)=><li key={`${sense.order}-${index}`}>
      <span className="dictionary-sense-number" aria-hidden="true">{sense.order}</span><div>
        <h3>{sense.meaningVi || 'Chưa có bản dịch tiếng Việt'}</h3>
        {sense.definitionKo && <p lang="ko">{sense.definitionKo}</p>}
        {sense.definitionVi && <p className="dictionary-definition-vi">{sense.definitionVi}</p>}
      </div>
    </li>)}</ol>
  </article>
}
export function DictionaryPage() {
  const {query,edit,search,data,recent,loading,error}=useDictionary()
  return <section className="page-content dictionary-page" aria-labelledby="dictionary-title">
    <header className="dictionary-heading"><h1 id="dictionary-title">Tra từ điển</h1><p>Tra nghĩa tiếng Việt của từ tiếng Hàn: phát âm, từ loại, từ gốc và cấp độ từ vựng.</p></header>
    <form className="dictionary-form" onSubmit={event=>{event.preventDefault();void search()}}>
      <div className="dictionary-search"><label className="sr-only" htmlFor="dictionary-query">Từ tiếng Hàn</label><span aria-hidden="true">⌕</span>
        <input id="dictionary-query" lang="ko" value={query} maxLength={80} placeholder="Nhập từ tiếng Hàn… (vd: 시간)" onChange={event=>edit(event.target.value)} autoComplete="off"/>
        {query && <button type="button" className="dictionary-clear" aria-label="Xóa từ tìm kiếm" onClick={()=>{edit('');document.getElementById('dictionary-query')?.focus()}}>×</button>}
      </div><button type="submit" className="button" disabled={!query.trim()||loading}>{loading?'Đang tra…':'Tra từ'}</button>
    </form>
    <p className="dictionary-help">Tìm theo từ tiếng Hàn. Bản dịch và giải thích tiếng Việt được hiển thị khi nguồn có cung cấp.</p>
    {!data && !loading && recent.length>0 && <div className="dictionary-recent"><span>Tra gần đây:</span>{recent.map(word=><button type="button" lang="ko" key={word} onClick={()=>void search(word)} disabled={loading}>{word}</button>)}</div>}
    {loading && <p role="status">Đang tìm trong từ điển Hàn–Việt…</p>}
    {error && <div className="status-panel status-panel-error" role="alert"><p>{error}</p><a href="https://krdict.korean.go.kr/vie/mainAction" target="_blank" rel="noreferrer">Mở từ điển nguồn ↗</a></div>}
    {data && <div aria-live="polite"><div className="dictionary-result-summary"><span className="dictionary-direction">Hàn → Việt</span><p>{data.total} kết quả cho “<strong lang="ko">{data.query}</strong>”</p></div>
      {data.entries.length ? data.entries.map(entry=><Entry entry={entry} key={entry.id}/>) : <p className="dictionary-empty">Không tìm thấy từ phù hợp. Hãy thử từ gốc hoặc kiểm tra chính tả.</p>}
      {data.total>10 && <nav className="dictionary-pagination" aria-label="Trang kết quả từ điển"><button type="button" disabled={data.page<=1} onClick={()=>void search(data.query,data.page-1)}>← Trang trước</button><span>Trang {data.page}</span><button type="button" disabled={data.page*10>=data.total||data.page>=100} onClick={()=>void search(data.query,data.page+1)}>Trang sau →</button></nav>}
    </div>}
    <p className="dictionary-credit">Dữ liệu từ <a href="https://krdict.korean.go.kr/vie/mainAction" target="_blank" rel="noreferrer">Từ điển tiếng Hàn cơ bản — Viện Quốc ngữ Hàn Quốc</a>.</p>
  </section>
}
