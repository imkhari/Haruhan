import { alphabetGroups, lessonCatalog, textbookUnits, vocabItems } from './catalog'

export type NavIconName =
  | 'home'
  | 'map'
  | 'alphabet'
  | 'vocab'
  | 'grammar'
  | 'review'
  | 'dictionary'
  | 'settings'
  | 'account'

export interface LearningNavItem {
  readonly to: string
  readonly label: string
  readonly icon: NavIconName
  readonly end?: boolean
}

export const LEARNING_NAV_ITEMS: readonly LearningNavItem[] = [
  { to: '/', label: 'Trang chủ', icon: 'home', end: true },
  { to: '/learn', label: 'Lộ trình', icon: 'map' },
  { to: '/alphabet', label: 'Bảng chữ cái', icon: 'alphabet' },
  { to: '/vocab', label: 'Từ vựng', icon: 'vocab' },
  { to: '/grammar', label: 'Ngữ pháp', icon: 'grammar' },
  { to: '/review', label: 'Ôn tập', icon: 'review' },
  { to: '/dictionary', label: 'Tra từ điển', icon: 'dictionary' },
]

export interface StudyStageItem {
  readonly id: string
  readonly stageLabel: string
  readonly glyph: string
  readonly title: string
  readonly description: string
  readonly to: string
  readonly status: 'active' | 'upcoming'
  readonly ctaLabel: string
}

export const STUDY_STAGES: readonly StudyStageItem[] = [
  {
    id: 'stage-1-hangeul',
    stageLabel: 'Chặng 1',
    glyph: '한',
    title: 'Hangeul cơ bản',
    description: 'Học nguyên âm, phụ âm, cách ghép âm tiết, patchim và quy tắc phát âm.',
    to: '/learn',
    status: 'active',
    ctaLabel: 'Mở lộ trình Hangeul',
  },
  {
    id: 'stage-2-alphabet',
    stageLabel: 'Tra cứu',
    glyph: '글',
    title: 'Bảng chữ cái Hangeul',
    description: 'Xem cấu tạo chữ, cách đọc và mẫu ghép âm tiết.',
    to: '/alphabet',
    status: alphabetGroups.length ? 'active' : 'upcoming',
    ctaLabel: 'Mở bảng chữ cái',
  },
  {
    id: 'stage-3-vocab',
    stageLabel: 'Chặng 3',
    glyph: '말',
    title: 'Từ vựng nền tảng TOPIK I',
    description: 'Học nhóm từ vựng giao tiếp và TOPIK sơ cấp gắn ngữ cảnh hàng ngày.',
    to: '/vocab',
    status: vocabItems.length > 0 ? 'active' : 'upcoming',
    ctaLabel: vocabItems.length > 0 ? 'Học từ vựng' : 'Xem chủ đề từ vựng',
  },
  {
    id: 'stage-4-grammar',
    stageLabel: 'Chặng 4',
    glyph: '문',
    title: 'Ngữ pháp & Ghép câu',
    description: 'Cấu trúc câu cơ bản, trợ từ và thực hành phản xạ đọc hiểu ngắn.',
    to: '/grammar',
    status: textbookUnits.length > 0 ? 'active' : 'upcoming',
    ctaLabel: textbookUnits.length > 0 ? 'Học ngữ pháp' : 'Xem mục ngữ pháp',
  },
]

export interface StudyTopicItem {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly to: string
  readonly status: 'active' | 'upcoming'
}

export const STUDY_TOPICS: readonly StudyTopicItem[] = [
  {
    id: 'topic-hangeul-path',
    title: 'Lộ trình Hangeul khởi đầu',
    description: 'Bắt đầu với các bài học Hangeul ngắn và quiz nhận diện có lưu tiến độ.',
    to: '/learn',
    status: 'active',
  },
  {
    id: 'topic-alphabet',
    title: 'Bảng chữ cái Hangeul',
    description: 'Tra nhanh 40 ký tự Hangeul, khẩu hình và cách ghép vần từng âm.',
    to: '/alphabet',
    status: alphabetGroups.length ? 'active' : 'upcoming',
  },
  {
    id: 'topic-vocab',
    title: 'Từ vựng theo chủ đề',
    description: 'Kho từ vựng TOPIK I kèm ví dụ tiếng Việt và lưu tiến độ trên PostgreSQL.',
    to: '/vocab',
    status: vocabItems.length > 0 ? 'active' : 'upcoming',
  },
  {
    id: 'topic-grammar',
    title: 'Ngữ pháp cốt lõi',
    description: 'Điểm ngữ pháp nền tảng trình bày gọn theo mẫu câu dễ áp dụng.',
    to: '/grammar',
    status: textbookUnits.length > 0 ? 'active' : 'upcoming',
  },
  {
    id: 'topic-review',
    title: 'Ôn tập ngắt quãng',
    description: 'Tổng hợp những bài Hangeul và từ vựng đã học đến hạn ôn phản xạ nhớ lâu.',
    to: '/review',
    status: lessonCatalog.list().length > 0 || vocabItems.length > 0 || textbookUnits.length > 0 ? 'active' : 'upcoming',
  },
  {
    id: 'topic-dictionary',
    title: 'Tra từ điển Hàn – Việt',
    description: 'Tra cứu nhanh nghĩa tiếng Việt, từ loại và cách phát âm chuẩn.',
    to: '/dictionary',
    status: 'upcoming',
  },
]
