import React, { useState, useEffect, useMemo, useRef } from 'react';
import HanziWriter from 'hanzi-writer';
import confetti from 'canvas-confetti';
import {
  Volume2,
  Play,
  PenTool,
  RotateCcw,
  Printer,
  ChevronLeft,
  ChevronRight,
  Star,
  Sparkles,
  CheckCircle2,
  Loader2,
  Grid,
} from 'lucide-react';
import { YctLesson, YctLevelInfo } from './yctTypes';
import {
  HanziStrokeData,
  loadHanziStrokeData,
  getCachedStrokeData,
  buildYctCharMetadataIndex,
} from '../utils/hanziStrokeData';
import { ALL_YCT_LESSONS } from './yct1Data';
import { playChineseAudio } from '../utils/speech';

interface YctStrokePracticeSectionProps {
  lesson: YctLesson;
  levelInfo: YctLevelInfo;
  onOpenPrintWorksheet: (preset: { chars: string; title: string }) => void;
}

interface LessonCharEntry {
  char: string;
  pinyin: string;
  meaning: string;
  emoji: string;
  sourceWord: string;
  sourceMeaning: string;
}

export const YctStrokePracticeSection: React.FC<YctStrokePracticeSectionProps> = ({
  lesson,
  levelInfo,
  onOpenPrintWorksheet,
}) => {
  const yctMetaIndex = useMemo(() => buildYctCharMetadataIndex(ALL_YCT_LESSONS), []);

  // Extract unique Hanzi characters from the lesson's vocabulary & key sentences in pedagogical order
  const lessonChars = useMemo<LessonCharEntry[]>(() => {
    const seen = new Set<string>();
    const list: LessonCharEntry[] = [];
    const items = [...(lesson.vocabItems || []), ...(lesson.keySentences || [])];

    for (const item of items) {
      const cleanWord = item.hanzi
        .replace(/[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭]/g, '')
        .replace(/\([^)]*\)/g, '')
        .replace(/（[^）]*）/g, '')
        .trim();
      const chars = cleanWord.match(/[\u4e00-\u9fff]/g) || [];
      for (const ch of chars) {
        if (!seen.has(ch)) {
          seen.add(ch);
          const meta = yctMetaIndex[ch];
          list.push({
            char: ch,
            pinyin: meta?.pinyin || (chars.length === 1 ? item.pinyin : ''),
            meaning: meta?.meaning || item.meaning,
            emoji: item.emoji || '✨',
            sourceWord: cleanWord,
            sourceMeaning: item.meaning,
          });
        }
      }
    }
    return list;
  }, [lesson, yctMetaIndex]);

  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [practiceMode, setPracticeMode] = useState<'animate' | 'quiz'>('animate');
  const [speedMode, setSpeedMode] = useState<'slow' | 'normal'>('slow');
  const [gridKind, setGridKind] = useState<'mi' | 'tian'>('mi');
  const [completedChars, setCompletedChars] = useState<string[]>([]);
  const [currentStrokeStep, setCurrentStrokeStep] = useState<number>(0);
  const [mistakeTip, setMistakeTip] = useState<string | null>(null);
  const [justFinished, setJustFinished] = useState<boolean>(false);
  const [isLoadingCanvas, setIsLoadingCanvas] = useState<boolean>(true);
  const [canvasError, setCanvasError] = useState<boolean>(false);
  const [strokeData, setStrokeData] = useState<HanziStrokeData | null>(null);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriter | null>(null);

  // Reset when changing lesson
  useEffect(() => {
    setSelectedIdx(0);
    setPracticeMode('animate');
    setCompletedChars([]);
    setJustFinished(false);
    setMistakeTip(null);
  }, [lesson.id]);

  const safeIdx = Math.min(selectedIdx, Math.max(0, lessonChars.length - 1));
  const activeEntry = lessonChars[safeIdx];
  const activeChar = activeEntry?.char || '';
  const totalStrokes = strokeData?.strokes.length || 0;

  // Load vector stroke data for the step-by-step strip
  useEffect(() => {
    if (!activeChar) {
      setStrokeData(null);
      return;
    }
    let cancelled = false;
    const cached = getCachedStrokeData(activeChar);
    if (cached !== undefined) {
      setStrokeData(cached);
    } else {
      loadHanziStrokeData(activeChar).then((data) => {
        if (!cancelled) setStrokeData(data);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [activeChar]);

  // Helper to start interactive quiz mode for kids
  const startKidQuiz = (writer: HanziWriter, ch: string) => {
    setPracticeMode('quiz');
    setJustFinished(false);
    setMistakeTip(null);
    setCurrentStrokeStep(0);

    writer.quiz({
      leniency: 1.35,
      showHintAfterMisses: 2,
      highlightOnComplete: true,
      onCorrectStroke: (strokeInfo) => {
        setMistakeTip(null);
        setCurrentStrokeStep(strokeInfo.strokeNum + 1);
      },
      onMistake: () => {
        setMistakeTip('Bé thử tô lại theo nét gợi ý nhé! 💪');
      },
      onComplete: () => {
        setJustFinished(true);
        setMistakeTip(null);
        setCompletedChars((prev) => (prev.includes(ch) ? prev : [...prev, ch]));
        playChineseAudio(ch, { rate: 0.85 });
        try {
          confetti({ particleCount: 55, spread: 70, origin: { y: 0.65 } });
        } catch {
          //
        }
      },
    });
  };

  // Initialize HanziWriter whenever activeChar or speedMode changes
  useEffect(() => {
    if (!activeChar || !canvasRef.current) return;

    setIsLoadingCanvas(true);
    setCanvasError(false);
    setJustFinished(false);
    setMistakeTip(null);
    setCurrentStrokeStep(0);
    canvasRef.current.innerHTML = '';

    const writer = HanziWriter.create(canvasRef.current, activeChar, {
      width: 260,
      height: 260,
      padding: 16,
      strokeColor: '#18181b',
      outlineColor: '#d4d4d8',
      showOutline: true,
      strokeAnimationSpeed: speedMode === 'slow' ? 0.65 : 1.15,
      delayBetweenStrokes: speedMode === 'slow' ? 520 : 280,
      delayBetweenLoops: 1700,
      drawingColor: '#10b981',
      drawingWidth: 26,
      highlightColor: '#ec4899',
      radicalColor: '#dc2626',
      charDataLoader: (charToLoad, onComplete, onError) => {
        fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data@latest/${encodeURIComponent(charToLoad)}.json`)
          .then((r) => {
            if (!r.ok) throw new Error('Not found');
            return r.json();
          })
          .then((data) => onComplete(data))
          .catch(() => {
            if (onError) onError();
          });
      },
    });

    writerRef.current = writer;

    const loadGuard = window.setTimeout(() => setIsLoadingCanvas(false), 750);

    if (practiceMode === 'quiz') {
      // Wait briefly for charDataLoader before starting quiz
      writer
        .showOutline()
        .then(() => {
          setIsLoadingCanvas(false);
          startKidQuiz(writer, activeChar);
        })
        .catch(() => {
          setIsLoadingCanvas(false);
          setCanvasError(true);
        });
    } else {
      writer
        .loopCharacterAnimation()
        .then(() => setIsLoadingCanvas(false))
        .catch(() => {
          setIsLoadingCanvas(false);
          setCanvasError(true);
        });
    }

    return () => {
      window.clearTimeout(loadGuard);
      writerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChar, speedMode]);

  const handleWatchSample = () => {
    setPracticeMode('animate');
    setJustFinished(false);
    setMistakeTip(null);
    writerRef.current?.cancelQuiz();
    writerRef.current?.loopCharacterAnimation().catch(() => {});
  };

  const handleReplayOnce = () => {
    setPracticeMode('animate');
    setJustFinished(false);
    setMistakeTip(null);
    writerRef.current?.cancelQuiz();
    writerRef.current?.animateCharacter().catch(() => {});
  };

  const handleStartQuizClick = () => {
    if (!writerRef.current || !activeChar) return;
    startKidQuiz(writerRef.current, activeChar);
  };

  const handlePrintFullLesson = () => {
    const allLessonChars = lessonChars.map((c) => c.char).join('');
    onOpenPrintWorksheet({
      chars: allLessonChars,
      title: `YCT ${levelInfo.bookNumber} · Bài ${lesson.lessonNumber}: ${lesson.titleZh} (${lesson.titleVi})`,
    });
  };

  const handlePrintSingleChar = () => {
    if (!activeEntry) return;
    onOpenPrintWorksheet({
      chars: activeEntry.char,
      title: `YCT ${levelInfo.bookNumber} · Tập viết chữ “${activeEntry.char}” (${activeEntry.pinyin})`,
    });
  };

  if (lessonChars.length === 0) {
    return (
      <section className="bg-white rounded-xl border-[1.5px] border-zinc-900 shadow-[2px_2px_0px_rgba(0,0,0,0.8)] p-6 text-center space-y-2">
        <p className="text-sm font-black text-zinc-700">
          Bài học này chưa có chữ Hán để luyện viết.
        </p>
      </section>
    );
  }

  return (
    <section className="bg-white rounded-xl border-[1.5px] border-zinc-900 shadow-[2px_2px_0px_rgba(0,0,0,0.8)] p-4 sm:p-6 space-y-5">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-black/10 pb-3.5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-lg bg-[#FEF08A] border-[1.5px] border-zinc-900 flex items-center justify-center font-hanzi text-2xl shadow-[1px_1px_0px_rgba(0,0,0,0.75)] shrink-0">
            笔
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-black">
                Luyện Viết Theo Thứ Tự Nét · Bài {lesson.lessonNumber}
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] border border-black text-[11px] font-black text-emerald-950">
                <Star className="w-3 h-3 fill-amber-400 text-amber-600" />
                {completedChars.length} / {lessonChars.length} chữ
              </span>
            </div>
            <p className="text-xs font-bold text-zinc-500 mt-0.5">
              Chọn chữ Hán bên dưới để xem mẫu chạy nét, cho bé tự tô từng nét hoặc in phiếu tập viết A4!
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handlePrintFullLesson}
          className="cute-btn px-3.5 py-2 rounded-xl bg-[#DCFCE7] hover:bg-emerald-200 text-black text-xs font-black flex items-center gap-1.5 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>In phiếu tập viết Bài {lesson.lessonNumber} (PDF A4)</span>
        </button>
      </div>

      {/* Character Selector Strip */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-black text-zinc-600">
          <span>Chọn chữ Hán trong bài ({lessonChars.length} chữ):</span>
          <span className="text-[11px] font-bold text-zinc-500">
            Chữ {safeIdx + 1} / {lessonChars.length}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {lessonChars.map((entry, idx) => {
            const isSelected = idx === safeIdx;
            const isDone = completedChars.includes(entry.char);
            return (
              <button
                key={entry.char}
                type="button"
                onClick={() => {
                  setSelectedIdx(idx);
                  playChineseAudio(entry.char, { rate: 0.85 });
                }}
                className={`relative min-w-[54px] px-2 py-1.5 rounded-lg border-2 flex flex-col items-center transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#FEF08A] border-black text-black shadow-[1px_1px_0px_rgba(0,0,0,0.75)] -translate-y-0.5'
                    : isDone
                    ? 'bg-[#DCFCE7]/80 border-emerald-700 text-black hover:border-black'
                    : 'bg-[#FAF6EE] border-black/25 text-zinc-800 hover:border-black hover:bg-white'
                }`}
              >
                {isDone && (
                  <span
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-emerald-500 border border-black flex items-center justify-center"
                    title="Bé đã viết xong chữ này!"
                  >
                    <Star className="w-2.5 h-2.5 fill-yellow-300 text-yellow-200" />
                  </span>
                )}
                <span className="font-hanzi text-2xl leading-none">{entry.char}</span>
                {entry.pinyin && (
                  <span className="text-[10px] font-mono font-bold text-emerald-900 mt-0.5">
                    {entry.pinyin}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Practice Studio */}
      {activeEntry && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT: Interactive Kid Writing Pad */}
          <div className="lg:col-span-5 bg-[#FFFDF7] border-[1.5px] border-zinc-900 rounded-xl p-4 sm:p-5 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.8)] flex flex-col items-center gap-3.5">
            {/* Mode Switcher Tabs */}
            <div className="grid grid-cols-2 gap-2 w-full">
              <button
                type="button"
                onClick={handleWatchSample}
                className={`cute-btn py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                  practiceMode === 'animate'
                    ? 'bg-[#FEF08A] text-black'
                    : 'bg-white text-zinc-700'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>Xem nét mẫu</span>
              </button>
              <button
                type="button"
                onClick={handleStartQuizClick}
                className={`cute-btn py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                  practiceMode === 'quiz'
                    ? 'bg-[#DCFCE7] text-black'
                    : 'bg-white text-zinc-700'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Bé tự tô nét</span>
              </button>
            </div>

            {/* Status / Feedback Pill */}
            <div className="min-h-[26px] flex items-center justify-center">
              {justFinished ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCFCE7] border-[1.5px] border-zinc-900 text-xs font-black text-emerald-950 animate-bounce">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                  Giỏi lắm! Bé đã viết đúng chữ “{activeEntry.char}” 🎉
                </span>
              ) : mistakeTip ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FCE7F3] border border-black text-xs font-black text-pink-900">
                  {mistakeTip}
                </span>
              ) : practiceMode === 'quiz' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DBEAFE] border border-black text-xs font-black text-blue-950">
                  ✍️ Dùng chuột / ngón tay tô nét{' '}
                  {totalStrokes > 0 ? `${Math.min(currentStrokeStep + 1, totalStrokes)}/${totalStrokes}` : ''}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF6EE] border border-black/30 text-xs font-bold text-zinc-700">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  Đang chiếu thứ tự nét chữ “{activeEntry.char}”
                </span>
              )}
            </div>

            {/* 260x260 HanziWriter Interactive Box */}
            <div
              className="relative border-2 border-emerald-600 rounded-lg bg-white shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.8)] overflow-hidden touch-none select-none"
              style={{ width: 260, height: 260 }}
            >
              {/* Mễ tự / Điền tự Grid Background */}
              <svg
                viewBox="0 0 100 100"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                <line
                  x1="0"
                  y1="50"
                  x2="100"
                  y2="50"
                  stroke="#86efac"
                  strokeWidth="1.2"
                  strokeDasharray="4,3"
                />
                <line
                  x1="50"
                  y1="0"
                  x2="50"
                  y2="100"
                  stroke="#86efac"
                  strokeWidth="1.2"
                  strokeDasharray="4,3"
                />
                {gridKind === 'mi' && (
                  <>
                    <line
                      x1="0"
                      y1="0"
                      x2="100"
                      y2="100"
                      stroke="#bbf7d0"
                      strokeWidth="1"
                      strokeDasharray="3,4"
                    />
                    <line
                      x1="100"
                      y1="0"
                      x2="0"
                      y2="100"
                      stroke="#bbf7d0"
                      strokeWidth="1"
                      strokeDasharray="3,4"
                    />
                  </>
                )}
              </svg>

              {isLoadingCanvas && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/85 z-10">
                  <div className="flex flex-col items-center gap-1.5">
                    <Loader2 className="w-7 h-7 animate-spin text-emerald-700" />
                    <span className="text-xs font-bold text-zinc-600">Đang tải nét bút...</span>
                  </div>
                </div>
              )}

              {canvasError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-white z-10 p-4 text-center">
                  <span className="font-hanzi text-6xl text-zinc-800">{activeEntry.char}</span>
                  <p className="text-xs font-bold text-zinc-500 mt-2">
                    Không tải được dữ liệu nét bút cho chữ này
                  </p>
                </div>
              )}

              <div ref={canvasRef} className="relative z-[1]" />
            </div>

            {/* Canvas Controls Row */}
            <div className="flex flex-wrap items-center justify-center gap-2 w-full">
              <button
                type="button"
                onClick={handleReplayOnce}
                className="cute-btn px-3 py-1.5 rounded-xl bg-white hover:bg-[#FAF6EE] text-xs font-black text-black flex items-center gap-1 cursor-pointer"
                title="Chạy lại 1 lượt nét mẫu"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Chạy lại</span>
              </button>

              <button
                type="button"
                onClick={() => setSpeedMode((s) => (s === 'slow' ? 'normal' : 'slow'))}
                className="cute-btn px-3 py-1.5 rounded-xl bg-[#FAF6EE] hover:bg-amber-100 text-xs font-black text-black cursor-pointer"
                title="Đổi tốc độ chạy nét"
              >
                {speedMode === 'slow' ? '🐢 Chậm' : '🐰 Vừa'}
              </button>

              <button
                type="button"
                onClick={() => setGridKind((g) => (g === 'mi' ? 'tian' : 'mi'))}
                className="cute-btn px-3 py-1.5 rounded-xl bg-[#FAF6EE] hover:bg-emerald-100 text-xs font-black text-black flex items-center gap-1 cursor-pointer"
                title="Đổi kiểu ô Mễ tự / Điền tự"
              >
                <Grid className="w-3.5 h-3.5" />
                <span>{gridKind === 'mi' ? 'Ô Mễ tự' : 'Ô Điền tự'}</span>
              </button>
            </div>

            {/* Prev / Next Character Buttons */}
            <div className="flex items-center justify-between gap-2 w-full pt-2 border-t border-black/10">
              <button
                type="button"
                disabled={safeIdx <= 0}
                onClick={() => setSelectedIdx((i) => Math.max(0, i - 1))}
                className="cute-btn px-3 py-1.5 rounded-xl bg-white hover:bg-[#FAF6EE] disabled:opacity-40 text-xs font-black flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Chữ trước</span>
              </button>

              <button
                type="button"
                disabled={safeIdx >= lessonChars.length - 1}
                onClick={() =>
                  setSelectedIdx((i) => Math.min(lessonChars.length - 1, i + 1))
                }
                className="cute-btn px-3 py-1.5 rounded-xl bg-[#FEF08A] hover:bg-amber-300 disabled:opacity-40 text-xs font-black flex items-center gap-1 cursor-pointer"
              >
                <span>Chữ tiếp theo</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* RIGHT: Character Info & Visual Step-by-Step Stroke Breakdown */}
          <div className="lg:col-span-7 space-y-4">
            {/* Character Info Card */}
            <div className="bg-[#FAF6EE] border-[1.5px] border-zinc-900 rounded-xl p-4 sm:p-5 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.8)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-lg bg-white border-[1.5px] border-zinc-900 shadow-[1px_1px_0px_rgba(0,0,0,0.75)] flex items-center justify-center font-hanzi text-5xl text-black shrink-0">
                  {activeEntry.char}
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeEntry.pinyin && (
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#DCFCE7] border border-black font-mono text-sm font-black text-emerald-950">
                        {activeEntry.pinyin}
                      </span>
                    )}
                    {totalStrokes > 0 && (
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#FCE7F3] border border-black text-xs font-black text-black">
                        {totalStrokes} nét
                      </span>
                    )}
                  </div>
                  <p className="text-sm sm:text-base font-black text-black">
                    {activeEntry.meaning}
                  </p>
                  <p className="text-xs font-bold text-zinc-600">
                    Từ trong bài: {activeEntry.emoji}{' '}
                    <span className="font-hanzi text-sm text-black">
                      {activeEntry.sourceWord}
                    </span>{' '}
                    ({activeEntry.sourceMeaning})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <button
                  type="button"
                  onClick={() => playChineseAudio(activeEntry.char, { rate: 0.8 })}
                  className="cute-btn px-3 py-2 rounded-xl bg-[#FEF08A] hover:bg-amber-300 text-black text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Nghe</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintSingleChar}
                  className="cute-btn px-3 py-2 rounded-xl bg-white hover:bg-[#DCFCE7] text-black text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  title={`In phiếu tập viết riêng cho chữ ${activeEntry.char}`}
                >
                  <Printer className="w-4 h-4" />
                  <span>In chữ này</span>
                </button>
              </div>
            </div>

            {/* Visual Step-by-Step Stroke Order Boxes (Red = New Stroke) */}
            <div className="bg-white border-[1.5px] border-zinc-900 rounded-xl p-4 sm:p-5 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.8)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-black text-black">
                  🔢 Thứ tự từng nét viết ({totalStrokes} bước · Nét mới tô màu đỏ)
                </h3>
                <span className="text-[11px] font-bold text-zinc-500">
                  Theo chuẩn 笔顺 (Thứ tự nét tiểu học)
                </span>
              </div>

              {strokeData && strokeData.strokes.length > 0 ? (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                  {strokeData.strokes.map((_, stepIdx) => {
                    const stepNum = stepIdx + 1;
                    const isActiveStep =
                      practiceMode === 'quiz' && currentStrokeStep + 1 === stepNum;
                    const isCompletedStep =
                      practiceMode === 'quiz' && stepNum <= currentStrokeStep;

                    return (
                      <div
                        key={stepNum}
                        onClick={handleReplayOnce}
                        className={`relative aspect-square rounded-xl border-2 bg-white overflow-hidden cursor-pointer transition-all ${
                          isActiveStep
                            ? 'border-pink-600 ring-2 ring-pink-300 scale-[1.03]'
                            : isCompletedStep
                            ? 'border-emerald-600 bg-emerald-50/40'
                            : 'border-emerald-500/70 hover:border-black'
                        }`}
                        title={`Bước ${stepNum}: Nét thứ ${stepNum}`}
                      >
                        {/* Step number badge */}
                        <span
                          className={`absolute top-0.5 left-1 text-[10px] font-black z-10 ${
                            isActiveStep
                              ? 'text-pink-600'
                              : isCompletedStep
                              ? 'text-emerald-700'
                              : 'text-zinc-400'
                          }`}
                        >
                          {stepNum}
                        </span>

                        {/* Subtle Tianzige guide */}
                        <svg
                          viewBox="0 0 100 100"
                          className="absolute inset-0 w-full h-full pointer-events-none"
                        >
                          <line
                            x1="0"
                            y1="50"
                            x2="100"
                            y2="50"
                            stroke="#bbf7d0"
                            strokeWidth="1.2"
                            strokeDasharray="4,3"
                          />
                          <line
                            x1="50"
                            y1="0"
                            x2="50"
                            y2="100"
                            stroke="#bbf7d0"
                            strokeWidth="1.2"
                            strokeDasharray="4,3"
                          />
                        </svg>

                        {/* Incremental vector strokes: previous = slate gray, new = red */}
                        <svg
                          viewBox="0 0 1024 1024"
                          className="absolute inset-0 w-full h-full pointer-events-none"
                        >
                          <g transform="translate(512, 512) scale(0.82) translate(-512, -512)">
                            <g transform="translate(0, 900) scale(1, -1)">
                              {strokeData.strokes.slice(0, stepNum).map((d, i) => (
                                <path
                                  key={i}
                                  d={d}
                                  fill={i === stepNum - 1 ? '#dc2626' : '#52525b'}
                                />
                              ))}
                            </g>
                          </g>
                        </svg>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-8 text-center text-xs font-bold text-zinc-500">
                  Đang tải bảng phân tách từng nét viết...
                </div>
              )}

              <div className="bg-[#DCFCE7]/60 border border-emerald-700/30 rounded-lg p-3 text-xs font-bold text-emerald-950 flex items-center justify-between gap-3">
                <span>
                  💡 Mẹo dạy lớp YCT: Cho bé xem nét mẫu 1 lượt, bấm <strong>“Bé tự tô nét”</strong> để tô trên màn hình, rồi in phiếu A4 về nhà luyện thêm!
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
