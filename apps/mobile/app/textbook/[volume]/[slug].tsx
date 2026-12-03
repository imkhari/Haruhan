import { useStudyTracking } from '../../../src/use-study-tracking'
import { CheckpointNotice } from '../../../src/checkpoint-notice'
import { useStudy } from '../../../src/study-context'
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
  type TextbookVocabStatus,
  type VocabPartOfSpeech,
} from '@haru/learning'
import { useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native'
import { ApiRequestError, createHttpTextbookRepository } from '../../../src/api'
import { findAudio, textbookUnits, textbookVolumes } from '../../../src/catalog'
import { usePreferences } from '../../../src/preferences-context'
import { Pronunciation, stopPronunciation } from '../../../src/pronunciation'
import { useSession } from '../../../src/session-context'
import { ActionButton, PrimaryLink, ProgressSummary, Screen, useUi, withInterfaceFont } from '../../../src/ui'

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

export default function TextbookUnitRoute(){
 const {volume,slug}=useLocalSearchParams<{volume:string;slug:string}>()
 return <TextbookUnitScreen key={`${volume}/${slug}`}/>
}
function TextbookUnitScreen() {
  const { colors, styles } = useUi()
  const unitStyle = makeunitStyle(colors)

  const { volume: volumeSlug, slug: unitSlug } = useLocalSearchParams<{ volume?: string; slug?: string }>()
  const volume = useMemo(
    () => textbookVolumes.find((entry) => entry.slug === volumeSlug),
    [volumeSlug],
  )
  const unit = useMemo(
    () => textbookUnits.find((entry) => entry.volumeId === volume?.id && entry.slug === unitSlug),
    [volume?.id, unitSlug],
  )

  const { state: sessionState, apiClient, retryConnection, startGuestSession, handleUnauthorized } = useSession()
  const { state: { preferences } } = usePreferences()
  const isLargeText = preferences.textScale === 'large'

  const repository = useMemo(() => createHttpTextbookRepository(apiClient), [apiClient])
  const getDetail = useMemo(() => createGetTextbookUnitDetail(textbookUnits, repository), [repository])
  const saveVocabState = useMemo(() => createSaveUnitVocabState(repository), [repository])
  const completeUnit = useMemo(() => createCompleteTextbookUnit(repository), [repository])
  const queueUnitReview = useMemo(() => createQueueUnitForReview(repository), [repository])

  const {repository:studyRepository}=useStudy()
  const interacted=useRef(false)
  const [wordFilter,setWordFilter]=useState<'all'|'known'|'unknown'>('all')
  const scrollRef=useRef<ScrollViewInstance>(null)
  const rootY=useRef(0)
  const grammarBaseY=useRef(0)
  const grammarOffsets=useRef<Record<string,number>>({})
  const grammarResume=useRef<string|null>(null)
  function scrollToGrammar(){
    const id=grammarResume.current
    if(!id||grammarOffsets.current[id]===undefined)return
    scrollRef.current?.scrollTo({y:rootY.current+grammarBaseY.current+grammarOffsets.current[id],animated:false})
    grammarResume.current=null
  }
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
  const [statusNote, setStatusNote] = useState<string | null>(null)
  const [errorNote, setErrorNote] = useState<string | null>(null)

  const [quizIndex, setQuizIndex] = useState(0)
  const [quizChoice, setQuizChoice] = useState('')
  const [quizChecked, setQuizChecked] = useState(false)
  const [quizScore, setQuizScore] = useState(0)

  const [typingIndex, setTypingIndex] = useState(0)
  const [typingInput, setTypingInput] = useState('')
  const [typingResult, setTypingResult] = useState<'correct' | 'wrong' | null>(null)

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
    setErrorNote(null)
    try {
      const detail = await getDetail.execute(unit.id)
      if (!detail) {
        setLoadState({ status: 'error', errorMessage: 'Không tải được bài giáo trình.' })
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
    grammarResume.current=mode==='grammar'?(unit?.grammar[restoreStudyPosition(unit?.grammar.map((g)=>g.id)??[],p?.grammar).index]?.id??null):null
    setSectionTab(mode==='grammar'?'grammar':mode==='flashcard'?'vocab':'practice')
    setQuizIndex(mode==='listening'?l:q);setQuizChoice('');setQuizChecked(false);setQuizScore(0);setQuizAttempted(0)
    setTypingInput('');setTypingResult(null)
    setCompletionIntent(checkpoint?.intent??'studying')
    const activeIds=mode==='grammar'?unit?.grammar.map((g)=>g.id)??[]:mode==='quiz'?quizQuestions.map((q)=>q.correctOptionId):mode==='listening'?listeningQuestions.map((q)=>q.correctOptionId):mode==='typing'?unit?.vocab.map((w)=>w.id)??[]:shuffled.map((w)=>w.id)
    const fallback=card.fallback||restoreStudyPosition(activeIds,p?.[mode]).fallback
    setResumeNote(fallback?'Mục cũ đã thay đổi; đã chọn mục hợp lệ gần nhất.':checkpoint?'Đã khôi phục vị trí. Đáp án đang gõ và điểm phiên cũ không được khôi phục; kết quả luyện tập tính từ lúc quay lại.':'')
  },loadState.status==='ready')
  function touchStudy(){interacted.current=true;tracking.touch();if(completionIntent==='completed')setCompletionIntent('studying')}
  useEffect(()=>{
    let live=true
    setViewed([]);setGrammarLoad('loading')
    if(unit)void studyRepository.viewed(unit.id).then((ids)=>{if(live){setViewed(ids);setGrammarLoad('ready')}}).catch(()=>{if(live)setGrammarLoad('error')})
    return()=>{live=false}
  },[unit,studyRepository])
  async function markGrammar(pointId:string){
    if(!unit)return
    setErrorNote(null)
    tracking.writer.record({...draft,intent:'studying',positions:{...draft.positions,grammar:{itemId:pointId,ordinal:unit.grammar.findIndex((g)=>g.id===pointId)}}})
    try {setViewed(await studyRepository.markViewed(unit.id,pointId));setGrammarLoad('ready')}
    catch {setErrorNote('Chưa lưu được trạng thái đã xem ngữ pháp. Hãy thử đánh dấu lại.')}
  }
  if (!volume || !unit) {
    return (
      <Screen>
        <Text accessibilityRole="header" style={styles.title}>Không tìm thấy bài học</Text>
        <PrimaryLink href="/" label="Về trang chủ" />
      </Screen>
    )
  }

  const currentCard = deck[Math.min(cardIndex,deck.length-1)]
  const vocabStatesById = loadState.status === 'ready' ? loadState.vocabStatesById : {}
  const knownCount = unit.vocab.filter((word) => vocabStatesById[word.id] === 'known').length
  const activeQuestions = studyMode === 'listening' ? listeningQuestions : quizQuestions
  const activeQuestion = activeQuestions[quizIndex]
  const currentTypingWord = unit.vocab[typingIndex]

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
  async function handleSetWordState(vocabId: string, status: TextbookVocabStatus, advance = false) {
    if (savingAction) return
    setSavingAction(vocabId)
    setErrorNote(null)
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
      if (advance && deck.length > 1) {
        stopPronunciation()
        setIsFlipped(false)
        setCardIndex((prev) => (deckResult.filter==='known'&&status==='unknown'||deckResult.filter==='unknown'&&status==='known')?Math.min(prev,Math.max(0,deck.length-2)):(prev + 1) % deck.length)
      }
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setErrorNote(error instanceof Error ? error.message : 'Chưa lưu được trạng thái từ vựng.')
    } finally {
      setSavingAction(null)
    }
  }

  async function handleCompleteUnit() {
    if (!unit || savingAction) return
    setSavingAction('complete-unit')
    setErrorNote(null)
    setStatusNote(null)
    try {
      await completeUnit.execute(unit.id)
      tracking.touch();setCompletionIntent('completed')
      setLoadState((prev) => (prev.status === 'ready' ? { ...prev, completed: true } : prev))
      setStatusNote('Đã tự đánh dấu hoàn thành bài học.')
    } catch (error) {
      setErrorNote(error instanceof Error ? error.message : 'Chưa lưu được tiến độ bài.')
    } finally {
      setSavingAction(null)
    }
  }

  async function handleQueueReview() {
    if (!unit || savingAction) return
    setSavingAction('queue-review')
    setErrorNote(null)
    setStatusNote(null)
    try {
      const { queuedCount } = await queueUnitReview.execute(unit.id)
      setStatusNote(`Đã đưa ${queuedCount} từ vào lịch ôn tập.`)
    } catch (error) {
      setErrorNote(error instanceof Error ? error.message : 'Không thêm được vào ôn tập.')
    } finally {
      setSavingAction(null)
    }
  }

  const currentCardAudio = currentCard?.audio
    ? findAudio(currentCard.audio.src, currentCard.audio.creditId)
    : undefined

  return (
    <Screen scrollRef={scrollRef}><View onLayout={(event)=>{rootY.current=event.nativeEvent.layout.y}} onTouchStart={touchStudy} style={{gap:16}}>
      <Text accessibilityRole="header" style={styles.title}>
        Bài {unit.order}: {unit.titleKo} — {unit.titleVi}
      </Text>
      <Text style={styles.body}>{unit.objectiveVi}</Text>

      {loadState.status === 'loading' && (
        <Text accessibilityLiveRegion="polite" style={styles.body}>Đang tải bài giáo trình…</Text>
      )}

      {loadState.status === 'error' && (
        <View style={[styles.statusPanel, styles.statusPanelError]}>
          <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>⚠ {loadState.errorMessage}</Text>
          <ActionButton
            label="Thử lại"
            onPress={() => { void (sessionState.status === 'error' ? retryConnection() : refresh()) }}
          />
        </View>
      )}

      {loadState.status === 'unauthenticated' && (
        <View style={[styles.statusPanel, unitStyle.card]}>
          <Text style={styles.body}>Bật phiên khách hoặc đăng nhập để lưu tiến độ học.</Text>
          <View style={styles.actionRow}>
            <ActionButton label="Học thử ngay (Khách)" onPress={() => { void startGuestSession() }} />
            <PrimaryLink href="/account" label="Đăng nhập" secondary />
          </View>
        </View>
      )}

      {loadState.status === 'ready' && (
        <>
          <ProgressSummary completedCount={knownCount} totalCount={unit.vocab.length} label="Từ vựng đã thuộc" noun="từ" />

          <ActionButton
            label={loadState.completed ? '✓ Đã hoàn thành bài' : 'Tự đánh dấu hoàn thành bài'}
            disabled={loadState.completed || savingAction === 'complete-unit'}
            secondary={loadState.completed}
            onPress={() => { void handleCompleteUnit() }}
          />

          <View style={styles.actionRow}>
            <ActionButton
              label={`Từ vựng (${unit.vocab.length})`}
              secondary={sectionTab === 'grammar'}
              onPress={()=>{touchStudy();stopPronunciation();setSectionTab(studyMode==='flashcard'?'vocab':'practice')}}
            />
            <ActionButton
              label={`Ngữ pháp (${unit.grammar.length})`}
              secondary={sectionTab !== 'grammar'}
              onPress={() => {
                stopPronunciation()
                setSectionTab('grammar')
              }}
            />
          </View>


          {loadState.completed&&<View style={styles.statusPanel}><Text style={styles.body}>Đã tự xác nhận hoàn thành; có thể ôn lại bất kỳ phần nào.</Text>{(()=>{const next=nextTextbookUnit(textbookUnits,textbookVolumes,unit);const nextVolume=textbookVolumes.find((v)=>v.id===next?.volumeId);return next&&nextVolume?<PrimaryLink href={{pathname:'/textbook/[volume]/[slug]',params:{volume:nextVolume.slug,slug:next.slug}}} label="Sang bài tiếp theo"/>:<Text style={styles.body}>Cuối các quyển đang có nội dung. Quyển còn lại Sắp ra mắt.</Text>})()}</View>}
              {statusNote && (
                <Text accessibilityLiveRegion="polite" style={styles.statusSuccessText}>{statusNote}</Text>
              )}
              {errorNote && (
                <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>⚠ {errorNote}</Text>
              )}

          <CheckpointNotice tracking={tracking}/>
          {!!resumeNote&&<Text accessibilityLiveRegion="polite" style={styles.body}>{resumeNote}</Text>}
          <Text style={styles.body}>{grammarLoad==='ready'?`Đã xem ${viewed.length}/${unit.grammar.length} mẫu ngữ pháp`:grammarLoad==='loading'?'Đang tải trạng thái ngữ pháp…':'Chưa tải được trạng thái đã xem; có thể đánh dấu lại.'} · Hoàn thành bài: {loadState.completed?'Đã tự xác nhận':'Chưa xác nhận'}</Text>
          {sectionTab !== 'grammar' ? (
            <View style={{ gap: 14 }}>
              {sectionTab==='vocab'&&<View style={styles.actionRow}>{(['all','known','unknown'] as const).map((filter)=><ActionButton key={filter} label={filter==='all'?'Tất cả từ':filter==='known'?'Lọc đã thuộc':'Lọc chưa thuộc'} secondary={deckResult.filter!==filter} onPress={()=>{touchStudy();stopPronunciation();setWordFilter(filter);setCardIndex(0);setIsFlipped(false)}}/>)}</View>}
              <View style={[styles.actionRow,sectionTab!=='vocab'&&{display:'none'}]}>
                <ActionButton
                  label={direction === 'ko-to-vi' ? 'KO → VI' : 'VI → KO'}
                  secondary
                  onPress={() => {
                    setDirection((prev) => (prev === 'ko-to-vi' ? 'vi-to-ko' : 'ko-to-vi'))
                    setIsFlipped(false)
                  }}
                />
                <ActionButton
                  label="Xáo trộn"
                  secondary
                  onPress={() => {
                    stopPronunciation()
                    setShuffleSeed((prev) => (prev ?? 0) + 1)
                    setCardIndex(0)
                    setIsFlipped(false)
                  }}
                />
              </View>

              <View style={styles.actionRow}>
                {(
                  [
                    ['flashcard', 'Flashcard'],
                    ['quiz', 'Trắc nghiệm'],
                    ['typing', 'Gõ từ'],
                    ['listening', 'Luyện nghe'],
                  ] as const
                ).map(([mode, label]) => (
                  <ActionButton
                    key={mode}
                    label={label}
                    secondary={studyMode !== mode}
                    onPress={() => selectStudyMode(mode)}
                  />
                ))}
              </View>

              {sectionTab==='vocab' && currentCard && (
                <View style={unitStyle.flashcardWrap}>
                  <Text style={styles.sample}>{cardIndex + 1} / {deck.length}</Text>
                  <Pressable
                    accessibilityRole="button"
                    style={unitStyle.flashcard}
                    onPress={() => setIsFlipped((prev) => !prev)}
                  >
                    <Text style={styles.sample}>{PART_OF_SPEECH_VI[currentCard.partOfSpeech]}</Text>
                    {!isFlipped ? (
                      <>
                        {direction === 'ko-to-vi' ? (
                          <Text accessibilityLanguage="ko-KR" style={[unitStyle.koreanHero, isLargeText && unitStyle.koreanHeroLarge]}>
                            {currentCard.korean}
                          </Text>
                        ) : (
                          <Text style={styles.lessonTitle}>{currentCard.meaningVi}</Text>
                        )}
                        <Text style={styles.sample}>Chạm để lật thẻ</Text>
                      </>
                    ) : (
                      <>
                        <Text accessibilityLanguage="ko-KR" style={unitStyle.koreanHero}>{currentCard.korean}</Text>
                        <Text style={styles.lessonTitle}>{currentCard.meaningVi}</Text>
                        {currentCard.hanjaVi && <Text style={unitStyle.hanja}>{currentCard.hanjaVi}</Text>}
                        {preferences.showRomanization && currentCard.romanization && (
                          <Text style={styles.body}>Phiên âm: {currentCard.romanization}</Text>
                        )}
                        <Text style={styles.body}>{currentCard.exampleKo} — {currentCard.exampleVi}</Text>
                      </>
                    )}
                  </Pressable>

                  {currentCardAudio && (
                    <Pronunciation
                      asset={currentCardAudio.asset}
                      credit={currentCardAudio.credit}
                      glyph={currentCard.korean}
                    />
                  )}

                  <View style={styles.actionRow}>
                    <ActionButton
                      label="< Trước"
                      secondary
                      onPress={() => {
                        stopPronunciation()
                        setIsFlipped(false)
                        setCardIndex((prev) => (prev - 1 + deck.length) % deck.length)
                      }}
                    />
                    <ActionButton
                      label="✕ Chưa thuộc"
                      secondary
                      disabled={savingAction === currentCard.id}
                      onPress={() => { void handleSetWordState(currentCard.id, 'unknown', true) }}
                    />
                    <ActionButton
                      label="✓ Đã thuộc"
                      disabled={savingAction === currentCard.id}
                      onPress={() => { void handleSetWordState(currentCard.id, 'known', true) }}
                    />
                    <ActionButton
                      label="Sau >"
                      secondary
                      onPress={() => {
                        stopPronunciation()
                        setIsFlipped(false)
                        setCardIndex((prev) => (prev + 1) % deck.length)
                      }}
                    />
                  </View>
                </View>
              )}

              {sectionTab==='practice' && (studyMode === 'quiz' || studyMode === 'listening') && (
                <View style={unitStyle.card}>
                  {activeQuestions.length === 0 ? (
                    <Text style={styles.body}>Chưa có câu hỏi khả dụng.</Text>
                  ) : quizIndex >= activeQuestions.length ? (
                    <View style={{ gap: 10 }}>
                      <Text style={styles.lessonTitle}>Hoàn thành: {quizScore}/{quizAttempted} câu đúng trong phiên này</Text>
                      <ActionButton label="Làm lại" onPress={restartPractice} />
                    </View>
                  ) : activeQuestion && (
                    <View style={{ gap: 10 }}>
                      <Text style={styles.sample}>Câu {quizIndex + 1}/{activeQuestions.length}</Text>
                      {activeQuestion.promptKo && (
                        <Text accessibilityLanguage="ko-KR" style={unitStyle.koreanHero}>{activeQuestion.promptKo}</Text>
                      )}
                      {activeQuestion.audio && (() => {
                        const resolved = findAudio(activeQuestion.audio.src, activeQuestion.audio.creditId)
                        return resolved ? (
                          <Pronunciation asset={resolved.asset} credit={resolved.credit} glyph={`Câu ${quizIndex + 1}`} />
                        ) : null
                      })()}
                      <Text style={styles.lessonTitle}>{activeQuestion.promptVi}</Text>
                      {activeQuestion.options.map((opt) => (
                        <Pressable
                          key={opt.id}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: quizChoice === opt.id }}
                          disabled={quizChecked}
                          style={[unitStyle.optionBtn, quizChoice === opt.id && unitStyle.optionSelected]}
                          onPress={() => setQuizChoice(opt.id)}
                        >
                          <Text style={styles.body}>{opt.label}</Text>
                        </Pressable>
                      ))}
                      {!quizChecked ? (
                        <ActionButton
                          label="Kiểm tra"
                          disabled={!quizChoice}
                          onPress={() => {
                            setQuizChecked(true)
                            setQuizAttempted((n)=>n+1)
                            if (quizChoice === activeQuestion.correctOptionId) setQuizScore((prev) => prev + 1)
                          }}
                        />
                      ) : (
                        <>
                          <Text style={styles.body}>{activeQuestion.explanationVi}</Text>
                          <ActionButton
                            label="Câu tiếp theo"
                            onPress={() => {
                              stopPronunciation()
                              setQuizIndex((prev) => prev + 1)
                              setQuizChoice('')
                              setQuizChecked(false)
                            }}
                          />
                        </>
                      )}
                    </View>
                  )}
                </View>
              )}

              {sectionTab==='practice' && studyMode === 'typing' && currentTypingWord && (
                <View style={unitStyle.card}>
                  <Text style={styles.sample}>Từ {typingIndex + 1}/{unit.vocab.length}</Text>
                  <Text style={styles.lessonTitle}>{currentTypingWord.meaningVi}</Text>
                  {currentTypingWord.hanjaVi && <Text style={unitStyle.hanja}>{currentTypingWord.hanjaVi}</Text>}
                  <Text style={styles.body}>{currentTypingWord.exampleVi}</Text>
                  <TextInput
                    style={unitStyle.input}
                    placeholder="Nhập chữ Hàn..."
                    value={typingInput}
                    onChangeText={setTypingInput}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  {typingResult && (
                    <Text style={typingResult === 'correct' ? styles.statusSuccessText : styles.statusErrorText}>
                      {typingResult === 'correct'
                        ? `✓ Chính xác! (${currentTypingWord.korean})`
                        : `✕ Chưa khớp. Đáp án: ${currentTypingWord.korean}`}
                    </Text>
                  )}
                  <View style={styles.actionRow}>
                    <ActionButton
                      label="Kiểm tra"
                      onPress={() => {
                        const { isCorrect } = evaluateTypedKoreanAnswer(currentTypingWord.korean, typingInput)
                        setTypingResult(isCorrect ? 'correct' : 'wrong')
                        if (isCorrect) void handleSetWordState(currentTypingWord.id, 'known')
                      }}
                    />
                    <ActionButton
                      label="Từ tiếp theo"
                      secondary
                      onPress={() => {
                        setTypingIndex((prev) => (prev + 1) % unit.vocab.length)
                        setTypingInput('')
                        setTypingResult(null)
                      }}
                    />
                  </View>
                </View>
              )}

              <ActionButton
                label="★ Thêm cả bài vào ôn tập"
                disabled={savingAction === 'queue-review'}
                onPress={() => { void handleQueueReview() }}
              />
              {unit.vocab.map((word) => {
                const isKnown = vocabStatesById[word.id] === 'known'
                const audio = word.audio ? findAudio(word.audio.src, word.audio.creditId) : undefined
                return (
                  <View key={word.id} style={[unitStyle.card, isKnown && unitStyle.cardDone]}>
                    <View style={unitStyle.rowBetween}>
                      <Text style={styles.sample}>{word.order}. {PART_OF_SPEECH_VI[word.partOfSpeech]}</Text>
                      <ActionButton
                        label={isKnown ? '✓ Đã thuộc' : 'Đánh dấu thuộc'}
                        secondary={!isKnown}
                        onPress={() => { void handleSetWordState(word.id, isKnown ? 'unknown' : 'known') }}
                      />
                    </View>
                    <Text accessibilityLanguage="ko-KR" style={unitStyle.koreanWord}>{word.korean}</Text>
                    {word.hanjaVi && <Text style={unitStyle.hanja}>{word.hanjaVi}</Text>}
                    <Text style={styles.lessonTitle}>{word.meaningVi}</Text>
                    {preferences.showRomanization && word.romanization && (
                      <Text style={styles.body}>Phiên âm: {word.romanization}</Text>
                    )}
                    <Text style={styles.body}>{word.exampleKo} — {word.exampleVi}</Text>
                    {audio && (
                      <Pronunciation asset={audio.asset} credit={audio.credit} glyph={word.korean} />
                    )}
                  </View>
                )
              })}
            </View>
          ) : (
            <View onLayout={(event)=>{grammarBaseY.current=event.nativeEvent.layout.y;requestAnimationFrame(scrollToGrammar)}} style={{ gap: 12 }}>
              {unit.grammar.map((point, index) => (
                <View key={point.id} onLayout={(event)=>{grammarOffsets.current[point.id]=event.nativeEvent.layout.y;requestAnimationFrame(scrollToGrammar)}} onTouchStart={()=>{touchStudy();setGrammarIndex(index)}} style={[unitStyle.card,grammarIndex===index&&{borderColor:colors.brand}]}>
                  <ActionButton label={viewed.includes(point.id)?'Đã xem mẫu này':'Đánh dấu đã xem'} disabled={viewed.includes(point.id)} onPress={()=>{setGrammarIndex(index);void markGrammar(point.id)}}/>
                  <Text style={styles.sample}>Ngữ pháp {point.order}</Text>
                  <Text accessibilityLanguage="ko-KR" style={unitStyle.koreanWord}>{point.pattern}</Text>
                  <Text style={styles.lessonTitle}>{point.titleVi}</Text>
                  <Text style={styles.body}>{point.explanationVi}</Text>
                  {point.examples.map((ex) => (
                    <View key={ex.korean} style={unitStyle.exampleBox}>
                      <Text accessibilityLanguage="ko-KR" style={styles.lessonTitle}>{ex.korean}</Text>
                      {preferences.showRomanization && ex.romanization && (
                        <Text style={styles.sample}>{ex.romanization}</Text>
                      )}
                      <Text style={styles.body}>{ex.vietnamese}</Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </View></Screen>
  )
}

const makeunitStyle = (colors: ReturnType<typeof useUi>['colors']) => withInterfaceFont(StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    gap: 8,
  },
  cardDone: {
    borderColor: colors.successBorder,
  },
  flashcardWrap: {
    gap: 10,
  },
  flashcard: {
    padding: 24,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.brand,
    backgroundColor: colors.surface,
    alignItems: 'center',
    gap: 8,
  },
  koreanHero: {
    color: colors.brandDark,
    fontSize: 32,
    fontWeight: '800',
  },
  koreanHeroLarge: {
    fontSize: 40,
  },
  koreanWord: {
    color: colors.brandDark,
    fontSize: 26,
    fontWeight: '700',
  },
  hanja: {
    color: colors.dark ? '#fdba74' : '#855124',
    fontSize: 13,
    fontWeight: '700',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  optionBtn: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  optionSelected: {
    borderColor: colors.brand,
    backgroundColor: colors.soft,
  },
  input: {
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: 10,
    padding: 12,
    fontSize: 18,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  exampleBox: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.background,
    gap: 4,
  },
}), colors.fontFamily)
