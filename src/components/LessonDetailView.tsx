import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Volume2,
  FileText,
  CreditCard,
  PlusCircle,
  Plus,
  Presentation,
  List,
  Sparkles,
  Pencil,
  Brush,
  BookOpen,
  CheckSquare,
  Printer,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Check,
} from 'lucide-react';
import { LevelInfo, Lesson, LevelId, FlashCard, ReadingText, GrammarNote, ComprehensiveExerciseSection } from '../types';
import { FlashcardDeck } from './FlashcardDeck';
import { ReadingTextRoom } from './ReadingTextRoom';
import { HanziClickable } from './HanziClickable';
import { playChineseAudio } from '../utils/speech';
import { VocabWordFlashcardModal } from './VocabWordFlashcardModal';
import { ReadingTextAudioBar } from './ReadingTextAudioBar';
import { GrammarSectionView } from './GrammarSectionView';
import { ComprehensiveExercisesView } from './ComprehensiveExercisesView';
import { HSK1_DEFAULT_EXERCISES } from '../data/hsk1Exercises';

export type LessonTabType = 'flashcards' | 'reading' | 'vocab-list' | 'grammar' | 'exercises' | 'hanzi-writer';

export interface ReadingTextVocabGroup {
  id: string;
  readingText: ReadingText | null;
  title: string;
  titleZh?: string;
  summary?: string;
  cards: FlashCard[];
}

export function groupFlashcardsByReadingText(
  flashcards: FlashCard[],
  readingTexts: ReadingText[]
): ReadingTextVocabGroup[] {
  if (!readingTexts || readingTexts.length === 0) {
    return [
      {
        id: 'all',
        readingText: null,
        title: 'Tất cả từ vựng',
        cards: flashcards,
      },
    ];
  }

  const textMatchers = readingTexts.map((rt) => {
    const combinedSentenceText = rt.sentences.map((s) => s.hanzi).join(' ');
    const combinedSentencePinyin = rt.sentences.map((s) => s.pinyin || '').join(' ').toLowerCase();
    const sentenceList = rt.sentences;
    return {
      rt,
      combinedSentenceText,
      combinedSentencePinyin,
      sentenceList,
    };
  });

  const groups: ReadingTextVocabGroup[] = readingTexts.map((rt, idx) => ({
    id: rt.id || `rt-${idx}`,
    readingText: rt,
    title: rt.title,
    titleZh: rt.titleZh,
    summary: rt.summary,
    cards: [],
  }));

  const unassignedCards: FlashCard[] = [];

  flashcards.forEach((card) => {
    const cleanHanzi = card.hanzi.replace(/\([^)]*\)/g, '').trim();
    const cleanExample = card.exampleSentence?.hanzi
      ? card.exampleSentence.hanzi.replace(/\([^)]*\)/g, '').trim()
      : '';

    let matchedIdx = -1;

    // 0. Explicit assignment: if teacher assigned card.readingTextId to a specific Bài khóa
    if (card.readingTextId === 'supplemental') {
      unassignedCards.push(card);
      return;
    }
    if (card.readingTextId) {
      matchedIdx = groups.findIndex((g) => g.id === card.readingTextId);
    }

    // 1. Exact Example Sentence match: if card's example sentence matches an exact sentence in a Bài khóa
    if (matchedIdx === -1 && cleanExample) {
      matchedIdx = textMatchers.findIndex((m) =>
        m.sentenceList.some((s) => s.hanzi.replace(/\([^)]*\)/g, '').trim() === cleanExample)
      );
    }

    // 2. Direct match: cleanHanzi appears in reading text sentences
    if (matchedIdx === -1 && cleanHanzi) {
      matchedIdx = textMatchers.findIndex((m) => m.combinedSentenceText.includes(cleanHanzi));
    }

    // 3. Partial Example sentence match
    if (matchedIdx === -1 && cleanExample) {
      matchedIdx = textMatchers.findIndex(
        (m) =>
          m.combinedSentenceText.includes(cleanExample) ||
          cleanExample.includes(m.combinedSentenceText) ||
          m.sentenceList.some(
            (s) => s.hanzi.includes(cleanExample) || cleanExample.includes(s.hanzi)
          )
      );
    }

    // 4. Fallback: all individual characters appear in text
    if (matchedIdx === -1 && cleanHanzi.length > 1) {
      const chars = Array.from(cleanHanzi);
      matchedIdx = textMatchers.findIndex((m) =>
        chars.every((c) => m.combinedSentenceText.includes(c))
      );
    }

    if (matchedIdx !== -1) {
      groups[matchedIdx].cards.push(card);
    } else {
      unassignedCards.push(card);
    }
  });

  // Giữ tất cả các nhóm Bài khóa (kể cả khi tạm thời có 0 từ) để giáo viên luôn có thể bấm "+ Thêm từ vựng"
  const result: ReadingTextVocabGroup[] = [...groups];

  if (unassignedCards.length > 0) {
    result.push({
      id: 'supplemental',
      readingText: null,
      title: 'Từ vựng bổ sung & mở rộng',
      summary: 'Các từ vựng bổ trợ và luyện tập thêm của bài học',
      cards: unassignedCards,
    });
  }

  return result.length > 0
    ? result
    : [
        {
          id: 'all',
          readingText: null,
          title: 'Tất cả từ vựng',
          cards: flashcards,
        },
      ];
}

interface LessonDetailViewProps {
  levelInfo: LevelInfo;
  lessons: Lesson[];
  initialLessonId?: string;
  initialTab?: LessonTabType;
  onBack: () => void;
  onSelectLessonChange?: (lessonId: string) => void;
  onSelectTabChange?: (tab: LessonTabType) => void;
  onOpenTeacherModal: (levelId: LevelId, lessonId?: string) => void;
  isSlideModeActive: boolean;
  onToggleSlideMode: () => void;
  onEditCard?: (
    card: FlashCard,
    levelId: LevelId,
    lessonId: string,
    readingTextId?: string
  ) => void;
  onAddCardToReadingText?: (
    levelId: LevelId,
    lessonId: string,
    readingTextId?: string,
    readingTextTitle?: string
  ) => void;
  onReorderFlashcards?: (
    levelId: LevelId,
    lessonId: string,
    reorderedFlashcards: FlashCard[]
  ) => void;
  onEditText?: (text: ReadingText, levelId: LevelId, lessonId: string) => void;
  onUpdateTextAudio?: (
    levelId: LevelId,
    lessonId: string,
    textId: string,
    updatedFields: Partial<ReadingText>
  ) => void;
  onUpdateGrammarNote?: (
    levelId: LevelId,
    lessonId: string,
    grammarIndex: number,
    updatedNote: GrammarNote
  ) => void;
  onUpdateExercises?: (
    levelId: LevelId,
    lessonId: string,
    updatedExercises: ComprehensiveExerciseSection[]
  ) => void;
  onShowStroke?: (char: string) => void;
  onOpenStrokeWorksheet?: (chars: string, title?: string) => void;
}

export const LessonDetailView: React.FC<LessonDetailViewProps> = ({
  levelInfo,
  lessons,
  initialLessonId,
  initialTab = 'vocab-list',
  onBack,
  onSelectLessonChange,
  onSelectTabChange,
  onOpenTeacherModal,
  isSlideModeActive,
  onToggleSlideMode,
  onEditCard,
  onAddCardToReadingText,
  onReorderFlashcards,
  onEditText,
  onUpdateTextAudio,
  onUpdateGrammarNote,
  onUpdateExercises,
  onShowStroke,
  onOpenStrokeWorksheet,
}) => {
  const [currentLessonId, setCurrentLessonId] = useState<string>(
    initialLessonId || lessons[0]?.id || ''
  );
  const [activeTab, setActiveTab] = useState<LessonTabType>(initialTab);

  // Only sync when parent explicitly changes initialLessonId
  useEffect(() => {
    if (initialLessonId) {
      setCurrentLessonId(initialLessonId);
    }
  }, [initialLessonId]);

  // Only sync when parent explicitly changes initialTab
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Ensure currentLessonId points to a valid lesson in the current level
  const selectedLessonIndex = useMemo(() => {
    if (!lessons.length) return 0;
    const idx = lessons.findIndex((l) => l.id === currentLessonId);
    return idx !== -1 ? idx : 0;
  }, [lessons, currentLessonId]);

  const currentLesson = lessons[selectedLessonIndex] || lessons[0] || null;

  // Quản lý việc lọc / hiển thị từ vựng theo từng bài khóa
  const [selectedVocabTextId, setSelectedVocabTextId] = useState<string>('all');
  const [activeFlashcardWord, setActiveFlashcardWord] = useState<FlashCard | null>(null);
  const [tabDirection, setTabDirection] = useState<'right' | 'left' | 'fade'>('fade');

  // Kéo thả sắp xếp thứ tự từ vựng (đồng bộ Firestore)
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    groupId: string;
    cardId: string | null;
    position: 'before' | 'after';
  } | null>(null);
  const [reorderSavedNotice, setReorderSavedNotice] = useState<boolean>(false);
  const reorderNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (reorderNoticeTimerRef.current) {
        clearTimeout(reorderNoticeTimerRef.current);
      }
    };
  }, []);

  // Refs for smooth sliding active-tab indicator pill
  const tabBarRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const lessonButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [tabIndicator, setTabIndicator] = useState<{
    left: number;
    width: number;
    bg: string;
    ready: boolean;
  }>({ left: 0, width: 0, bg: '#DCFCE7', ready: false });

  const TAB_ORDER: LessonTabType[] = [
    'vocab-list',
    'flashcards',
    'reading',
    'grammar',
    'exercises',
    'hanzi-writer',
  ];

  const TAB_BG_COLORS: Record<LessonTabType, string> = {
    'vocab-list': '#DCF2E6',
    flashcards: '#DCF2E6',
    reading: '#DCF2E6',
    grammar: '#DCF2E6',
    exercises: '#DCF2E6',
    'hanzi-writer': '#DCF2E6',
  };

  useEffect(() => {
    setSelectedVocabTextId('all');
  }, [currentLessonId]);

  // Keep sliding active-tab pill aligned on tab change, lesson change, or window resize
  useLayoutEffect(() => {
    const updateIndicator = () => {
      const btn = tabButtonRefs.current[activeTab];
      if (!btn) return;
      setTabIndicator({
        left: btn.offsetLeft,
        width: btn.offsetWidth,
        bg: TAB_BG_COLORS[activeTab] || '#DCFCE7',
        ready: true,
      });
    };

    updateIndicator();
    const ro = new ResizeObserver(updateIndicator);
    if (tabBarRef.current) ro.observe(tabBarRef.current);
    window.addEventListener('resize', updateIndicator);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateIndicator);
    };
  }, [activeTab, currentLessonId, lessons.length]);

  const vocabGroups = useMemo(() => {
    if (!currentLesson) return [];
    return groupFlashcardsByReadingText(
      currentLesson.flashcards || [],
      currentLesson.readingTexts || []
    );
  }, [currentLesson]);

  const displayedVocabGroups = useMemo(() => {
    if (selectedVocabTextId === 'all') return vocabGroups;
    return vocabGroups.filter((g) => g.id === selectedVocabTextId);
  }, [vocabGroups, selectedVocabTextId]);

  const commitFlashcardReorder = (nextFlashcards: FlashCard[] | null) => {
    if (!nextFlashcards || !currentLesson || !onReorderFlashcards) return;
    onReorderFlashcards(levelInfo.id, currentLesson.id, nextFlashcards);
    setReorderSavedNotice(true);
    if (reorderNoticeTimerRef.current) {
      clearTimeout(reorderNoticeTimerRef.current);
    }
    reorderNoticeTimerRef.current = setTimeout(() => {
      setReorderSavedNotice(false);
    }, 2400);
  };

  const computeReorderedFlashcards = (
    sourceCardId: string,
    targetGroupId: string,
    targetCardId: string | null,
    position: 'before' | 'after'
  ): FlashCard[] | null => {
    if (!currentLesson) return null;
    const allFlashcards = currentLesson.flashcards || [];
    const sourceGroup = vocabGroups.find((g) => g.cards.some((c) => c.id === sourceCardId));
    const targetGroup = vocabGroups.find((g) => g.id === targetGroupId);
    if (!sourceGroup || !targetGroup) return null;

    // Trường hợp 1: Sắp xếp lại thứ tự trong cùng 1 nhóm Bài khóa
    if (sourceGroup.id === targetGroup.id) {
      if (sourceCardId === targetCardId) return null;
      const groupCards = [...sourceGroup.cards];
      const fromIdx = groupCards.findIndex((c) => c.id === sourceCardId);
      if (fromIdx === -1) return null;
      const [movedCard] = groupCards.splice(fromIdx, 1);

      if (targetCardId) {
        const tIdx = groupCards.findIndex((c) => c.id === targetCardId);
        if (tIdx === -1) return null;
        const insertIdx = position === 'after' ? tIdx + 1 : tIdx;
        groupCards.splice(insertIdx, 0, movedCard);
      } else {
        groupCards.push(movedCard);
      }

      const unchanged = groupCards.every((c, idx) => c.id === sourceGroup.cards[idx]?.id);
      if (unchanged) return null;

      const groupIdSet = new Set(sourceGroup.cards.map((c) => c.id));
      let cursor = 0;
      return allFlashcards.map((c) => (groupIdSet.has(c.id) ? groupCards[cursor++] : c));
    }

    // Trường hợp 2: Kéo từ sang nhóm Bài khóa khác (cập nhật readingTextId tương ứng)
    const sourceCard = allFlashcards.find((c) => c.id === sourceCardId);
    if (!sourceCard) return null;

    const updatedReadingTextId = targetGroup.readingText
      ? targetGroup.readingText.id
      : targetGroup.id === 'supplemental'
      ? 'supplemental'
      : sourceCard.readingTextId;

    const movedCard: FlashCard = {
      ...sourceCard,
      readingTextId: updatedReadingTextId,
    };

    const withoutSource = allFlashcards.filter((c) => c.id !== sourceCardId);

    if (targetCardId) {
      const tIdx = withoutSource.findIndex((c) => c.id === targetCardId);
      if (tIdx !== -1) {
        const insertIdx = position === 'after' ? tIdx + 1 : tIdx;
        withoutSource.splice(insertIdx, 0, movedCard);
        return withoutSource;
      }
    }

    const lastTargetCard = targetGroup.cards[targetGroup.cards.length - 1];
    if (lastTargetCard) {
      const lastIdx = withoutSource.findIndex((c) => c.id === lastTargetCard.id);
      if (lastIdx !== -1) {
        withoutSource.splice(lastIdx + 1, 0, movedCard);
        return withoutSource;
      }
    }

    withoutSource.push(movedCard);
    return withoutSource;
  };

  const handleMoveCardInGroup = (groupId: string, cardId: string, delta: -1 | 1) => {
    const group = vocabGroups.find((g) => g.id === groupId);
    if (!group) return;
    const idx = group.cards.findIndex((c) => c.id === cardId);
    const targetIdx = idx + delta;
    if (idx === -1 || targetIdx < 0 || targetIdx >= group.cards.length) return;
    const targetCard = group.cards[targetIdx];
    const next = computeReorderedFlashcards(
      cardId,
      groupId,
      targetCard.id,
      delta < 0 ? 'before' : 'after'
    );
    commitFlashcardReorder(next);
  };

  const handleSelectLesson = (lesson: Lesson) => {
    const prevIdx = selectedLessonIndex;
    const nextIdx = lessons.findIndex((l) => l.id === lesson.id);
    if (nextIdx !== -1 && nextIdx !== prevIdx) {
      setTabDirection(nextIdx > prevIdx ? 'right' : 'left');
    } else {
      setTabDirection('fade');
    }
    setCurrentLessonId(lesson.id);
    onSelectLessonChange?.(lesson.id);
    lessonButtonRefs.current[lesson.id]?.scrollIntoView({
      behavior: 'smooth',
      inline: 'nearest',
      block: 'nearest',
    });
  };

  const handleSwitchTab = (tab: LessonTabType) => {
    if (tab === activeTab) return;
    const prevIdx = TAB_ORDER.indexOf(activeTab);
    const nextIdx = TAB_ORDER.indexOf(tab);
    setTabDirection(nextIdx >= prevIdx ? 'right' : 'left');
    setActiveTab(tab);
    onSelectTabChange?.(tab);
    tabButtonRefs.current[tab]?.scrollIntoView({
      behavior: 'smooth',
      inline: 'nearest',
      block: 'nearest',
    });
  };

  // Extract unique Chinese characters in current lesson for Hanzi Writer tab
  const lessonCharacters = useMemo(() => {
    if (!currentLesson) return [];
    const seen = new Set<string>();
    const list: Array<{ char: string; word: string; pinyin: string; meaning: string }> = [];
    for (const card of currentLesson.flashcards) {
      const cleanWord = card.hanzi.replace(/\([^)]*\)/g, '').trim();
      const chars = cleanWord.match(/[\u4e00-\u9fff]/g) || [];
      for (const ch of chars) {
        if (!seen.has(ch)) {
          seen.add(ch);
          list.push({
            char: ch,
            word: cleanWord,
            pinyin: card.pinyin,
            meaning: card.meaning,
          });
        }
      }
    }
    return list;
  }, [currentLesson]);

  if (!currentLesson) {
    return (
      <div className="cute-card p-10 text-center space-y-4 max-w-md mx-auto">
        <h3 className="text-xl font-black text-black">Chưa có bài học nào</h3>
        <button
          onClick={() => onOpenTeacherModal(levelInfo.id)}
          className="cute-btn px-4 py-2 bg-[#DCFCE7] text-black font-extrabold text-xs rounded-xl inline-flex items-center gap-2"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Tạo Bài Học Mới</span>
        </button>
      </div>
    );
  }

  const grammarList = currentLesson.grammarNotes || currentLesson.grammarPoints || [];
  const currentLessonExercises = currentLesson.exercises || HSK1_DEFAULT_EXERCISES[currentLesson.id] || [];
  const totalExerciseCount = currentLessonExercises.reduce(
    (acc, s) => acc + (s.questions?.length || 0),
    0
  );

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Level Header Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-stone-300">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 flex items-center justify-center text-zinc-800 transition-colors shrink-0 cursor-pointer"
            aria-label="Quay lại lộ trình bài học"
            title="Quay lại lộ trình bài học"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-zinc-700">
                <span className="font-hanzi text-zinc-900">{levelInfo.code}</span> · {levelInfo.title}
              </span>
              <span className="font-bold px-2 py-0.5 rounded-md bg-[#DCF2E6] border border-[#9BD2B4]/80 text-[#0B4326] tabular-nums">
                Bài {currentLesson.lessonNumber} / {lessons.length}
              </span>
              {currentLesson.titleZh && (
                <span className="font-hanzi text-sm text-zinc-800 px-2 py-0.5 rounded-md bg-[#EFECE4] border border-stone-300/70">
                  {currentLesson.titleZh}
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-[-0.02em] text-zinc-950">
              {currentLesson.titleVi}
            </h1>
            {currentLesson.titlePinyin && (
              <p className="text-xs font-semibold text-[#146C40]">
                {currentLesson.titlePinyin}
              </p>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenTeacherModal(levelInfo.id, currentLesson.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-stone-100 text-zinc-900 border border-stone-300 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-[#146C40]" aria-hidden="true" />
            <span>Thêm bài khóa / audio</span>
          </button>

          <button
            type="button"
            onClick={onToggleSlideMode}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-zinc-950 hover:bg-zinc-800 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            <Presentation className="w-4 h-4" aria-hidden="true" />
            <span>Trình chiếu</span>
          </button>
        </div>
      </div>

      {/* Quick Lesson Switcher Strip (Bài 1 -> Bài 15) */}
      {lessons.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {lessons.map((les, idx) => (
            <button
              key={les.id}
              type="button"
              ref={(el) => {
                lessonButtonRefs.current[les.id] = el;
              }}
              onClick={() => handleSelectLesson(les)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                selectedLessonIndex === idx
                  ? 'bg-zinc-950 text-white font-bold'
                  : 'bg-white text-zinc-800 border border-stone-300 hover:bg-stone-100 hover:text-zinc-950'
              }`}
              title={les.titleVi}
            >
              Bài {les.lessonNumber}
            </button>
          ))}
        </div>
      )}

      {/* Lesson Navigation Tabs (with smooth sliding pill indicator) */}
      <div
        ref={tabBarRef}
        className="relative flex items-center gap-1 p-1 bg-white border border-stone-300/95 rounded-xl shadow-[0_2px_8px_-4px_rgba(17,19,21,0.08)] overflow-x-auto"
      >
        {/* Sliding Active Pill Background */}
        {tabIndicator.ready && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-lg border border-[#9BD2B4] transition-[transform,width,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              width: `${tabIndicator.width}px`,
              transform: `translate3d(${tabIndicator.left}px, 0, 0)`,
              backgroundColor: tabIndicator.bg,
            }}
          />
        )}

        <button
          type="button"
          ref={(el) => {
            tabButtonRefs.current['vocab-list'] = el;
          }}
          onClick={() => handleSwitchTab('vocab-list')}
          className={`relative z-10 flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-colors duration-200 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'vocab-list'
              ? 'text-[#0B4326]'
              : 'text-zinc-700 hover:text-zinc-950'
          }`}
        >
          <List className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Từ vựng ({currentLesson.flashcards.length})</span>
        </button>

        <button
          type="button"
          ref={(el) => {
            tabButtonRefs.current['flashcards'] = el;
          }}
          onClick={() => handleSwitchTab('flashcards')}
          className={`relative z-10 flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-colors duration-200 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'flashcards'
              ? 'text-[#0B4326]'
              : 'text-zinc-700 hover:text-zinc-950'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Flashcard ({currentLesson.flashcards.length})</span>
        </button>

        <button
          type="button"
          ref={(el) => {
            tabButtonRefs.current['reading'] = el;
          }}
          onClick={() => handleSwitchTab('reading')}
          className={`relative z-10 flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-colors duration-200 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'reading'
              ? 'text-[#0B4326]'
              : 'text-zinc-700 hover:text-zinc-950'
          }`}
        >
          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Bài khóa ({currentLesson.readingTexts.length})</span>
        </button>

        {grammarList.length > 0 && (
          <button
            type="button"
            ref={(el) => {
              tabButtonRefs.current['grammar'] = el;
            }}
            onClick={() => handleSwitchTab('grammar')}
            className={`relative z-10 flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-colors duration-200 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'grammar'
                ? 'text-[#0B4326]'
                : 'text-zinc-700 hover:text-zinc-950'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ngữ pháp ({grammarList.length})</span>
          </button>
        )}

        <button
          type="button"
          ref={(el) => {
            tabButtonRefs.current['exercises'] = el;
          }}
          onClick={() => handleSwitchTab('exercises')}
          className={`relative z-10 flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-colors duration-200 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'exercises'
              ? 'text-[#0B4326]'
              : 'text-zinc-700 hover:text-zinc-950'
          }`}
        >
          <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Bài tập ({totalExerciseCount})</span>
        </button>

        <button
          type="button"
          ref={(el) => {
            tabButtonRefs.current['hanzi-writer'] = el;
          }}
          onClick={() => handleSwitchTab('hanzi-writer')}
          className={`relative z-10 flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-colors duration-200 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'hanzi-writer'
              ? 'text-[#0B4326]'
              : 'text-zinc-700 hover:text-zinc-950'
          }`}
        >
          <Brush className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Tập viết ({lessonCharacters.length})</span>
        </button>
      </div>

      {/* Main Content Stage (Smooth directional tab transition) */}
      <div
        key={`${currentLesson.id}-${activeTab}`}
        className={
          isSlideModeActive
            ? ''
            : tabDirection === 'right'
            ? 'tab-panel-enter-right'
            : tabDirection === 'left'
            ? 'tab-panel-enter-left'
            : 'tab-panel-fade'
        }
      >
      {activeTab === 'flashcards' && (
        <FlashcardDeck
          cards={currentLesson.flashcards}
          lessonTitle={currentLesson.titleVi}
          isSlideModeActive={isSlideModeActive}
          onToggleSlideMode={onToggleSlideMode}
          onEditCard={(card) => onEditCard && onEditCard(card, levelInfo.id, currentLesson.id)}
          onShowStroke={onShowStroke}
        />
      )}

      {activeTab === 'reading' && (
        <ReadingTextRoom
          readingTexts={currentLesson.readingTexts}
          lessonTitle={currentLesson.titleVi}
          levelId={levelInfo.id}
          lessonId={currentLesson.id}
          onOpenTeacherModal={() => onOpenTeacherModal(levelInfo.id, currentLesson.id)}
          onEditText={(txt) => onEditText && onEditText(txt, levelInfo.id, currentLesson.id)}
          onUpdateTextAudio={(textId, updatedFields) =>
            onUpdateTextAudio &&
            onUpdateTextAudio(levelInfo.id, currentLesson.id, textId, updatedFields)
          }
          onShowStroke={onShowStroke}
        />
      )}

      {activeTab === 'vocab-list' && (
        <div className="space-y-4">
          {/* Header Bar & Reading Text Filter Pills */}
          <div className="bg-white rounded-2xl border border-stone-300/95 shadow-[0_3px_12px_-5px_rgba(17,19,21,0.08)] p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-200">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#DCF2E6] border border-[#9BD2B4] flex items-center justify-center font-hanzi text-base text-[#0B4326] shrink-0">
                  词
                </div>
                <div>
                  <h3 className="font-bold text-zinc-950 text-base">
                    Từ vựng theo bài khóa · {currentLesson.titleVi}
                  </h3>
                  <p className="text-xs text-zinc-700">
                    Kéo biểu tượng <span className="font-bold text-zinc-900">⋮⋮</span> để sắp xếp thứ tự khớp với audio
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                {reorderSavedNotice && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0B4326] px-2.5 py-1 rounded-full bg-[#DCF2E6] border border-[#9BD2B4]">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Đã lưu thứ tự</span>
                  </span>
                )}
                <span className="text-xs font-semibold text-zinc-800 px-2.5 py-1 rounded-full bg-[#EFECE4] border border-stone-300/70 tabular-nums shrink-0">
                  {currentLesson.flashcards.length} từ
                </span>
              </div>
            </div>

            {/* Reading Text Filter Pills */}
            {vocabGroups.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedVocabTextId('all')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    selectedVocabTextId === 'all'
                      ? 'bg-[#EAF6EF] text-[#115232] font-semibold'
                      : 'bg-[#F7F7F4] text-zinc-600 hover:bg-stone-200/70'
                  }`}
                >
                  <span>Tất cả ({currentLesson.flashcards.length})</span>
                </button>

                {vocabGroups.map((group) => {
                  const isSelected = selectedVocabTextId === group.id;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      onClick={() => setSelectedVocabTextId(group.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                        isSelected
                          ? 'bg-[#EAF6EF] text-[#115232] font-semibold'
                          : 'bg-[#F7F7F4] text-zinc-600 hover:bg-stone-200/70'
                      }`}
                    >
                      <span>{group.title}</span>
                      {group.titleZh && (
                        <span className="font-hanzi text-xs opacity-75">({group.titleZh})</span>
                      )}
                      <span className="text-[11px] opacity-70 tabular-nums">
                        {group.cards.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Grouped Reading Text Vocabulary Sections */}
          <div className="space-y-5">
            {displayedVocabGroups.map((group) => (
              <div key={group.id} className="bg-white rounded-2xl border border-stone-300/95 overflow-hidden shadow-[0_4px_14px_-6px_rgba(17,19,21,0.09)]">
                {/* Group Header */}
                <div className="p-4 sm:p-5 border-b border-stone-300/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F5F4EF]">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-[#DCF2E6] border border-[#9BD2B4] text-[#0B4326] flex items-center justify-center shrink-0">
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      </div>
                      <h4 className="font-bold text-zinc-950 text-base">{group.title}</h4>
                      {group.titleZh && (
                        <span className="font-hanzi text-sm text-zinc-700 font-normal">
                          ({group.titleZh})
                        </span>
                      )}
                      <span className="text-xs font-semibold text-zinc-800 px-2 py-0.5 rounded-full bg-white border border-stone-300 tabular-nums">
                        {group.cards.length} từ
                      </span>
                    </div>
                    {group.summary && (
                      <p className="text-xs text-zinc-700 pl-9 leading-relaxed">
                        {group.summary}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
                    {onAddCardToReadingText && (
                      <button
                        type="button"
                        onClick={() =>
                          onAddCardToReadingText(
                            levelInfo.id,
                            currentLesson.id,
                            group.readingText?.id,
                            group.title
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EAF6EF] hover:bg-[#DDF0E5] text-[#115232] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                        title={`Thêm từ vựng còn thiếu vào ${group.title}`}
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Thêm từ</span>
                      </button>
                    )}

                    {group.readingText && (
                      <button
                        type="button"
                        onClick={() => handleSwitchTab('reading')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-stone-100 text-zinc-700 text-xs font-medium rounded-lg border border-stone-200 transition-colors cursor-pointer"
                        title="Chuyển sang xem bài khóa tương ứng"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
                        <span>Xem bài khóa</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Phát Audio từ vựng riêng biệt cho bài khóa này (tách biệt hoàn toàn với audio bài khóa) */}
                {group.readingText && (
                  <ReadingTextAudioBar
                    readingText={group.readingText}
                    levelId={levelInfo.id}
                    lessonId={currentLesson.id}
                    mode="vocab"
                    cards={group.cards}
                    onUpdateTextAudio={(fields) =>
                      onUpdateTextAudio &&
                      onUpdateTextAudio(
                        levelInfo.id,
                        currentLesson.id,
                        group.readingText!.id,
                        fields
                      )
                    }
                  />
                )}

                {/* Vocabulary Cards List */}
                {group.cards.length === 0 ? (
                  <div
                    onDragOver={(e) => {
                      if (!onReorderFlashcards || !draggedCardId) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dropTarget?.groupId !== group.id || dropTarget?.cardId !== null) {
                        setDropTarget({ groupId: group.id, cardId: null, position: 'after' });
                      }
                    }}
                    onDragLeave={() => {
                      if (dropTarget?.groupId === group.id && dropTarget?.cardId === null) {
                        setDropTarget(null);
                      }
                    }}
                    onDrop={(e) => {
                      if (!onReorderFlashcards) return;
                      e.preventDefault();
                      const sourceId = draggedCardId || e.dataTransfer.getData('text/plain');
                      if (sourceId) {
                        const next = computeReorderedFlashcards(sourceId, group.id, null, 'after');
                        commitFlashcardReorder(next);
                      }
                      setDraggedCardId(null);
                      setDropTarget(null);
                    }}
                    className={`p-6 text-center space-y-2.5 transition-colors ${
                      dropTarget?.groupId === group.id && dropTarget?.cardId === null
                        ? 'bg-[#DCFCE7]/50 border-2 border-dashed border-emerald-600'
                        : 'bg-white'
                    }`}
                  >
                    <p className="text-xs font-bold text-zinc-500">
                      {draggedCardId
                        ? `Thả từ vựng vào đây để chuyển sang ${group.title}`
                        : 'Chưa có từ vựng nào trong phần này.'}
                    </p>
                    {onAddCardToReadingText && (
                      <button
                        onClick={() =>
                          onAddCardToReadingText(
                            levelInfo.id,
                            currentLesson.id,
                            group.readingText?.id,
                            group.title
                          )
                        }
                        className="cute-btn px-3.5 py-1.5 bg-[#DCFCE7] hover:bg-emerald-200 text-black text-xs font-black rounded-xl border-2 border-black inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Thêm từ vựng cho {group.title}</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {group.cards.map((card, idx) => {
                      const cleanHanzi = card.hanzi.replace(/\([^)]*\)/g, '').trim();
                      const isDraggingThis = draggedCardId === card.id;
                      const isDropBefore =
                        dropTarget?.groupId === group.id &&
                        dropTarget?.cardId === card.id &&
                        dropTarget?.position === 'before' &&
                        draggedCardId !== card.id;
                      const isDropAfter =
                        dropTarget?.groupId === group.id &&
                        dropTarget?.cardId === card.id &&
                        dropTarget?.position === 'after' &&
                        draggedCardId !== card.id;

                      return (
                        <div
                          key={card.id}
                          draggable={Boolean(onReorderFlashcards)}
                          onDragStart={(e) => {
                            if (!onReorderFlashcards) return;
                            setDraggedCardId(card.id);
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', card.id);
                          }}
                          onDragOver={(e) => {
                            if (!onReorderFlashcards) return;
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                            if (draggedCardId === card.id) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            const position: 'before' | 'after' =
                              e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                            if (
                              dropTarget?.groupId !== group.id ||
                              dropTarget?.cardId !== card.id ||
                              dropTarget?.position !== position
                            ) {
                              setDropTarget({ groupId: group.id, cardId: card.id, position });
                            }
                          }}
                          onDragLeave={(e) => {
                            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                              if (dropTarget?.cardId === card.id) {
                                setDropTarget(null);
                              }
                            }
                          }}
                          onDrop={(e) => {
                            if (!onReorderFlashcards) return;
                            e.preventDefault();
                            const sourceId = draggedCardId || e.dataTransfer.getData('text/plain');
                            const rect = e.currentTarget.getBoundingClientRect();
                            const position: 'before' | 'after' =
                              e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                            if (sourceId && sourceId !== card.id) {
                              const next = computeReorderedFlashcards(
                                sourceId,
                                group.id,
                                card.id,
                                position
                              );
                              commitFlashcardReorder(next);
                            }
                            setDraggedCardId(null);
                            setDropTarget(null);
                          }}
                          onDragEnd={() => {
                            setDraggedCardId(null);
                            setDropTarget(null);
                          }}
                          className={`group/vocab relative p-4 sm:px-6 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                            isDraggingThis
                              ? 'opacity-45 bg-[#FAF6EE]'
                              : isDropBefore || isDropAfter
                              ? 'bg-[#DCFCE7]/30'
                              : 'hover:bg-[#FAF6EE]/60'
                          }`}
                        >
                          {/* Thanh chỉ báo vị trí thả (trên / dưới dòng) */}
                          {isDropBefore && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute top-0 left-3 right-3 h-1 rounded-full bg-emerald-600 z-20"
                            />
                          )}
                          {isDropAfter && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute bottom-0 left-3 right-3 h-1 rounded-full bg-emerald-600 z-20"
                            />
                          )}

                          <div className="space-y-2 flex-1">
                            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                              {onReorderFlashcards && (
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <span
                                    className="p-1 -ml-1 rounded-lg text-zinc-400 hover:text-black hover:bg-[#FAF6EE] cursor-grab active:cursor-grabbing transition-colors"
                                    title="Kéo thả để đổi thứ tự từ vựng"
                                  >
                                    <GripVertical className="w-4 h-4" />
                                  </span>
                                  {group.cards.length > 1 && (
                                    <div className="flex flex-col opacity-100 sm:opacity-0 sm:group-hover/vocab:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                                      <button
                                        type="button"
                                        disabled={idx === 0}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleMoveCardInGroup(group.id, card.id, -1);
                                        }}
                                        className="p-0.5 rounded text-zinc-500 hover:text-black hover:bg-[#DCFCE7] disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                                        title="Đưa lên 1 vị trí"
                                        aria-label={`Đưa từ ${card.hanzi} lên 1 vị trí`}
                                      >
                                        <ArrowUp className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={idx === group.cards.length - 1}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleMoveCardInGroup(group.id, card.id, 1);
                                        }}
                                        className="p-0.5 rounded text-zinc-500 hover:text-black hover:bg-[#DCFCE7] disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                                        title="Đưa xuống 1 vị trí"
                                        aria-label={`Đưa từ ${card.hanzi} xuống 1 vị trí`}
                                      >
                                        <ArrowDown className="w-3 h-3" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}

                              <span className="w-6 h-6 rounded-md bg-[#EFECE4] border border-stone-300/80 text-zinc-800 text-xs font-bold tabular-nums flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>

                              {/* Bấm vào từ sẽ mở Flashcard chạy tuần tự từng chữ Hán */}
                              <button
                                type="button"
                                onClick={() => setActiveFlashcardWord(card)}
                                className="font-hanzi text-3xl font-normal text-zinc-950 hover:text-[#146C40] transition-colors text-left cursor-pointer rounded-lg px-1.5 hover:bg-[#DCF2E6]/70"
                                title="Bấm để mở flashcard xem nét viết cả từ"
                              >
                                {card.hanzi}
                              </button>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-sm font-bold text-[#0B4326] bg-[#DCF2E6] border border-[#9BD2B4]/80 px-2.5 py-0.5 rounded-md">
                                  {card.pinyin}
                                </span>
                                <span className="text-xs text-zinc-800 font-semibold bg-[#EFECE4] border border-stone-300/70 px-2 py-0.5 rounded-md">
                                  {card.wordType}
                                </span>
                                {card.hanViet && (
                                  <span className="text-xs text-zinc-800 font-semibold px-2 py-0.5 rounded-md border border-stone-300 bg-white">
                                    Hán Việt: {card.hanViet}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="text-sm font-semibold text-zinc-900 pl-9">
                              {card.meaning}
                            </div>

                            {/* Full Example Sentence */}
                            {card.exampleSentence && card.exampleSentence.hanzi && (
                              <div className="ml-9 p-3 rounded-xl bg-[#F5F4EF] border border-stone-300/80 flex items-center justify-between gap-3">
                                <div className="space-y-0.5 text-xs">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-[11px] font-bold text-[#0B4326] bg-[#DCF2E6] border border-[#9BD2B4]/80 px-1.5 py-0.5 rounded">
                                      Ví dụ
                                    </span>
                                    <HanziClickable
                                      text={card.exampleSentence.hanzi}
                                      onShowStroke={onShowStroke || (() => {})}
                                      className="font-hanzi text-base text-zinc-950"
                                    />
                                    <span className="text-[#146C40] font-semibold">
                                      {card.exampleSentence.pinyin}
                                    </span>
                                  </div>
                                  <p className="text-zinc-700 font-medium">
                                    {card.exampleSentence.meaning}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => playChineseAudio(card.exampleSentence.hanzi)}
                                  className="p-2 rounded-lg bg-white hover:bg-[#DCF2E6] text-zinc-800 hover:text-[#0B4326] border border-stone-300 shrink-0 transition-colors cursor-pointer"
                                  aria-label="Nghe câu ví dụ"
                                  title="Nghe câu ví dụ"
                                >
                                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Action Buttons per word */}
                          <div className="flex flex-wrap items-center gap-1.5 pl-9 lg:pl-0 shrink-0">
                            <button
                              type="button"
                              onClick={() => setActiveFlashcardWord(card)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#F7F7F4] hover:bg-[#EAF6EF] text-zinc-700 hover:text-[#115232] border border-stone-200 transition-colors cursor-pointer"
                              title="Mở flashcard viết nét toàn bộ từ"
                            >
                              <Brush className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Tập viết</span>
                            </button>

                            {onEditCard && (
                              <button
                                type="button"
                                onClick={() =>
                                  onEditCard(
                                    card,
                                    levelInfo.id,
                                    currentLesson.id,
                                    group.readingText?.id
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white hover:bg-stone-100 text-zinc-600 border border-stone-200 transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Sửa</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                playChineseAudio(cleanHanzi, {
                                  customAudioUri: card.audioDataUri,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#EAF6EF] hover:bg-[#DDF0E5] text-[#115232] transition-colors cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Nghe</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'grammar' && grammarList.length > 0 && (
        <GrammarSectionView
          grammarList={grammarList}
          levelId={levelInfo.id}
          lessonId={currentLesson.id}
          lessonTitle={currentLesson.titleVi}
          onUpdateGrammarNote={onUpdateGrammarNote}
          onShowStroke={onShowStroke}
        />
      )}

      {activeTab === 'exercises' && (
        <ComprehensiveExercisesView
          exercises={currentLessonExercises}
          levelId={levelInfo.id}
          lessonId={currentLesson.id}
          lessonTitle={currentLesson.titleVi}
          onUpdateExercises={onUpdateExercises}
          onShowStroke={onShowStroke}
        />
      )}

      {activeTab === 'hanzi-writer' && (
        <div className="bg-white rounded-2xl border border-stone-200/90 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-100">
            <h3 className="text-base sm:text-lg font-semibold text-zinc-900">
              Tập viết chữ Hán · {currentLesson.titleVi}
            </h3>
            <div className="flex items-center gap-2">
              {onOpenStrokeWorksheet && lessonCharacters.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenStrokeWorksheet(
                      lessonCharacters.map((c) => c.char).join(''),
                      `Luyện viết thứ tự nét · ${currentLesson.titleVi}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1B7A4B] hover:bg-[#15633C] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tạo phiếu in A4</span>
                </button>
              )}
              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#F1F0EA] text-zinc-600 tabular-nums">
                {lessonCharacters.length} chữ
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
            {lessonCharacters.map((item) => (
              <button
                key={item.char}
                type="button"
                onClick={() => onShowStroke && onShowStroke(item.char)}
                className="group p-3.5 rounded-xl bg-[#F7F7F4] hover:bg-[#EAF6EF]/70 border border-stone-200/80 hover:border-[#C3E6D2] flex flex-col items-center text-center gap-1.5 transition-colors cursor-pointer"
              >
                <div className="w-16 h-16 rounded-xl border border-stone-200 bg-white flex items-center justify-center group-hover:border-[#1B7A4B]/40 transition-colors">
                  <span className="font-hanzi text-4xl text-zinc-900">{item.char}</span>
                </div>
                <span className="text-xs font-semibold text-[#115232] line-clamp-1">
                  {item.pinyin}
                </span>
                <span className="text-[11px] text-zinc-500 line-clamp-1">
                  {item.word}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      </div>

      {/* Modal Flashcard hiển thị chạy đồng thời tất cả các chữ Hán của từ */}
      {activeFlashcardWord && (
        <VocabWordFlashcardModal
          card={activeFlashcardWord}
          onClose={() => setActiveFlashcardWord(null)}
        />
      )}
    </div>
  );
};
