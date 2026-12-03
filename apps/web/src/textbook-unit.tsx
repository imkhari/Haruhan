import { useStudyTracking } from './use-study-tracking'
import { CheckpointNotice } from './checkpoint-notice'
import { useStudy } from './study-context'
import { buildStudyDeck, restoreStudyPosition, nextTextbookUnit, type StudyDraft, type StudyMode as PersistedMode } from '@haru/learning'
import {
  buildUnitListeningQuiz,
  buildUnitVocabQuiz,
  createCompleteTextbookUnit,
  createGetTextbookUnitDetail,
  createQueueUnitForReview,
  createSaveUnitVocabState,
  evaluateTypedKoreanAnswer,
  type FlashcardDirection,
  type TextbookUnit,
  type TextbookVocabStatus,
  type TextbookVolume,
  type VocabPartOfSpeech,
} from '@haru/learning'
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { ApiRequestError, createHttpTextbookRepository } from './api'
import { findAudio, textbookUnits, textbookVolumes } from './catalog'
import { usePreferences } from './preferences-context'
import { Pronunciation, stopPronunciation } from './pronunciation'
import { useSession } from './session-context'

type SectionTab = 'vocab' | 'grammar' | 'practice'
type StudyMode = 'flashcard' | 'quiz' | 'typing' | 'listening'

type DetailLoadState =
  | { readonly status: 'loading' }
  | { readonly status: 'unauthenticated' }
  | { readonly status: 'error'; readonly errorMessage: string }
  | {
      readonly status: 'ready'
      readonly completed: boolean
      readonly vocabStatesById: Readonly<Record<string, TextbookVocabStatus>>
    }

const PART_OF_SPEECH_VI: Record<VocabPartOfSpeech, string> = {
  noun: 'Danh từ',
  verb: 'Động từ',
  adjective: 'Tính từ',
  adverb: 'Phó từ',
  phrase: 'Cụm từ',
  number: 'Số từ',
}

export function TextbookUnitPage() {
  const { volume: volumeSlug, unitSlug } = useParams()
  const volume = useMemo<TextbookVolume | undefined>(
    () => textbookVolumes.find((entry) => entry.slug === volumeSlug),
    [volumeSlug],
  )
  const unit = useMemo<TextbookUnit | undefined>(
    () => textbookUnits.find((entry) => entry.volumeId === volume?.id && entry.slug === unitSlug),
    [volume?.id, unitSlug],
  )

  const { state: sessionState, apiClient, retryConnection, startGuestSession, handleUnauthorized } = useSession()
  const { state: preferencesState } = usePreferences()
  const showRomanization = preferencesState.preferences.showRomanization

  const repository = useMemo(() => createHttpTextbookRepository(apiClient), [apiClient])
  const getDetail = useMemo(() => createGetTextbookUnitDetail(textbookUnits, repository), [repository])
  const saveVocabState = useMemo(() => createSaveUnitVocabState(repository), [repository])
  const completeUnit = useMemo(() => createCompleteTextbookUnit(repository), [repository])
  const queueUnitReview = useMemo(() => createQueueUnitForReview(repository), [repository])

  const {repository:studyRepository}=useStudy()
  const interacted=useRef(false)
  const [wordFilter,setWordFilter]=useState<'all'|'known'|'unknown'>('all')
  const grammarScrollTarget=useRef<string|null>(null)
  const [grammarIndex,setGrammarIndex]=useState(0)
  const [grammarLoad,setGrammarLoad]=useState<'loading'|'ready'|'error'>('loading')
  const [viewed,setViewed]=useState<readonly string[]>([])
  const [resumeNote,setResumeNote]=useState('')
  const [completionIntent,setCompletionIntent]=useState<'studying'|'completed'>('studying')
  const [quizAttempted,setQuizAttempted]=useState(0)
  const modeMemory=useRef<Record<string,{index:number;choice:string;checked:boolean;score:number;attempted:number}>>({})
  const [loadState, setLoadState] = useState<DetailLoadState>({ status: 'loading' })
  const [sectionTab, setSectionTab] = useState<SectionTab>('vocab')
  const [studyMode, setStudyMode] = useState<StudyMode>('flashcard')
  const [direction, setDirection] = useState<FlashcardDirection>('ko-to-vi')
  const [shuffleSeed, setShuffleSeed] = useState<number | undefined>(undefined)
  const [cardIndex, setCardIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [savingAction, setSavingAction] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  // Quiz & Listening shared states
  const [quizIndex, setQuizIndex] = useState(0)
  const [quizChoice, setQuizChoice] = useState('')
  const [quizChecked, setQuizChecked] = useState(false)
  const [quizScore, setQuizScore] = useState(0)

  // Typing mode states (accessible-error-announcement compliant)
  const [typingIndex, setTypingIndex] = useState(0)
  const [typingInput, setTypingInput] = useState('')
  const [typingError, setTypingError] = useState<string | null>(null)
  const [typingResult, setTypingResult] = useState<'correct' | 'wrong' | null>(null)
  const typingInputRef = useRef<HTMLInputElement>(null)
  const typingErrorId = useId()

  const vocabTabId = useId()
  const grammarTabId = useId()
  const quizTabId = useId()
  const typingTabId = useId()
  const listeningTabId = useId()

  const refresh = useCallback(async () => {
    if (!unit) return
    if (sessionState.status === 'loading') {
      setLoadState({ status: 'loading' })
      return
    }
    if (sessionState.status === 'error') {
      setLoadState({ status: 'error', errorMessage: sessionState.errorMessage })
      return
    }
    if (sessionState.status === 'signed_out') {
      setLoadState({ status: 'unauthenticated' })
      return
    }

    setLoadState({ status: 'loading' })
    setActionError(null)
    try {
      const detail = await getDetail.execute(unit.id)
      if (!detail) {
        setLoadState({ status: 'error', errorMessage: 'Không tìm thấy chi tiết bài học.' })
        return
      }
      setLoadState({
        status: 'ready',
        completed: detail.completed,
        vocabStatesById: detail.vocabStatesById,
      })
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setLoadState({
        status: 'error',
        errorMessage: error instanceof Error ? error.message : 'Không tải được dữ liệu bài học.',
      })
    }
  }, [unit, sessionState, getDetail, handleUnauthorized])

  useEffect(() => {
    void refresh()
    return () => stopPronunciation()
  }, [refresh])

  const deckResult=useMemo(()=>unit?buildStudyDeck(unit,loadState.status==='ready'?loadState.vocabStatesById:{},{seed:shuffleSeed,filter:wordFilter}):{deck:[],filter:'all' as const,fallback:false},[unit,loadState,shuffleSeed,wordFilter])
  const deck=deckResult.deck
  useEffect(()=>{if(loadState.status==='ready'&&deckResult.fallback){setWordFilter('all');setCardIndex(0);setResumeNote('Bộ lọc chưa có từ phù hợp; đã chuyển về tất cả từ.')}},[deckResult.fallback,loadState.status])
  useEffect(()=>{if(cardIndex>=deck.length&&deck.length)setCardIndex(deck.length-1)},[cardIndex,deck.length])
  const quizQuestions = useMemo(() => (unit ? buildUnitVocabQuiz(unit) : []), [unit])
  const listeningQuestions = useMemo(
    () =>
      unit
        ? buildUnitListeningQuiz(unit, (audio) => {
            const resolved = findAudio(audio.src, audio.creditId)
            return resolved !== undefined && !resolved.credit.testOnly
          })
        : [],
    [unit],
  )

  const positionMode:PersistedMode=sectionTab==='grammar'?'grammar':sectionTab==='vocab'?'flashcard':studyMode==='flashcard'?'quiz':studyMode
  const positions = {
    ...(deck[Math.min(cardIndex,deck.length-1)]?{flashcard:{itemId:deck[Math.min(cardIndex,deck.length-1)].id,ordinal:Math.min(cardIndex,deck.length-1),filter:deckResult.filter,seed:shuffleSeed,direction}}:{}),
    ...(unit?.grammar[grammarIndex]?{grammar:{itemId:unit.grammar[grammarIndex].id,ordinal:grammarIndex}}:{}),
    ...(quizQuestions[studyMode==='quiz'?Math.min(quizIndex,quizQuestions.length-1):modeMemory.current.quiz?.index??0]?{quiz:{itemId:quizQuestions[studyMode==='quiz'?Math.min(quizIndex,quizQuestions.length-1):modeMemory.current.quiz?.index??0].correctOptionId,ordinal:studyMode==='quiz'?Math.min(quizIndex,quizQuestions.length-1):modeMemory.current.quiz?.index??0}}:{}),
    ...(listeningQuestions[studyMode==='listening'?Math.min(quizIndex,listeningQuestions.length-1):modeMemory.current.listening?.index??0]?{listening:{itemId:listeningQuestions[studyMode==='listening'?Math.min(quizIndex,listeningQuestions.length-1):modeMemory.current.listening?.index??0].correctOptionId,ordinal:studyMode==='listening'?Math.min(quizIndex,listeningQuestions.length-1):modeMemory.current.listening?.index??0}}:{}),
    ...(unit?.vocab[typingIndex]?{typing:{itemId:unit.vocab[typingIndex].id,ordinal:typingIndex}}:{}),
  }
  const draft:StudyDraft={schemaVersion:1,module:'textbook',lessonId:unit?.id??'missing',mode:positionMode,intent:completionIntent,positions}
  const tracking=useStudyTracking('textbook',unit?.id??'missing',draft,(checkpoint)=>{
    const p=checkpoint?.positions
    const mode=checkpoint?.mode??'flashcard'
    setWordFilter(p?.flashcard?.filter??'all');setShuffleSeed(p?.flashcard?.seed);setDirection(p?.flashcard?.direction??'ko-to-vi');setIsFlipped(false)
    const shuffled=unit?buildStudyDeck(unit,loadState.status==='ready'?loadState.vocabStatesById:{},p?.flashcard).deck:[]
    const card=restoreStudyPosition(shuffled.map((w)=>w.id),p?.flashcard)
    setCardIndex(card.index)
    setGrammarIndex(restoreStudyPosition(unit?.grammar.map((g)=>g.id)??[],p?.grammar).index)
    setTypingIndex(restoreStudyPosition(unit?.vocab.map((w)=>w.id)??[],p?.typing).index)
    const q=restoreStudyPosition(quizQuestions.map((q)=>q.correctOptionId),p?.quiz).index
    const l=restoreStudyPosition(listeningQuestions.map((q)=>q.correctOptionId),p?.listening).index
    modeMemory.current={quiz:{index:q,choice:'',checked:false,score:0,attempted:0},listening:{index:l,choice:'',checked:false,score:0,attempted:0}}
    setStudyMode(mode==='grammar'||mode==='flashcard'?'flashcard':mode==='typing'||mode==='listening'||mode==='quiz'?mode:'flashcard')
    grammarScrollTarget.current=mode==='grammar'?(unit?.grammar[restoreStudyPosition(unit?.grammar.map((g)=>g.id)??[],p?.grammar).index]?.id??null):null
    setSectionTab(mode==='grammar'?'grammar':mode==='flashcard'?'vocab':'practice')
    setQuizIndex(mode==='listening'?l:q);setQuizChoice('');setQuizChecked(false);setQuizScore(0);setQuizAttempted(0)
    setTypingInput('');setTypingResult(null)
    setCompletionIntent(checkpoint?.intent??'studying')
    const activeIds=mode==='grammar'?unit?.grammar.map((g)=>g.id)??[]:mode==='quiz'?quizQuestions.map((q)=>q.correctOptionId):mode==='listening'?listeningQuestions.map((q)=>q.correctOptionId):mode==='typing'?unit?.vocab.map((w)=>w.id)??[]:shuffled.map((w)=>w.id)
    const fallback=card.fallback||restoreStudyPosition(activeIds,p?.[mode]).fallback
    setResumeNote(fallback?'Mục cũ đã thay đổi; đã chọn mục hợp lệ gần nhất.':checkpoint?'Đã khôi phục vị trí. Đáp án đang gõ và điểm phiên cũ không được khôi phục; kết quả luyện tập tính từ lúc quay lại.':'')
  },loadState.status==='ready')
  useEffect(()=>{
    const target=grammarScrollTarget.current
    if(sectionTab==='grammar' && target){
      grammarScrollTarget.current=null
      document.getElementById(`grammar-${target}`)?.scrollIntoView({block:'nearest'})
    }
  },[sectionTab,tracking.state.restoreVersion,unit,grammarIndex])
  function touchStudy(){interacted.current=true;tracking.touch();if(completionIntent==='completed')setCompletionIntent('studying')}
  useEffect(()=>{
    let live=true
    setViewed([]);setGrammarLoad('loading')
    if(unit)void studyRepository.viewed(unit.id).then((ids)=>{if(live){setViewed(ids);setGrammarLoad('ready')}}).catch(()=>{if(live)setGrammarLoad('error')})
    return()=>{live=false}
  },[unit,studyRepository])
  async function markGrammar(pointId:string){
    if(!unit)return
    setActionError(null)
    tracking.writer.record({...draft,intent:'studying',positions:{...draft.positions,grammar:{itemId:pointId,ordinal:unit.grammar.findIndex((g)=>g.id===pointId)}}})
    try {setViewed(await studyRepository.markViewed(unit.id,pointId));setGrammarLoad('ready')}
    catch {setActionError('Chưa lưu được trạng thái đã xem ngữ pháp. Hãy thử đánh dấu lại.')}
  }
  if (!volume || !unit) {
    return (
      <section className="page-content not-found" aria-labelledby="missing-unit-title">
        <h1 id="missing-unit-title">Không tìm thấy bài giáo trình</h1>
        <p>Bài học bạn tìm chưa có hoặc đường dẫn không hợp lệ.</p>
        <Link className="button" to={volume ? `/textbook/${volume.slug}` : '/'}>
          Quay lại
        </Link>
      </section>
    )
  }

  const currentCard = deck[Math.min(cardIndex,deck.length-1)]
  const vocabStatesById = loadState.status === 'ready' ? loadState.vocabStatesById : {}
  const knownCount = unit.vocab.filter((word) => vocabStatesById[word.id] === 'known').length

  function selectStudyMode(nextMode: StudyMode) {
    stopPronunciation();touchStudy()
    modeMemory.current[studyMode]={index:quizIndex,choice:quizChoice,checked:quizChecked,score:quizScore,attempted:quizAttempted}
    setStudyMode(nextMode);setSectionTab(nextMode==='flashcard'?'vocab':'practice')
    const previous=modeMemory.current[nextMode]
    setQuizIndex(previous?.index??0);setQuizChoice(previous?.choice??'');setQuizChecked(previous?.checked??false);setQuizScore(previous?.score??0);setQuizAttempted(previous?.attempted??0)
  }

  function restartPractice(){
    touchStudy();stopPronunciation()
    modeMemory.current[studyMode]={index:0,choice:'',checked:false,score:0,attempted:0}
    setQuizIndex(0);setQuizChoice('');setQuizChecked(false);setQuizScore(0);setQuizAttempted(0)
    if(studyMode==='typing'){setTypingIndex(0);setTypingInput('');setTypingResult(null)}
  }
  async function handleSetWordState(vocabId: string, status: TextbookVocabStatus, advanceCard = false) {
    if (savingAction) return
    setSavingAction(vocabId)
    setActionError(null)
    try {
      const saved = await saveVocabState.execute(vocabId, status)
      setLoadState((prev) =>
        prev.status === 'ready'
          ? {
              ...prev,
              vocabStatesById: {
                ...prev.vocabStatesById,
                [saved.vocabId]: saved.status,
              },
            }
          : prev,
      )
      if (advanceCard && deck.length > 1) {
        stopPronunciation()
        setIsFlipped(false)
        setCardIndex((prev) => (deckResult.filter==='known'&&status==='unknown'||deckResult.filter==='unknown'&&status==='known')?Math.min(prev,Math.max(0,deck.length-2)):(prev + 1) % deck.length)
      }
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setActionError(error instanceof Error ? error.message : 'Chưa lưu được trạng thái từ vựng.')
    } finally {
      setSavingAction(null)
    }
  }

  async function handleCompleteUnit() {
    if (!unit || savingAction) return
    setSavingAction('complete-unit')
    setActionError(null)
    setActionMessage(null)
    try {
      await completeUnit.execute(unit.id)
      tracking.touch();setCompletionIntent('completed')
      setLoadState((prev) => (prev.status === 'ready' ? { ...prev, completed: true } : prev))
      setActionMessage('Đã tự đánh dấu hoàn thành bài học.')
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setActionError(error instanceof Error ? error.message : 'Không lưu được tiến độ bài học.')
    } finally {
      setSavingAction(null)
    }
  }

  async function handleQueueReview() {
    if (!unit || savingAction) return
    setSavingAction('queue-review')
    setActionError(null)
    setActionMessage(null)
    try {
      const { queuedCount } = await queueUnitReview.execute(unit.id)
      setActionMessage(`Đã đưa ${queuedCount} từ vựng của bài vào lịch ôn tập.`)
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setActionError(error instanceof Error ? error.message : 'Không thể thêm bài vào hàng đợi ôn tập.')
    } finally {
      setSavingAction(null)
    }
  }

  const activeQuestions = studyMode === 'listening' ? listeningQuestions : quizQuestions
  const activeQuestion = activeQuestions[quizIndex]

  function handleCheckQuiz(event: FormEvent) {
    event.preventDefault()
    if (!activeQuestion || !quizChoice || quizChecked) return
    setQuizChecked(true)
    setQuizAttempted((n)=>n+1)
    if (quizChoice === activeQuestion.correctOptionId) {
      setQuizScore((prev) => prev + 1)
    }
  }

  const currentTypingWord = unit.vocab[typingIndex]

  function handleCheckTyping(event: FormEvent) {
    event.preventDefault()
    if (!currentTypingWord) return
    if (!typingInput.trim()) {
      setTypingError('Vui lòng gõ từ tiếng Hàn trước khi kiểm tra.')
      typingInputRef.current?.focus()
      return
    }
    setTypingError(null)
    const { isCorrect } = evaluateTypedKoreanAnswer(currentTypingWord.korean, typingInput)
    setTypingResult(isCorrect ? 'correct' : 'wrong')
    if (isCorrect) {
      void handleSetWordState(currentTypingWord.id, 'known')
    }
  }

  const currentCardAudio = currentCard?.audio
    ? findAudio(currentCard.audio.src, currentCard.audio.creditId)
    : undefined

  return (
    <section onClickCapture={touchStudy} className="page-content textbook-unit-page" aria-labelledby="unit-heading">
      <Link className="back-link" to={`/textbook/${volume.slug}`}>&lt; Danh sách bài</Link>

      <header className="lesson-header">
        <div className="stage-card-top">
          <div className="unit-badge-row">
            <span className="pill pill-ready">Bài {unit.order}</span>
            <span className="sample-label">{unit.vocab.length} từ vựng · {unit.grammar.length} ngữ pháp</span>
          </div>
          {loadState.status === 'ready' && (
            <button
              type="button"
              className={loadState.completed || sectionTab!=='practice' ? 'button button-secondary button-compact' : 'button button-compact'}
              disabled={loadState.completed || savingAction === 'complete-unit'}
              onClick={() => { void handleCompleteUnit() }}
            >
              {loadState.completed
                ? '✓ Đã hoàn thành bài'
                : savingAction === 'complete-unit'
                  ? 'Đang lưu…'
                  : 'Tự đánh dấu hoàn thành bài'}
            </button>
          )}
        </div>
        <h1 id="unit-heading">
          <span lang="ko">{unit.titleKo}</span> — {unit.titleVi}
        </h1>
        <p className="page-lead">{unit.objectiveVi}</p>
        {unit.status === 'draft' && <p className="lesson-note">Nội dung đang được biên soạn.</p>}
      </header>

      {loadState.status === 'loading' && (
        <p className="status-inline" role="status">Đang tải trạng thái bài học…</p>
      )}

      {loadState.status === 'error' && (
        <div className="status-panel error" role="alert">
          <p>⚠ {loadState.errorMessage}</p>
          <button
            type="button"
            className="button button-compact"
            onClick={() => { void (sessionState.status === 'error' ? retryConnection() : refresh()) }}
          >
            Thử lại
          </button>
        </div>
      )}

      {loadState.status === 'unauthenticated' && (
        <div className="status-panel">
          <p>Bạn đang đăng xuất. Bật phiên khách hoặc đăng nhập để lưu tiến độ Đã thuộc / Chưa thuộc.</p>
          <div className="status-actions">
            <button type="button" className="button button-compact" onClick={() => { void startGuestSession() }}>
              Học thử ngay (Khách)
            </button>
            <Link className="button button-secondary button-compact" to="/account">Đăng nhập</Link>
          </div>
        </div>
      )}

      {loadState.status === 'ready' && (
        <>
          {loadState.completed&&<div className="status-panel"><p>✓ Bạn đã tự đánh dấu hoàn thành. Có thể ôn lại các phần bất kỳ.</p>{(()=>{const next=nextTextbookUnit(textbookUnits,textbookVolumes,unit);const nextVolume=textbookVolumes.find((v)=>v.id===next?.volumeId);return next&&nextVolume?<Link className="button" to={`/textbook/${nextVolume.slug}/${next.slug}`}>Sang bài tiếp theo</Link>:<p>Bạn đã tới cuối các quyển đang có nội dung. Có thể ôn lại hoặc trở về danh sách; quyển còn lại Sắp ra mắt.</p>})()}</div>}
          {actionError && <p className="quiz-field-error" role="alert">⚠ {actionError}</p>}
          <CheckpointNotice tracking={tracking}/>
          {resumeNote&&<p className="lesson-note" role="status">{resumeNote}</p>}
          <div className="lesson-note member-progress"><span>{grammarLoad==='ready'?`Đã xem ${viewed.length}/${unit.grammar.length} mẫu ngữ pháp`:grammarLoad==='loading'?'Đang tải trạng thái ngữ pháp…':'Chưa tải được trạng thái đã xem; có thể đánh dấu lại.'}</span><span> · Hoàn thành bài: {loadState.completed?'Đã tự xác nhận':'Chưa xác nhận'}</span></div>
          <div className="study-summary-progress">
            <div className="study-progress-meta">
              <span>Từ vựng đã thuộc trong bài</span>
              <strong>{knownCount}/{unit.vocab.length} từ</strong>
            </div>
            <progress
              className="progress-meter"
              value={knownCount}
              max={unit.vocab.length}
              aria-label="Tiến độ thuộc từ vựng của bài"
            />
          </div>

          <div className="unit-section-tablist" role="tablist" aria-label="Nội dung bài học">
            <button id={vocabTabId} className="unit-tab" type="button" role="tab" aria-selected={sectionTab!=='grammar'} onClick={()=>{stopPronunciation();setSectionTab(studyMode==='flashcard'?'vocab':'practice')}}>Từ vựng ({unit.vocab.length})</button>
            <button id={grammarTabId} className="unit-tab" type="button" role="tab" aria-selected={sectionTab==='grammar'} onClick={()=>{stopPronunciation();setSectionTab('grammar')}}>Ngữ pháp ({unit.grammar.length})</button>
          </div>
          <div role="tabpanel" aria-labelledby={vocabTabId} hidden={sectionTab === 'grammar'}>
            <div className="unit-panel-inner">
              <div hidden={sectionTab!=='vocab'} className="flashcard-toolbar">
                <label className="field-group">Lọc thẻ từ vựng<select aria-label="Lọc thẻ từ vựng" value={deckResult.filter} onChange={(e)=>{stopPronunciation();setWordFilter(e.target.value as 'all'|'known'|'unknown');setCardIndex(0);setIsFlipped(false)}}><option value="all">Tất cả từ</option><option value="known">Đã thuộc</option><option value="unknown">Chưa thuộc</option></select></label>
                <span className="sample-label" aria-live="polite">
                  {studyMode === 'flashcard' ? `${cardIndex + 1} / ${deck.length}` : `${unit.vocab.length} từ`}
                </span>
                <div className="status-actions">
                  <button
                    type="button"
                    className="button button-secondary button-compact"
                    onClick={() => {
                      setDirection((prev) => (prev === 'ko-to-vi' ? 'vi-to-ko' : 'ko-to-vi'))
                      setIsFlipped(false)
                    }}
                  >
                    {direction === 'ko-to-vi' ? 'KO → VI' : 'VI → KO'}
                  </button>
                  <button
                    type="button"
                    className="button button-secondary button-compact"
                    onClick={() => {
                      stopPronunciation()
                      setShuffleSeed((prev) => (prev ?? 0) + 1)
                      setCardIndex(0)
                      setIsFlipped(false)
                    }}
                  >
                    Xáo trộn
                  </button>
                </div>
              </div>

              {sectionTab === 'vocab' && currentCard && (
                <div className="flashcard-stage">
                  <button
                    type="button"
                    className={isFlipped ? 'flashcard-card is-flipped' : 'flashcard-card'}
                    aria-pressed={isFlipped}
                    onClick={() => setIsFlipped((prev) => !prev)}
                  >
                    {!isFlipped ? (
                      <div className="flashcard-face">
                        <span className="pill pill-upcoming">{PART_OF_SPEECH_VI[currentCard.partOfSpeech]}</span>
                        {direction === 'ko-to-vi' ? (
                          <p className="flashcard-korean" lang="ko">{currentCard.korean}</p>
                        ) : (
                          <p className="flashcard-meaning">{currentCard.meaningVi}</p>
                        )}
                        <span className="lesson-note">Nhấn hoặc bấm Enter/Space để lật thẻ</span>
                      </div>
                    ) : (
                      <div className="flashcard-face">
                        <p className="flashcard-korean" lang="ko">{currentCard.korean}</p>
                        <p className="flashcard-meaning"><strong>{currentCard.meaningVi}</strong></p>
                        {currentCard.hanjaVi && <p className="hanja-line">{currentCard.hanjaVi}</p>}
                        {showRomanization && currentCard.romanization ? (
                          <p className="vocab-roman">Phiên âm: <strong>{currentCard.romanization}</strong></p>
                        ) : currentCard.romanization ? (
                          <p className="lesson-note">Phiên âm Latinh đang tắt trong Cài đặt.</p>
                        ) : null}
                        <p className="vocab-example">
                          <span lang="ko">{currentCard.exampleKo}</span> — {currentCard.exampleVi}
                        </p>
                      </div>
                    )}
                  </button>

                  {currentCardAudio && (
                    <div className="flashcard-audio">
                      <Pronunciation
                        uri={currentCardAudio.uri}
                        credit={currentCardAudio.credit}
                        glyph={currentCard.korean}
                      />
                    </div>
                  )}

                  <div className="flashcard-controls">
                    <button
                      type="button"
                      className="button button-secondary button-compact"
                      onClick={() => {
                        stopPronunciation()
                        setIsFlipped(false)
                        setCardIndex((prev) => (prev - 1 + deck.length) % deck.length)
                      }}
                    >
                      &lt; Trước
                    </button>
                    <button
                      type="button"
                      className="button button-danger button-compact"
                      disabled={savingAction === currentCard.id}
                      onClick={() => { void handleSetWordState(currentCard.id, 'unknown', true) }}
                    >
                      ✕ Chưa thuộc
                    </button>
                    <button
                      type="button"
                      className="button button-compact"
                      disabled={savingAction === currentCard.id}
                      onClick={() => { void handleSetWordState(currentCard.id, 'known', true) }}
                    >
                      ✓ Đã thuộc
                    </button>
                    <button
                      type="button"
                      className="button button-secondary button-compact"
                      onClick={() => {
                        stopPronunciation()
                        setIsFlipped(false)
                        setCardIndex((prev) => (prev + 1) % deck.length)
                      }}
                    >
                      Sau &gt;
                    </button>
                  </div>
                </div>
              )}

              {sectionTab === 'practice' && (studyMode === 'quiz' || studyMode === 'listening') && (
                <div className="mode-practice-panel">
                  {activeQuestions.length === 0 ? (
                    <p className="status-panel">Chưa đủ câu hỏi có âm thanh cho chế độ này.</p>
                  ) : quizIndex >= activeQuestions.length ? (
                    <div className="status-panel success" role="status">
                      <p>
                        ✓ Hoàn thành {studyMode === 'listening' ? 'Luyện nghe' : 'Trắc nghiệm'}: <strong>{quizScore}/{quizAttempted} câu đúng trong phiên này</strong>.
                      </p>
                      <button
                        type="button"
                        className="button button-compact"
                        onClick={restartPractice}
                      >
                        Làm lại từ đầu
                      </button>
                    </div>
                  ) : activeQuestion && (
                    <form className="quiz-question" onSubmit={handleCheckQuiz}>
                      <div className="stage-card-top">
                        <span className="pill pill-ready">
                          {studyMode === 'listening' ? 'Luyện nghe' : 'Trắc nghiệm'} · Câu {quizIndex + 1}/{activeQuestions.length}
                        </span>
                        <span className="sample-label">Đúng: {quizScore}</span>
                      </div>

                      {activeQuestion.promptKo && (
                        <p className="review-prompt-ko" lang="ko">{activeQuestion.promptKo}</p>
                      )}
                      {activeQuestion.audio && (() => {
                        const resolved = findAudio(activeQuestion.audio.src, activeQuestion.audio.creditId)
                        return resolved ? (
                          <Pronunciation
                            uri={resolved.uri}
                            credit={resolved.credit}
                            glyph={`Câu ${quizIndex + 1}`}
                          />
                        ) : null
                      })()}

                      <fieldset className="review-fieldset">
                        <legend className="quiz-legend">{activeQuestion.promptVi}</legend>
                        <div className="quiz-options">
                          {activeQuestion.options.map((opt) => (
                            <label
                              key={opt.id}
                              className={`quiz-option ${quizChoice === opt.id ? 'is-selected' : ''} ${
                                quizChecked && opt.id === activeQuestion.correctOptionId
                                  ? 'is-correct'
                                  : quizChecked && quizChoice === opt.id
                                    ? 'is-wrong'
                                    : ''
                              }`}
                            >
                              <input
                                type="radio"
                                name={`unit-${studyMode}`}
                                value={opt.id}
                                checked={quizChoice === opt.id}
                                disabled={quizChecked}
                                onChange={() => setQuizChoice(opt.id)}
                              />
                              <span className={opt.lang === 'ko' ? 'quiz-option-glyph' : 'review-option-text'} lang={opt.lang}>
                                {opt.label}
                              </span>
                            </label>
                          ))}
                        </div>
                      </fieldset>

                      <div className="quiz-actions">
                        {!quizChecked ? (
                          <button type="submit" className="button button-compact" disabled={!quizChoice}>
                            Kiểm tra
                          </button>
                        ) : (
                          <>
                            <p role="status" className="lesson-note">{activeQuestion.explanationVi}</p>
                            <button
                              type="button"
                              className="button button-compact"
                              onClick={() => {
                                stopPronunciation()
                                setQuizIndex((prev) => prev + 1)
                                setQuizChoice('')
                                setQuizChecked(false)
                              }}
                            >
                              Câu tiếp theo
                            </button>
                          </>
                        )}
                      </div>
                    </form>
                  )}
                </div>
              )}

              {sectionTab === 'practice' && studyMode === 'typing' && currentTypingWord && (
                <form className="quiz-question mode-practice-panel" onSubmit={handleCheckTyping} noValidate>
                  <div className="stage-card-top">
                    <span className="pill pill-ready">
                      Gõ từ vựng · Từ {typingIndex + 1}/{unit.vocab.length}
                    </span>
                    <span className="sample-label">{PART_OF_SPEECH_VI[currentTypingWord.partOfSpeech]}</span>
                  </div>

                  <p className="flashcard-meaning"><strong>{currentTypingWord.meaningVi}</strong></p>
                  {currentTypingWord.hanjaVi && <p className="hanja-line">{currentTypingWord.hanjaVi}</p>}
                  <p className="vocab-example">{currentTypingWord.exampleVi}</p>

                  <div className="form-field">
                    <label htmlFor="typing-korean-input">Nhập từ tiếng Hàn (Hangul)</label>
                    <input
                      ref={typingInputRef}
                      id="typing-korean-input"
                      type="text"
                      lang="ko"
                      autoComplete="off"
                      aria-invalid={typingError !== null || typingResult === 'wrong' ? 'true' : 'false'}
                      aria-describedby={typingError ? typingErrorId : undefined}
                      value={typingInput}
                      onChange={(event) => {
                        setTypingInput(event.target.value)
                        if (typingError) setTypingError(null)
                      }}
                    />
                    {typingError && (
                      <p id={typingErrorId} className="quiz-field-error" role="alert">
                        {typingError}
                      </p>
                    )}
                  </div>

                  {typingResult && (
                    <div
                      role="status"
                      className={`status-panel ${typingResult === 'correct' ? 'status-panel-success' : 'status-panel-error'}`}
                    >
                      <p>
                        {typingResult === 'correct'
                          ? `✓ Chính xác! "${currentTypingWord.korean}".`
                          : `✕ Chưa khớp. Đáp án đúng là: ${currentTypingWord.korean} (${currentTypingWord.meaningVi}).`}
                      </p>
                    </div>
                  )}

                  <div className="status-actions">
                    <button type="submit" className="button button-compact">
                      Kiểm tra
                    </button>
                    <button
                      type="button"
                      className="button button-secondary button-compact"
                      onClick={() => {
                        setTypingIndex((prev) => (prev + 1) % unit.vocab.length)
                        setTypingInput('')
                        setTypingError(null)
                        setTypingResult(null)
                      }}
                    >
                      Từ tiếp theo
                    </button>
                  </div>
                </form>
              )}



              <section className="study-modes-bar" aria-label="Chọn chế độ học">
                <h2 className="study-modes-title">Chọn chế độ học</h2>
                <div className="unit-section-tablist" role="tablist" aria-label="Chế độ luyện tập từ vựng">
                  <button type="button" role="tab" aria-selected={studyMode==='flashcard'} className="unit-tab" onClick={()=>selectStudyMode('flashcard')}>Flashcard</button>
                  <button
                    id={quizTabId}
                    type="button"
                    role="tab"
                    aria-selected={studyMode === 'quiz'}
                    className="unit-tab"
                    onClick={() => selectStudyMode('quiz')}
                  >
                    Trắc nghiệm
                  </button>
                  <button
                    id={typingTabId}
                    type="button"
                    role="tab"
                    aria-selected={sectionTab === 'practice' && studyMode === 'typing'}
                    className="unit-tab"
                    onClick={() => selectStudyMode('typing')}
                  >
                    Gõ từ vựng
                  </button>
                  <button
                    id={listeningTabId}
                    type="button"
                    role="tab"
                    aria-selected={studyMode === 'listening'}
                    className="unit-tab"
                    onClick={() => selectStudyMode('listening')}
                  >
                    Luyện nghe
                  </button>
                </div>



              </section>
              <section className="unit-vocab-list-section" aria-labelledby="unit-vocab-list-heading">
                <h2 id="unit-vocab-list-heading">Danh sách từ vựng của bài ({unit.vocab.length})</h2>
                <ul className="vocab-grid">
                  {unit.vocab.map((word) => {
                    const status = vocabStatesById[word.id]
                    const isKnown = status === 'known'
                    const audio = word.audio ? findAudio(word.audio.src, word.audio.creditId) : undefined
                    return (
                      <li key={word.id}>
                        <article className={isKnown ? 'vocab-card is-learned' : 'vocab-card'}>
                          <div className="vocab-card-top">
                            <span className="pill pill-upcoming">
                              {word.order}. {PART_OF_SPEECH_VI[word.partOfSpeech]}
                            </span>
                            <button
                              type="button"
                              className={isKnown ? 'badge badge-done toggle-known-btn' : 'sample-label toggle-known-btn'}
                              disabled={savingAction === word.id}
                              onClick={() => {
                                void handleSetWordState(word.id, isKnown ? 'unknown' : 'known')
                              }}
                            >
                              {isKnown ? '✓ Đã thuộc' : status === 'unknown' ? '✕ Chưa thuộc' : 'Chưa đánh dấu'}
                            </button>
                          </div>

                          <h3 className="vocab-korean" lang="ko">{word.korean}</h3>
                          {word.hanjaVi && <p className="hanja-line">{word.hanjaVi}</p>}
                          <p className="vocab-meaning"><strong>{word.meaningVi}</strong></p>

                          {showRomanization && word.romanization ? (
                            <p className="vocab-roman">Phiên âm: <strong>{word.romanization}</strong></p>
                          ) : word.romanization ? (
                            <p className="lesson-note">Phiên âm Latinh đang tắt trong Cài đặt.</p>
                          ) : null}

                          <p className="vocab-example">
                            <span lang="ko">{word.exampleKo}</span> — {word.exampleVi}
                          </p>

                          {audio ? (
                            <Pronunciation uri={audio.uri} credit={audio.credit} glyph={word.korean} />
                          ) : (
                            <p className="lesson-note">Chưa có bản ghi phát âm.</p>
                          )}
                        </article>
                      </li>
                    )
                  })}
                </ul>
              </section>
            </div>
          </div>

                <div className="unit-bulk-actions">
                  <button
                    type="button"
                    className="button button-compact"
                    disabled={savingAction === 'queue-review'}
                    onClick={() => { void handleQueueReview() }}
                  >
                    {savingAction === 'queue-review' ? 'Đang thêm…' : '★ Thêm cả bài vào ôn tập'}
                  </button>
                  {actionMessage && (
                    <span className="sample-label" role="status">
                      {actionMessage} <Link to="/review">Mở Ôn tập</Link>
                    </span>
                  )}
                </div>
          <div role="tabpanel" aria-labelledby={grammarTabId} hidden={sectionTab !== 'grammar'}>
            <div className="unit-panel-inner">
              <ol className="unit-grammar-list">
                {unit.grammar.map((point, index) => (
                  <li id={`grammar-${point.id}`} key={point.id} className="grammar-card" data-current={grammarIndex===index} onFocusCapture={()=>setGrammarIndex(index)} onClickCapture={()=>setGrammarIndex(index)}>
                    <button type="button" className="button button-secondary button-compact" disabled={viewed.includes(point.id)} onClick={()=>{setGrammarIndex(index);void markGrammar(point.id)}}>{viewed.includes(point.id)?'Đã xem mẫu này':'Đánh dấu đã xem'}</button>
                    <div className="stage-card-top">
                      <span className="pill pill-ready">Ngữ pháp {point.order}</span>
                      <span className="grammar-pattern" lang="ko">{point.pattern}</span>
                    </div>
                    <h2>{point.titleVi}</h2>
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
            </div>
          </div>
        </>
      )}
    </section>
  )
}
