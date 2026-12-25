import React, { useState, useEffect, useCallback } from 'react';
import {
  Volume2,
  Eye,
  EyeOff,
  RotateCw,
  RotateCcw,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  CheckCircle,
  AlertCircle,
  Sparkles,
  Pencil,
  Layers,
  BookOpen,
  Gauge,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { FlashCard } from '../types';
import { playChineseAudio } from '../utils/speech';
import { HanziClickable } from './HanziClickable';
import { SequentialHanziWriter } from './SequentialHanziWriter';

interface FlashcardDeckProps {
  cards: FlashCard[];
  lessonTitle: string;
  isSlideModeActive: boolean;
  onToggleSlideMode: () => void;
  onEditCard?: (card: FlashCard) => void;
  onShowStroke?: (char: string) => void;
}

export const FlashcardDeck: React.FC<FlashcardDeckProps> = ({
  cards,
  lessonTitle,
  isSlideModeActive,
  onToggleSlideMode,
  onEditCard,
  onShowStroke,
}) => {
  const [deck, setDeck] = useState<FlashCard[]>(cards);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [activeView, setActiveView] = useState<'vocab' | 'example'>('vocab');
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [showPinyin, setShowPinyin] = useState<boolean>(true);
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [masteredIds, setMasteredIds] = useState<Set<string>>(new Set());
  const [reviewIds, setReviewIds] = useState<Set<string>>(new Set());
  const [filterMode, setFilterMode] = useState<'all' | 'unmastered'>('all');
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [slideDirection, setSlideDirection] = useState<'next' | 'prev' | 'pop'>('pop');
  const [slideTick, setSlideTick] = useState<number>(0);
  const [strokeReplayTick, setStrokeReplayTick] = useState<number>(0);

  // Reset index and flip state only when switching to a different lesson
  useEffect(() => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setActiveView('vocab');
    setSlideDirection('pop');
    setSlideTick((t) => t + 1);
  }, [lessonTitle]);

  // Keep deck cards synchronized when cards are edited/added without losing current card index
  useEffect(() => {
    setDeck(cards);
    setCurrentIndex((prev) => (cards.length > 0 ? Math.min(prev, cards.length - 1) : 0));
  }, [cards]);

  const activeCards =
    filterMode === 'unmastered'
      ? deck.filter((c) => !masteredIds.has(c.id))
      : deck;

  // Safe current card
  const safeIndex = activeCards.length > 0 ? Math.min(currentIndex, activeCards.length - 1) : 0;
  const currentCard = activeCards[safeIndex] || null;

  const handleNext = useCallback(() => {
    if (activeCards.length === 0) return;
    setIsFlipped(false);
    setSlideDirection('next');
    setSlideTick((t) => t + 1);
    setCurrentIndex((prev) => (prev + 1) % activeCards.length);
  }, [activeCards.length]);

  const handlePrev = useCallback(() => {
    if (activeCards.length === 0) return;
    setIsFlipped(false);
    setSlideDirection('prev');
    setSlideTick((t) => t + 1);
    setCurrentIndex((prev) => (prev - 1 + activeCards.length) % activeCards.length);
  }, [activeCards.length]);

  const handleFlip = useCallback(() => {
    if (activeView !== 'vocab') return;
    setIsFlipped((prev) => !prev);
  }, [activeView]);

  const handlePlayWordAudio = useCallback(
    (card: FlashCard, e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      setIsPlayingAudio(true);
      playChineseAudio(card.hanzi, {
        rate: speechRate,
        customAudioUri: card.audioDataUri || card.customAudioUrl,
        onEnd: () => setIsPlayingAudio(false),
        onError: () => setIsPlayingAudio(false),
      });
    },
    [speechRate]
  );

  const handlePlaySentenceAudio = useCallback(
    (sentenceZh: string, e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      setIsPlayingAudio(true);
      playChineseAudio(sentenceZh, {
        rate: speechRate,
        onEnd: () => setIsPlayingAudio(false),
        onError: () => setIsPlayingAudio(false),
      });
    },
    [speechRate]
  );

  const handleShuffle = () => {
    const shuffled = [...deck].sort(() => Math.random() - 0.5);
    setDeck(shuffled);
    setCurrentIndex(0);
    setIsFlipped(false);
    setSlideDirection('pop');
    setSlideTick((t) => t + 1);
  };

  const handleMarkMastered = useCallback(
    (cardId: string) => {
      const newMastered = new Set(masteredIds);
      const newReview = new Set(reviewIds);
      newMastered.add(cardId);
      newReview.delete(cardId);
      setMasteredIds(newMastered);
      setReviewIds(newReview);

      if (newMastered.size === deck.length && deck.length > 0) {
        try {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
          });
        } catch {
          // ignore
        }
      }

      handleNext();
    },
    [masteredIds, reviewIds, deck.length, handleNext]
  );

  const handleMarkReview = useCallback(
    (cardId: string) => {
      const newReview = new Set(reviewIds);
      const newMastered = new Set(masteredIds);
      newReview.add(cardId);
      newMastered.delete(cardId);
      setReviewIds(newReview);
      setMasteredIds(newMastered);
      handleNext();
    },
    [masteredIds, reviewIds, handleNext]
  );

  const handleResetProgress = () => {
    setMasteredIds(new Set());
    setReviewIds(new Set());
    setFilterMode('all');
    setCurrentIndex(0);
    setIsFlipped(false);
    setSlideDirection('pop');
    setSlideTick((t) => t + 1);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        ['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName) ||
        document.querySelector('[data-modal-open="true"]')
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleFlip();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setShowPinyin((prev) => !prev);
      } else if (e.key === 'a' || e.key === 'A') {
        if (currentCard) {
          e.preventDefault();
          if (activeView === 'example' && currentCard.exampleSentence) {
            handlePlaySentenceAudio(currentCard.exampleSentence.hanzi);
          } else {
            handlePlayWordAudio(currentCard);
          }
        }
      } else if (e.key === '1') {
        if (currentCard) {
          e.preventDefault();
          handleMarkMastered(currentCard.id);
        }
      } else if (e.key === '2') {
        if (currentCard) {
          e.preventDefault();
          handleMarkReview(currentCard.id);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    handleFlip,
    handleNext,
    handlePrev,
    currentCard,
    activeView,
    handlePlayWordAudio,
    handlePlaySentenceAudio,
    handleMarkMastered,
    handleMarkReview,
  ]);

  if (!currentCard || activeCards.length === 0) {
    return (
      <div className="cute-card p-10 text-center max-w-lg mx-auto space-y-4">
        <Sparkles className="w-10 h-10 text-black mx-auto" />
        <h3 className="text-xl font-black text-black">Đã hoàn thành tất cả thẻ từ vựng</h3>
        <div className="pt-2 flex justify-center gap-3">
          <button
            onClick={() => setFilterMode('all')}
            className="cute-btn px-4 py-2 bg-[#FAF6EE] hover:bg-zinc-200 text-black text-xs font-black rounded-xl border-2 border-black"
          >
            Xem Tất Cả Thẻ
          </button>
          <button
            onClick={handleResetProgress}
            className="cute-btn px-4 py-2 bg-[#DCFCE7] hover:bg-emerald-200 text-black text-xs font-black rounded-xl border-2 border-black"
          >
            Làm Lại Từ Đầu
          </button>
        </div>
      </div>
    );
  }

  const isMastered = masteredIds.has(currentCard.id);
  const isNeedsReview = reviewIds.has(currentCard.id);

  return (
    <div
      className={
        isSlideModeActive
          ? 'fixed inset-0 z-50 bg-[#F7F7F4] text-zinc-900 flex flex-col justify-center p-4 sm:p-8 overflow-y-auto'
          : ''
      }
    >
      <div className={`${isSlideModeActive ? 'max-w-4xl' : 'max-w-3xl'} mx-auto w-full space-y-4`}>
        {/* ================= TOP COMPACT TOOLBAR ================= */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Segmented View Switcher (Từ vựng | Ví dụ) */}
          <div
            role="tablist"
            aria-label="Chế độ xem thẻ"
            className="inline-flex items-center p-0.5 rounded-xl border border-stone-200 bg-white"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'vocab'}
              onClick={() => setActiveView('vocab')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                activeView === 'vocab'
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Từ vựng</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'example'}
              onClick={() => setActiveView('example')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                activeView === 'example'
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ví dụ</span>
              {currentCard.exampleSentence && activeView !== 'example' && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#1B7A4B]" />
              )}
            </button>
          </div>

          {/* Center: Compact Progress Counter */}
          <div className="px-3 py-1.5 rounded-full bg-white border border-stone-200 text-xs font-semibold text-zinc-700 tabular-nums">
            {safeIndex + 1} / {activeCards.length}
          </div>

          {/* Right: Compact Utility Controls */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setShowPinyin((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                showPinyin
                  ? 'bg-[#EAF6EF] border-[#C3E6D2] text-[#115232]'
                  : 'bg-white border-stone-200 text-zinc-500 hover:text-zinc-800'
              }`}
              title="Bật/Tắt Pinyin (Phím tắt: P)"
            >
              {showPinyin ? <Eye className="w-3.5 h-3.5" aria-hidden="true" /> : <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />}
              <span className="hidden sm:inline">Pinyin</span>
            </button>

            <button
              type="button"
              onClick={() => setSpeechRate((prev) => (prev === 1.0 ? 0.75 : 1.0))}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                speechRate === 0.75
                  ? 'bg-[#EAF6EF] border-[#C3E6D2] text-[#115232]'
                  : 'bg-white border-stone-200 text-zinc-700 hover:bg-stone-100'
              }`}
              title="Đổi tốc độ đọc (1.0x / 0.75x)"
            >
              <Gauge className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="tabular-nums">{speechRate === 0.75 ? '0.75x' : '1.0x'}</span>
            </button>

            <button
              type="button"
              onClick={handleShuffle}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-zinc-700 bg-white hover:bg-stone-100 border border-stone-200 rounded-lg font-medium transition-colors cursor-pointer"
              title="Xáo trộn thứ tự thẻ"
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Xáo trộn</span>
            </button>

            {onEditCard && (
              <button
                type="button"
                onClick={() => onEditCard(currentCard)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-stone-100 text-zinc-700 border border-stone-200 rounded-lg font-medium transition-colors cursor-pointer"
                title="Chỉnh sửa thẻ này"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Sửa</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleSlideMode}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg font-semibold transition-colors cursor-pointer"
              title={isSlideModeActive ? 'Thu nhỏ chế độ trình chiếu' : 'Mở chế độ trình chiếu'}
            >
              {isSlideModeActive ? <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" /> : <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />}
              <span className="hidden md:inline">{isSlideModeActive ? 'Thu nhỏ' : 'Trình chiếu'}</span>
            </button>
          </div>
        </div>

        {/* ================= UNIFIED FLASHCARD + INTEGRATED ACTION DOCK ================= */}
        <div className="rounded-2xl border border-stone-300/95 bg-white shadow-[0_14px_34px_-12px_rgba(17,19,21,0.12),0_1px_3px_rgba(17,19,21,0.06)] overflow-hidden">
          {/* Card Stage */}
          <div className="relative w-full overflow-x-clip bg-white">
            <div
              key={`${currentCard.id}-${slideTick}-${activeView}`}
              className={
                slideDirection === 'next'
                  ? 'flashcard-slide-next'
                  : slideDirection === 'prev'
                  ? 'flashcard-slide-prev'
                  : 'flashcard-pop-in'
              }
            >
              {activeView === 'vocab' ? (
                <div className="perspective-1000">
                  <div
                    onClick={handleFlip}
                    className={`w-full ${
                      isSlideModeActive ? 'min-h-[430px] sm:min-h-[470px]' : 'min-h-[370px] sm:min-h-[410px]'
                    } cursor-pointer transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] transform-style-3d relative select-none bg-white text-black ${
                      isFlipped ? 'rotate-y-180' : ''
                    }`}
                  >
                    {/* ================= CARD FRONT (GIỮ NGUYÊN NHƯ CŨ) ================= */}
                    <div
                      className={`absolute inset-0 backface-hidden p-6 sm:p-8 flex flex-col justify-between items-center text-center bg-white ${
                        isFlipped ? 'pointer-events-none' : ''
                      }`}
                    >
                      {/* Top card bar */}
                      <div className="w-full flex items-center justify-between text-xs">
                        <span className="font-medium text-zinc-600 px-2.5 py-0.5 rounded-md bg-[#F1F0EA]">
                          {currentCard.wordType}
                        </span>

                        <div className="flex items-center gap-2">
                          {currentCard.radical && (
                            <span className="text-zinc-600 font-medium text-xs px-2.5 py-0.5 rounded-md bg-[#F1F0EA]">
                              Bộ: {currentCard.radical}
                            </span>
                          )}
                          {isMastered && (
                            <span className="inline-flex items-center gap-1 text-[#115232] font-semibold bg-[#EAF6EF] px-2.5 py-0.5 rounded-full text-xs">
                              <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" /> Đã thuộc
                            </span>
                          )}
                          {isNeedsReview && (
                            <span className="inline-flex items-center gap-1 text-rose-700 font-semibold bg-rose-50 px-2.5 py-0.5 rounded-full text-xs">
                              <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" /> Chưa thuộc
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Center: Chữ Hán & Pinyin */}
                      <div className="my-auto py-6 space-y-4">
                        <HanziClickable
                          text={currentCard.hanzi}
                          onShowStroke={onShowStroke || (() => {})}
                          className={`font-hanzi font-normal tracking-wide leading-none transition-transform hover:scale-[1.03] flex justify-center text-zinc-900 ${
                            isSlideModeActive ? 'text-7xl sm:text-9xl' : 'text-7xl sm:text-8xl'
                          }`}
                        />

                        {/* Pinyin (Toggleable) */}
                        <div className="h-10 flex items-center justify-center">
                          {showPinyin ? (
                            <div className="text-xl sm:text-2xl font-bold text-[#0B4326] tracking-wide bg-[#DCF2E6] border border-[#9BD2B4] px-4 py-1 rounded-full">
                              {currentCard.pinyin}
                            </div>
                          ) : (
                            <div className="text-xs font-semibold text-zinc-600 bg-[#EFECE4] border border-stone-300 px-3 py-1 rounded-full">
                              Pinyin đang ẩn · Bấm [P] để hiện
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Bottom: Audio and click prompt */}
                      <div className="w-full flex items-center justify-between pt-4 border-t border-stone-200 text-xs">
                        <button
                          type="button"
                          onClick={(e) => handlePlayWordAudio(currentCard, e)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold transition-colors cursor-pointer ${
                            isPlayingAudio
                              ? 'bg-zinc-950 text-white'
                              : 'bg-[#DCF2E6] hover:bg-[#C6E8D6] border border-[#9BD2B4] text-[#0B4326]'
                          }`}
                          title="Nghe phát âm chuẩn (Phím tắt: A)"
                        >
                          <Volume2 className={`w-4 h-4 ${isPlayingAudio ? 'animate-pulse' : ''}`} aria-hidden="true" />
                          <span>Phát âm [A]</span>
                        </button>

                        <div className="text-zinc-600 font-medium flex items-center gap-1.5 text-xs">
                          <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Nhấn thẻ hoặc [Space] để lật</span>
                        </div>
                      </div>
                    </div>

                    {/* ================= CARD BACK (CÁCH VIẾT TUẦN TỰ + NGHĨA) ================= */}
                    <div
                      className={`absolute inset-0 backface-hidden rotate-y-180 p-5 sm:p-7 flex flex-col justify-between items-center text-center bg-white ${
                        !isFlipped ? 'pointer-events-none' : ''
                      }`}
                    >
                      {/* Top row: Status + Quick Audio & Replay Stroke Controls */}
                      <div className="w-full flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {isMastered && (
                            <span className="flex items-center gap-1 text-black font-black bg-[#DCFCE7] border border-black px-2.5 py-0.5 rounded-full text-[11px]">
                              <CheckCircle className="w-3.5 h-3.5" /> Đã thuộc
                            </span>
                          )}
                          {isNeedsReview && (
                            <span className="flex items-center gap-1 text-black font-black bg-[#FCE7F3] border border-black px-2.5 py-0.5 rounded-full text-[11px]">
                              <AlertCircle className="w-3.5 h-3.5" /> Chưa thuộc
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setStrokeReplayTick((t) => t + 1);
                            }}
                            className="cute-btn flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FAF6EE] hover:bg-zinc-100 text-black text-xs font-black cursor-pointer"
                            title="Phát lại nét viết tuần tự"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Viết lại</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handlePlayWordAudio(currentCard, e)}
                            className={`cute-btn p-2 rounded-xl transition-colors cursor-pointer ${
                              isPlayingAudio
                                ? 'bg-black text-white'
                                : 'bg-[#FCE7F3] hover:bg-pink-200 text-black'
                            }`}
                            title="Nghe phát âm từ này [A]"
                          >
                            <Volume2 className={`w-4 h-4 ${isPlayingAudio ? 'animate-bounce' : ''}`} />
                          </button>
                        </div>
                      </div>

                      {/* Center: Sequential Stroke Animation + Meaning */}
                      <div className="my-auto py-2 flex flex-col items-center gap-4 w-full">
                        <SequentialHanziWriter
                          hanzi={currentCard.hanzi}
                          pinyin={currentCard.pinyin}
                          hanViet={currentCard.hanViet}
                          showPinyin={showPinyin}
                          isActive={isFlipped && activeView === 'vocab'}
                          startDelayMs={260}
                          replayTick={strokeReplayTick}
                          isLarge={isSlideModeActive}
                          onInspectChar={onShowStroke}
                        />

                        {/* Nghĩa tiếng Việt + Loại từ */}
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1 max-w-xl">
                          <span className="text-xl sm:text-2xl font-black text-black leading-snug">
                            {currentCard.meaning}
                          </span>
                          {currentCard.wordType && (
                            <span className="px-2 py-0.5 rounded-md bg-[#FAF6EE] border border-black/40 text-[11px] font-extrabold text-zinc-700">
                              {currentCard.wordType}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Bottom subtle flip hint */}
                      <div className="text-zinc-400 font-bold flex items-center gap-1.5 text-[11px]">
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>Nhấn thẻ hoặc [Space] để lật lại</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* ================= EXAMPLE TAB VIEW (PHẦN VÍ DỤ RIÊNG) ================= */
                <div
                  className={`w-full ${
                    isSlideModeActive ? 'min-h-[430px] sm:min-h-[470px]' : 'min-h-[370px] sm:min-h-[410px]'
                  } p-6 sm:p-8 flex flex-col justify-between bg-white text-black`}
                >
                  {/* Top reference chip for current vocabulary word */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-black/10">
                    <div className="flex flex-wrap items-center gap-2">
                      <HanziClickable
                        text={currentCard.hanzi}
                        onShowStroke={onShowStroke || (() => {})}
                        className="font-hanzi text-2xl font-normal text-black"
                      />
                      {showPinyin && (
                        <span className="font-mono text-xs sm:text-sm font-black px-2 py-0.5 rounded-lg bg-[#DCFCE7] border border-black/40 text-emerald-950">
                          {currentCard.pinyin}
                        </span>
                      )}
                      <span className="text-xs sm:text-sm font-extrabold text-zinc-700">
                        — {currentCard.meaning}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handlePlayWordAudio(currentCard, e)}
                      className="cute-btn flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FAF6EE] hover:bg-zinc-100 text-black text-xs font-black cursor-pointer"
                      title="Nghe lại từ vựng"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Nghe từ</span>
                    </button>
                  </div>

                  {/* Center: Dedicated Example Sentence Box */}
                  <div className="my-auto py-4 w-full">
                    {currentCard.exampleSentence ? (
                      <div className="bg-[#FAF6EE] rounded-xl p-5 sm:p-7 border-2 border-black shadow-[2px_2px_0px_rgba(0,0,0,0.85)] space-y-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-black uppercase tracking-wider text-zinc-600 px-2.5 py-0.5 rounded-md bg-white border border-black/30">
                            Câu ví dụ minh họa
                          </span>
                          <button
                            type="button"
                            onClick={(e) =>
                              handlePlaySentenceAudio(currentCard.exampleSentence.hanzi, e)
                            }
                            className={`cute-btn flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-colors cursor-pointer ${
                              isPlayingAudio
                                ? 'bg-black text-white'
                                : 'bg-[#FCE7F3] hover:bg-pink-200 text-black'
                            }`}
                            title="Nghe phát âm câu ví dụ [A]"
                          >
                            <Volume2 className={`w-3.5 h-3.5 ${isPlayingAudio ? 'animate-bounce' : ''}`} />
                            <span>Nghe câu [A]</span>
                          </button>
                        </div>

                        <div className="space-y-2.5 pt-1">
                          <HanziClickable
                            text={currentCard.exampleSentence.hanzi}
                            onShowStroke={onShowStroke || (() => {})}
                            className="font-hanzi text-2xl sm:text-3xl font-normal text-black leading-relaxed block"
                          />
                          {showPinyin && currentCard.exampleSentence.pinyin && (
                            <div className="inline-block font-mono text-sm sm:text-base font-bold text-emerald-950 bg-[#DCFCE7]/80 px-3 py-1 rounded-lg border border-black/25">
                              {currentCard.exampleSentence.pinyin}
                            </div>
                          )}
                          <div className="text-base sm:text-lg font-bold text-zinc-800 pt-0.5">
                            — {currentCard.exampleSentence.meaning}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-[#FAF6EE] rounded-xl p-8 border-2 border-dashed border-black/30 text-center space-y-3">
                        <p className="text-sm font-bold text-zinc-600">
                          Từ này chưa có câu ví dụ minh họa.
                        </p>
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveView('vocab')}
                            className="cute-btn px-3.5 py-1.5 rounded-xl bg-white hover:bg-zinc-100 text-black text-xs font-black cursor-pointer"
                          >
                            Quay lại Từ vựng
                          </button>
                          {onEditCard && (
                            <button
                              type="button"
                              onClick={() => onEditCard(currentCard)}
                              className="cute-btn px-3.5 py-1.5 rounded-xl bg-[#DCFCE7] hover:bg-emerald-200 text-black text-xs font-black cursor-pointer"
                            >
                              + Thêm ví dụ
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bottom subtle hint */}
                  <div className="text-center text-[11px] font-bold text-zinc-400">
                    Bấm vào từng chữ Hán trong câu để xem nét viết · Dùng [← / →] để đổi thẻ
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ================= INTEGRATED BOTTOM ACTION DOCK ================= */}
          <div className="border-t border-stone-200/80 bg-[#F7F7F4] px-4 py-3.5">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1 px-3.5 py-2 bg-white hover:bg-stone-100 text-zinc-700 border border-stone-200 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                title="Thẻ trước [Mũi tên trái]"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Trước</span>
              </button>

              <button
                type="button"
                onClick={() => handleMarkReview(currentCard.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  isNeedsReview ? 'ring-2 ring-rose-300' : ''
                }`}
                title="Đánh dấu chưa thuộc [Phím 2]"
              >
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                <span>Chưa thuộc</span>
              </button>

              <button
                type="button"
                onClick={() => handleMarkMastered(currentCard.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 bg-[#1B7A4B] hover:bg-[#15633C] text-white rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  isMastered ? 'ring-2 ring-[#1B7A4B]/30' : ''
                }`}
                title="Đánh dấu đã thuộc [Phím 1]"
              >
                <CheckCircle className="w-4 h-4" aria-hidden="true" />
                <span>Đã thuộc</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1 px-3.5 py-2 bg-white hover:bg-stone-100 text-zinc-700 border border-stone-200 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                title="Thẻ sau [Mũi tên phải]"
              >
                <span>Sau</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* ================= COMPACT PROGRESS & SHORTCUT STRIP ================= */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-zinc-500">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-zinc-700 font-medium hidden sm:inline">{lessonTitle}</span>
            <span aria-hidden="true" className="text-stone-300 hidden sm:inline">·</span>
            <span className="px-2 py-0.5 rounded-full bg-[#EAF6EF] text-[#115232] font-medium text-xs tabular-nums">
              {masteredIds.size} đã thuộc
            </span>
            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-medium text-xs tabular-nums">
              {reviewIds.size} chưa thuộc
            </span>
            {masteredIds.size > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFilterMode((prev) => (prev === 'all' ? 'unmastered' : 'all'));
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-2.5 py-0.5 rounded-full border text-xs font-medium transition-colors cursor-pointer ${
                  filterMode === 'unmastered'
                    ? 'bg-zinc-900 text-white border-zinc-900'
                    : 'bg-white border-stone-200 hover:bg-stone-100 text-zinc-700'
                }`}
              >
                {filterMode === 'unmastered' ? 'Đang lọc: Chưa thuộc' : 'Lọc chưa thuộc'}
              </button>
            )}
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-[11px] text-zinc-400">
            <kbd className="px-1.5 py-0.5 bg-white rounded border border-stone-200 font-mono text-zinc-600">Space</kbd>
            <span>lật</span>
            <kbd className="px-1.5 py-0.5 bg-white rounded border border-stone-200 font-mono text-zinc-600">1</kbd>
            <span>thuộc</span>
            <kbd className="px-1.5 py-0.5 bg-white rounded border border-stone-200 font-mono text-zinc-600">2</kbd>
            <span>chưa</span>
            <kbd className="px-1.5 py-0.5 bg-white rounded border border-stone-200 font-mono text-zinc-600">P</kbd>
            <span>pinyin</span>
            <kbd className="px-1.5 py-0.5 bg-white rounded border border-stone-200 font-mono text-zinc-600">A</kbd>
            <span>nghe</span>
          </div>
        </div>
      </div>
    </div>
  );
};
