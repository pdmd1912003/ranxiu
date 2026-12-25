import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Sparkles,
  BookOpen,
  Award,
  Volume2,
  EyeOff,
  Search,
  LogOut,
  KeyRound,
  ArrowLeft,
  Compass,
  Star,
  Layers,
  X,
  Presentation,
  Cloud,
  RefreshCw,
  FileText,
  Printer,
} from 'lucide-react';
import { TeacherSession } from '../types';
import { YctLevelId, YctLesson, YctFlashcardItem } from './yctTypes';
import { YCT_LEVELS, ALL_YCT_LESSONS, ALL_YCT1_VOCAB_ITEMS } from './yct1Data';
import { YctIllustration, YctCustomSlotImage } from './yctIllustrations';
import { YctFlashcardModal } from './YctFlashcardModal';
import { YctCertificateModal } from './YctCertificateModal';
import { RanxiuLogo } from '../components/RanxiuLogo';
import { CreateFileHubPage, CreateFileTemplateId } from '../components/CreateFileHubPage';
import { YctLessonView, YctLessonTab } from './YctLessonView';
import {
  YctMediaPickerModal,
  YctMediaPickerTarget,
} from './YctMediaPickerModal';
import { useYctMediaStore } from './yctMediaStorage';
import { ChangePasswordModal } from '../components/ChangePasswordModal';
import { playChineseAudio } from '../utils/speech';

interface YctPortalAppProps {
  teacherSession: TeacherSession;
  onUpdateTeacherName: (newName: string) => void;
  onLogout: () => void;
  onSwitchPortal: () => void;
}

type YctViewMode = 'home' | 'roadmap' | 'lesson' | 'vocab-bank' | 'stroke-worksheet';

interface YctHistoryState {
  __ranxiu: 'yct';
  viewMode: YctViewMode;
  levelId: YctLevelId;
  lessonId: string;
  lessonTab: YctLessonTab;
  template: CreateFileTemplateId;
}

function parseYctStateFromUrl(): YctHistoryState | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  if (params.get('portal') !== 'yct') return null;
  return {
    __ranxiu: 'yct',
    viewMode: (params.get('yview') as YctViewMode) || 'home',
    levelId: (params.get('ylevel') as YctLevelId) || 'yct1',
    lessonId: params.get('ylesson') || 'yct1-l1',
    lessonTab: (params.get('ytab') as YctLessonTab) || 'all',
    template: (params.get('template') as CreateFileTemplateId) || 'hub',
  };
}

function buildYctUrl(state: YctHistoryState): string {
  const params = new URLSearchParams();
  params.set('portal', 'yct');
  if (state.viewMode !== 'home') params.set('yview', state.viewMode);
  if (state.viewMode === 'roadmap' || state.viewMode === 'lesson') {
    params.set('ylevel', state.levelId);
  }
  if (state.viewMode === 'lesson') {
    params.set('ylesson', state.lessonId);
    if (state.lessonTab !== 'all') params.set('ytab', state.lessonTab);
  }
  if (state.viewMode === 'stroke-worksheet' && state.template !== 'hub') {
    params.set('template', state.template);
  }
  return `${window.location.pathname}?${params.toString()}`;
}

export const YctPortalApp: React.FC<YctPortalAppProps> = ({
  teacherSession,
  onUpdateTeacherName,
  onLogout,
  onSwitchPortal,
}) => {
  const initialYct = useMemo(() => parseYctStateFromUrl(), []);

  const [viewMode, setViewMode] = useState<YctViewMode>(initialYct?.viewMode || 'home');
  const [createFileTemplate, setCreateFileTemplate] = useState<CreateFileTemplateId>(
    initialYct?.template || 'hub'
  );
  const [activeLessonTab, setActiveLessonTab] = useState<YctLessonTab>(
    initialYct?.lessonTab || 'all'
  );
  const [worksheetPreset, setWorksheetPreset] = useState<{
    chars?: string;
    title?: string;
    returnView?: Exclude<YctViewMode, 'stroke-worksheet'>;
  } | null>(null);
  const [activeLevelId, setActiveLevelId] = useState<YctLevelId>(initialYct?.levelId || 'yct1');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    initialYct?.lessonId || 'yct1-l1'
  );
  const [isSlideMode, setIsSlideMode] = useState<boolean>(false);

  const hasInitYctHistoryRef = useRef<boolean>(false);
  const isPoppingYctHistoryRef = useRef<boolean>(false);
  const lastYctHistoryKeyRef = useRef<string>('');

  // Đồng bộ URL & Browser History (pushState) cho trang YCT để nút Back / Forward của Chrome hoạt động chuẩn
  useEffect(() => {
    const state: YctHistoryState = {
      __ranxiu: 'yct',
      viewMode,
      levelId: activeLevelId,
      lessonId: selectedLessonId,
      lessonTab: activeLessonTab,
      template: createFileTemplate,
    };
    const newUrl = buildYctUrl(state);
    const stateKey = JSON.stringify(state);

    if (isPoppingYctHistoryRef.current) {
      isPoppingYctHistoryRef.current = false;
      lastYctHistoryKeyRef.current = stateKey;
      return;
    }

    if (!hasInitYctHistoryRef.current) {
      hasInitYctHistoryRef.current = true;
      lastYctHistoryKeyRef.current = stateKey;
      if (state.viewMode !== 'home') {
        const homeState: YctHistoryState = {
          __ranxiu: 'yct',
          viewMode: 'home',
          levelId: activeLevelId,
          lessonId: selectedLessonId,
          lessonTab: 'all',
          template: 'hub',
        };
        window.history.replaceState(homeState, '', buildYctUrl(homeState));
        window.history.pushState(state, '', newUrl);
      } else {
        window.history.replaceState(state, '', newUrl);
      }
      return;
    }

    if (lastYctHistoryKeyRef.current !== stateKey) {
      lastYctHistoryKeyRef.current = stateKey;
      window.history.pushState(state, '', newUrl);
    }
  }, [viewMode, activeLevelId, selectedLessonId, activeLessonTab, createFileTemplate]);

  // Hỗ trợ nút Back / Forward của trình duyệt trong trang YCT
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const evState = event.state as YctHistoryState | null;
      const target: YctHistoryState =
        evState && evState.__ranxiu === 'yct'
          ? evState
          : parseYctStateFromUrl() || {
              __ranxiu: 'yct',
              viewMode: 'home',
              levelId: 'yct1',
              lessonId: 'yct1-l1',
              lessonTab: 'all',
              template: 'hub',
            };

      isPoppingYctHistoryRef.current = true;
      setIsSlideMode(false);
      setActiveFlashcard(null);
      setViewMode(target.viewMode);
      setActiveLevelId(target.levelId);
      setSelectedLessonId(target.lessonId);
      setActiveLessonTab(target.lessonTab || 'all');
      setCreateFileTemplate(target.template || 'hub');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Tự động ẩn Header khi cuộn xuống (khi chưa bấm Trình Chiếu)
  const [isHeaderHiddenOnScroll, setIsHeaderHiddenOnScroll] = useState<boolean>(false);
  const lastScrollYRef = useRef<number>(0);

  // Global Pinyin & Meaning toggles for Vocab Bank & Roadmap preview
  const [showPinyin, setShowPinyin] = useState<boolean>(true);
  const [showMeaning, setShowMeaning] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Flashcard Modal State
  const [activeFlashcard, setActiveFlashcard] = useState<YctFlashcardItem | null>(null);
  const [activeFlashcardDeck, setActiveFlashcardDeck] = useState<YctFlashcardItem[]>([]);

  // Media Picker Modal State (cho phép tải Hình, Video, Audio từ File hoặc URL)
  const [mediaPickerTarget, setMediaPickerTarget] = useState<YctMediaPickerTarget | null>(
    null
  );

  const { syncStatus, syncDetail, syncAllToFirebase } = useYctMediaStore();
  const [isSyncingManual, setIsSyncingManual] = useState<boolean>(false);

  const handleManualSyncFirebase = async () => {
    setIsSyncingManual(true);
    try {
      await syncAllToFirebase();
    } finally {
      setIsSyncingManual(false);
    }
  };

  // Certificate & Change Password Modals
  const [isCertModalOpen, setIsCertModalOpen] = useState<boolean>(false);
  const [isChangePassOpen, setIsChangePassOpen] = useState<boolean>(false);

  // Theo dõi cuộn trang: Khi chưa bấm Trình chiếu, cuộn xuống sẽ ẩn Header đi để không chiếm chỗ
  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
      if (currentY > 45 && currentY > lastScrollYRef.current + 6) {
        setIsHeaderHiddenOnScroll(true);
      } else if (currentY < lastScrollYRef.current - 6 || currentY <= 20) {
        setIsHeaderHiddenOnScroll(false);
      }
      lastScrollYRef.current = currentY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Nhấn phím Esc để thoát chế độ Trình Chiếu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSlideMode && !activeFlashcard && !mediaPickerTarget) {
        setIsSlideMode(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSlideMode, activeFlashcard, mediaPickerTarget]);

  const currentLevelInfo = useMemo(
    () => YCT_LEVELS.find((l) => l.id === activeLevelId) || YCT_LEVELS[0],
    [activeLevelId]
  );

  const currentLevelLessons = useMemo(
    () => ALL_YCT_LESSONS.filter((l) => l.levelId === activeLevelId),
    [activeLevelId]
  );

  const activeLesson = useMemo(
    () =>
      currentLevelLessons.find((l) => l.id === selectedLessonId) ||
      currentLevelLessons[0] ||
      ALL_YCT_LESSONS[0],
    [currentLevelLessons, selectedLessonId]
  );

  const filteredVocabBank = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ALL_YCT1_VOCAB_ITEMS;
    return ALL_YCT1_VOCAB_ITEMS.filter(
      (v) =>
        v.hanzi.toLowerCase().includes(q) ||
        v.pinyin.toLowerCase().includes(q) ||
        v.meaning.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const handleOpenFlashcard = (item: YctFlashcardItem, deck?: YctFlashcardItem[]) => {
    setActiveFlashcard(item);
    setActiveFlashcardDeck(deck && deck.length > 0 ? deck : [item]);
  };

  const handleRequestEditImage = (
    slotKey: string,
    title: string,
    currentUrl?: string
  ) => {
    setMediaPickerTarget({
      mediaType: 'image',
      slotKey,
      title,
      currentValue: currentUrl,
    });
  };

  const handleRequestEditAudio = (
    slotKey: string,
    title: string,
    currentUrl?: string
  ) => {
    setMediaPickerTarget({
      mediaType: 'audio',
      slotKey,
      title,
      currentValue: currentUrl,
    });
  };

  const handleRequestAddVideo = (songId: string, title: string) => {
    setMediaPickerTarget({
      mediaType: 'video',
      slotKey: songId,
      title: `Video bài hát: ${title}`,
    });
  };

  const handleSelectLevel = (lvlId: YctLevelId) => {
    setActiveLevelId(lvlId);
    const firstLes = ALL_YCT_LESSONS.find((l) => l.levelId === lvlId);
    if (firstLes) setSelectedLessonId(firstLes.id);
    setViewMode('roadmap');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnterLesson = (lesson: YctLesson) => {
    setActiveLevelId(lesson.levelId);
    setSelectedLessonId(lesson.id);
    setActiveLessonTab('all');
    setViewMode('lesson');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStrokeWorksheet = (preset?: { chars?: string; title?: string }) => {
    const returnView: Exclude<YctViewMode, 'stroke-worksheet'> =
      viewMode === 'stroke-worksheet' ? 'home' : viewMode;
    setWorksheetPreset({
      chars: preset?.chars,
      title: preset?.title,
      returnView,
    });
    setCreateFileTemplate(preset?.chars ? 'stroke-order' : 'hub');
    setViewMode('stroke-worksheet');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col text-zinc-900">
      {/* Slim Top Navigation Bar */}
      {!isSlideMode && (
        <header
          className={`sticky top-0 z-40 bg-[#F7F6F1]/90 backdrop-blur-md border-b border-stone-300/90 transition-[transform,opacity] duration-200 ${
            isHeaderHiddenOnScroll
              ? '-translate-y-full opacity-0 pointer-events-none'
              : 'translate-y-0 opacity-100'
          }`}
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
            {/* Brand Logo */}
            <button
              type="button"
              onClick={() => setViewMode('home')}
              className="flex items-center cursor-pointer group shrink-0 rounded-lg"
              aria-label="Ranxiu — Trang chủ YCT"
            >
              <RanxiuLogo size="md" />
            </button>

            {/* Level Pills (YCT 1 -> YCT 6) */}
            <nav aria-label="Điều hướng YCT" className="flex items-center gap-0.5 overflow-x-auto no-scrollbar">
              {YCT_LEVELS.map((lvl) => {
                const isSelected =
                  activeLevelId === lvl.id &&
                  viewMode !== 'home' &&
                  viewMode !== 'vocab-bank' &&
                  viewMode !== 'stroke-worksheet';
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => handleSelectLevel(lvl.id)}
                    className={`px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#FCECC8] border border-[#E6BE72] text-[#783204] font-bold'
                        : 'text-zinc-800 hover:text-zinc-950 hover:bg-stone-200/70'
                    }`}
                  >
                    <span>YCT {lvl.bookNumber}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setViewMode('vocab-bank')}
                className={`px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  viewMode === 'vocab-bank'
                    ? 'bg-[#DCF2E6] border border-[#9BD2B4] text-[#0B4326] font-bold'
                    : 'text-zinc-800 hover:text-zinc-950 hover:bg-stone-200/70'
                }`}
                title="Bảng từ vựng YCT 1 A-Z (Trang 62–64)"
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Kho từ</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenStrokeWorksheet()}
                className={`px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  viewMode === 'stroke-worksheet'
                    ? 'bg-[#DCF2E6] border border-[#9BD2B4] text-[#0B4326] font-bold'
                    : 'text-zinc-800 hover:text-zinc-950 hover:bg-stone-200/70'
                }`}
                title="Tạo & in phiếu luyện viết thứ tự nét và phiếu từ vựng YCT (PDF A4)"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Tạo file</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCertModalOpen(true)}
                className="px-2 py-1.5 rounded-lg text-zinc-800 hover:text-[#783204] hover:bg-[#FCECC8]/70 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                title="Bằng khen YCT 1 (Trang 69–70)"
              >
                <Award className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden lg:inline">Bằng khen</span>
              </button>
            </nav>

            {/* Sync, Slide Mode, Profile & Portal Switch */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleManualSyncFirebase}
                disabled={isSyncingManual}
                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-300 text-xs font-semibold text-zinc-800 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                title={`${syncDetail} — Bấm để đồng bộ ngay toàn bộ dữ liệu YCT lên Firebase`}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#146C40] ${
                    isSyncingManual || syncStatus === 'syncing' ? 'animate-spin' : ''
                  }`}
                  aria-hidden="true"
                />
                <span className="hidden xl:inline">Đồng bộ</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSlideMode(true)}
                className="px-2.5 py-1.5 rounded-lg bg-zinc-950 text-white hover:bg-zinc-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                title="Bật chế độ Trình Chiếu toàn màn hình (ẩn thanh điều hướng)"
              >
                <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Trình chiếu</span>
              </button>

              <button
                type="button"
                onClick={() => setIsChangePassOpen(true)}
                className="px-2 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-xs font-semibold text-zinc-800 flex items-center gap-1 cursor-pointer transition-colors"
                title="Đổi mật khẩu hoặc tên giáo viên"
              >
                <KeyRound className="w-3.5 h-3.5 text-zinc-600" aria-hidden="true" />
                <span className="hidden 2xl:inline max-w-[90px] truncate">
                  {teacherSession.teacherName}
                </span>
              </button>

              <button
                type="button"
                onClick={onSwitchPortal}
                className="px-2 py-1.5 rounded-lg text-zinc-800 hover:text-zinc-950 hover:bg-stone-200/70 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                title="Quay về màn hình chọn cổng HSK / YCT"
              >
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Đổi trang</span>
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="p-1.5 rounded-lg text-zinc-700 hover:text-rose-700 hover:bg-rose-50 cursor-pointer transition-colors"
                aria-label="Đăng xuất khỏi trang YCT"
                title="Đăng xuất khỏi trang YCT"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Floating Exit Slide Mode Button */}
      {isSlideMode && (
        <div className="fixed top-3 right-3 z-50 flex items-center gap-2">
          <button
            onClick={() => setIsSlideMode(false)}
            className="cute-btn px-3.5 py-2 rounded-xl bg-black text-white text-xs font-black flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Thoát Trình Chiếu [Esc]</span>
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main
        className={`flex-1 mx-auto w-full px-4 sm:px-6 py-5 ${
          isSlideMode ? 'max-w-7xl' : 'max-w-6xl'
        }`}
      >
        {/* ================================================================= */}
        {/* MÀN HÌNH 1: TRANG CHỦ CHỌN CẤP ĐỘ YCT 1 -> YCT 6 */}
        {/* ================================================================= */}
        {viewMode === 'home' && (
          <div className="space-y-8">
            <div className="bg-white rounded-2xl border border-stone-300/95 shadow-[0_6px_20px_-8px_rgba(17,19,21,0.1)] p-6 sm:p-7 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FCECC8] border border-[#E6BE72] text-[#783204] text-xs font-bold">
                  <span>Tiếng Trung Thiếu Nhi Quốc Tế</span>
                  <span className="font-hanzi text-sm">标准教程 YCT 1–6</span>
                </div>

                <h1 className="text-2xl sm:text-[28px] font-extrabold text-zinc-950 leading-tight tracking-[-0.02em]">
                  Chào mừng {teacherSession.teacherName} đến với lớp học YCT
                </h1>

                <p className="text-sm text-zinc-700 leading-relaxed">
                  Giáo án tương tác từ vựng, hội thoại, truyện tranh, bài hát kèm video và phiếu luyện viết theo thứ tự nét.
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleSelectLevel('yct1')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#A84805] hover:bg-[#853804] text-white font-bold text-xs sm:text-sm shadow-xs transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                    <span>Vào giáo án YCT 1 (12 bài)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewMode('vocab-bank')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-stone-100 text-zinc-900 border border-stone-300 font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
                  >
                    <Layers className="w-4 h-4 text-[#146C40]" aria-hidden="true" />
                    <span>Kho từ vựng YCT 1</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenStrokeWorksheet()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-stone-100 text-zinc-900 border border-stone-300 font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-zinc-700" aria-hidden="true" />
                    <span>Tạo File A4</span>
                  </button>
                </div>
              </div>

              <div className="bg-[#F5F4EF] rounded-2xl border border-stone-300/80 p-4 text-center space-y-2 shrink-0 w-full md:w-52 flex flex-col items-center">
                <YctCustomSlotImage
                  slotKey="home-mascot-banner"
                  title="Hình linh vật trang chủ YCT"
                  fallbackEmoji="🐼"
                  bgColor="#FCECC8"
                  sizeClass="w-20 h-20 rounded-xl"
                  emojiClass="text-3xl"
                  onRequestEditImage={handleRequestEditImage}
                />
                <div className="font-hanzi text-lg text-zinc-950">你好！我是星星</div>
                <p className="text-xs font-medium text-zinc-700">6 quyển giáo trình chuẩn YCT</p>
              </div>
            </div>

            {/* 6 Cấp độ YCT (YCT 1 -> YCT 6) */}
            <div className="space-y-3.5">
              <div>
                <h2 className="text-lg font-bold text-zinc-950">
                  Cấp độ giáo trình YCT (YCT 1 – YCT 6)
                </h2>
                <p className="text-xs font-medium text-zinc-700">
                  Chọn cấp độ để mở lộ trình bài học hoặc bấm vào biểu tượng ảnh để tùy chỉnh ảnh đại diện
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {YCT_LEVELS.map((lvl) => {
                  const lvlLessons = ALL_YCT_LESSONS.filter((l) => l.levelId === lvl.id);
                  return (
                    <div
                      key={lvl.id}
                      onClick={() => handleSelectLevel(lvl.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectLevel(lvl.id);
                        }
                      }}
                      className="group bg-white rounded-2xl border border-stone-300/95 p-5 flex flex-col justify-between gap-4 cursor-pointer shadow-[0_4px_14px_-6px_rgba(17,19,21,0.09)] hover:border-[#A84805] hover:shadow-[0_12px_26px_-10px_rgba(168,72,5,0.16)] transition-[border-color,box-shadow]"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <YctCustomSlotImage
                            slotKey={`level-icon:${lvl.id}`}
                            title={`Hình đại diện ${lvl.title}`}
                            fallbackEmoji={lvl.mascotEmoji}
                            bgColor="#FCECC8"
                            sizeClass="w-14 h-14 rounded-xl"
                            emojiClass="text-2xl"
                            onRequestEditImage={handleRequestEditImage}
                          />
                          <div className="text-right">
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FCECC8] border border-[#E6BE72] text-[#783204] text-xs font-bold">
                              {lvl.badge}
                            </span>
                            <span className="block text-xs font-medium text-zinc-600 mt-1 tabular-nums">
                              {lvl.yctExamLevel} · {lvl.hoursRange}
                            </span>
                          </div>
                        </div>

                        <div>
                          <h3 className="text-base font-bold text-zinc-950 flex items-center gap-2 group-hover:text-[#783204] transition-colors">
                            <span>{lvl.title}</span>
                            <span className="font-hanzi text-base text-zinc-600">
                              ({lvl.titleZh})
                            </span>
                          </h3>
                          <p className="text-xs text-zinc-700 mt-1 leading-relaxed">
                            {lvl.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-stone-200">
                        <span className="text-xs font-semibold text-zinc-700 tabular-nums">
                          {lvlLessons.length} bài học
                        </span>
                        <span className="text-xs font-bold text-[#A84805]">
                          Mở YCT {lvl.bookNumber} →
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Danh sách nhanh 12 Bài học YCT 1 */}
            <div className="bg-white rounded-2xl border border-stone-200/90 p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-3 pb-3 border-b border-stone-100">
                <div className="w-9 h-9 rounded-xl bg-[#EAF6EF] text-[#1B7A4B] flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-zinc-900">
                    Mục lục giáo án YCT 1 (12 bài · Trang 6–70)
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Chọn bài học để mở giáo án hoặc bấm nút thẻ để mở nhanh bộ flashcard
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {ALL_YCT_LESSONS.filter((l) => l.levelId === 'yct1').map((les) => (
                  <div
                    key={les.id}
                    onClick={() => handleEnterLesson(les)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleEnterLesson(les);
                      }
                    }}
                    className="group rounded-xl border border-stone-200/80 p-3.5 flex items-start justify-between gap-2.5 cursor-pointer bg-[#F7F7F4]/50 hover:bg-white hover:border-[#B45309]/40 transition-[border-color,background-color]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <YctCustomSlotImage
                        slotKey={`lesson-banner:${les.id}`}
                        title={`Hình Bài ${les.lessonNumber}: ${les.titleVi}`}
                        fallbackEmoji={les.themeEmoji}
                        bgColor={les.themeColor}
                        sizeClass="w-12 h-12 rounded-xl"
                        emojiClass="text-lg"
                        badgeLabel={`Bài ${les.lessonNumber}`}
                        onRequestEditImage={handleRequestEditImage}
                      />
                      <div className="min-w-0">
                        <div className="text-lg font-hanzi text-zinc-900 truncate">{les.titleZh}</div>
                        <div className="text-xs font-medium text-[#1B7A4B] truncate">
                          {les.titlePinyin}
                        </div>
                        <div className="text-xs text-zinc-600 truncate">{les.titleVi}</div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (les.vocabItems[0]) {
                          handleOpenFlashcard(les.vocabItems[0], les.vocabItems);
                        }
                      }}
                      className="px-2 py-1 rounded-lg bg-white hover:bg-[#FEF6E6] border border-stone-200 text-xs font-medium text-zinc-700 hover:text-[#92400E] shrink-0 transition-colors cursor-pointer tabular-nums"
                    >
                      {les.vocabItems.length} thẻ
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* MÀN HÌNH 2: BẢN ĐỒ BÀI HỌC (ROADMAP) CỦA CẤP ĐỘ ĐANG CHỌN */}
        {/* ================================================================= */}
        {viewMode === 'roadmap' && (
          <div className="space-y-5">
            <div className="bg-white rounded-xl border-[1.5px] border-zinc-900 shadow-[2px_2px_0px_rgba(0,0,0,0.8)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setViewMode('home')}
                  className="cute-btn px-3 py-1.5 rounded-xl bg-[#FAF6EE] hover:bg-amber-100 text-xs font-black flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>6 Cấp độ YCT</span>
                </button>

                <YctCustomSlotImage
                  slotKey={`level-icon:${currentLevelInfo.id}`}
                  title={`Hình đại diện ${currentLevelInfo.title}`}
                  fallbackEmoji={currentLevelInfo.mascotEmoji}
                  bgColor="#FEF9C3"
                  sizeClass="w-12 h-12 rounded-lg"
                  emojiClass="text-2xl"
                  onRequestEditImage={handleRequestEditImage}
                />

                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-lg sm:text-xl font-black text-black">
                      {currentLevelInfo.title}
                    </h1>
                    <span className="font-hanzi text-lg text-emerald-800">
                      ({currentLevelInfo.titleZh})
                    </span>
                  </div>
                  <p className="text-xs font-bold text-zinc-600">
                    {currentLevelInfo.yctExamLevel} · {currentLevelInfo.vocabCount} từ vựng ·{' '}
                    {currentLevelInfo.hoursRange}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {currentLevelLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="bg-white rounded-xl border-[1.5px] border-zinc-900 shadow-[2px_2px_0px_rgba(0,0,0,0.8)] p-4 sm:p-5 space-y-3.5"
                >
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b-2 border-black/10 pb-3">
                    <div
                      onClick={() => handleEnterLesson(lesson)}
                      className="flex items-center gap-3.5 cursor-pointer group"
                    >
                      <YctCustomSlotImage
                        slotKey={`lesson-banner:${lesson.id}`}
                        title={`Hình Bài ${lesson.lessonNumber}`}
                        fallbackEmoji={lesson.themeEmoji}
                        bgColor={lesson.themeColor}
                        sizeClass="w-14 h-14 rounded-lg"
                        emojiClass="text-2xl"
                        badgeLabel={`Bài ${lesson.lessonNumber}`}
                        onRequestEditImage={handleRequestEditImage}
                      />

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-[#FAF6EE] border border-black text-[10px] font-black">
                            Trang {lesson.pageNumber}
                          </span>
                          <span className="text-xs font-bold text-zinc-500">
                            {lesson.vocabItems.length} từ mới · {lesson.dialogues.length} hội thoại
                          </span>
                        </div>
                        <h3 className="text-2xl font-hanzi text-black mt-0.5 group-hover:text-emerald-700">
                          {lesson.titleZh}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2">
                          {showPinyin && (
                            <span className="text-xs font-mono font-black text-emerald-800">
                              {lesson.titlePinyin}
                            </span>
                          )}
                          {showMeaning && (
                            <span className="text-xs sm:text-sm font-black text-zinc-800">
                              · {lesson.titleVi}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => {
                          const chars = [...lesson.vocabItems, ...lesson.keySentences]
                            .map((i) => i.hanzi)
                            .join('');
                          handleOpenStrokeWorksheet({
                            chars,
                            title: `YCT ${currentLevelInfo.bookNumber} · Bài ${lesson.lessonNumber}: ${lesson.titleZh} (${lesson.titleVi})`,
                          });
                        }}
                        className="cute-btn px-3 py-2 rounded-xl bg-[#DCFCE7] hover:bg-emerald-200 text-black text-xs font-black flex items-center gap-1 cursor-pointer"
                        title={`Tạo phiếu luyện viết theo thứ tự nét cho Bài ${lesson.lessonNumber}`}
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Phiếu viết</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (lesson.vocabItems[0]) {
                            handleOpenFlashcard(lesson.vocabItems[0], lesson.vocabItems);
                          }
                        }}
                        className="cute-btn px-3 py-2 rounded-xl bg-[#FCE7F3] hover:bg-pink-200 text-black text-xs font-black flex items-center gap-1 cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Flashcard ({lesson.vocabItems.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleEnterLesson(lesson)}
                        className="cute-btn px-3.5 py-2 rounded-xl bg-[#FEF08A] hover:bg-amber-300 text-black text-xs font-black flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Vào Dạy Bài {lesson.lessonNumber}</span>
                      </button>
                    </div>
                  </div>

                  {/* Các thẻ từ vựng xem nhanh */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-black text-zinc-500">
                      Từ vựng (Click mở thẻ):
                    </span>
                    {lesson.vocabItems.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleOpenFlashcard(v, lesson.vocabItems)}
                        className="px-2.5 py-1 rounded-xl bg-[#FAF6EE] hover:bg-[#FEF08A] border-[1.5px] border-zinc-900 shadow-[1px_1px_0px_rgba(0,0,0,0.75)] text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>{v.emoji || '🌟'}</span>
                        <span className="font-hanzi text-base text-black">{v.hanzi}</span>
                        {showPinyin && (
                          <span className="font-mono text-[11px] font-bold text-emerald-800">
                            {v.pinyin}
                          </span>
                        )}
                        {showMeaning && (
                          <span className="text-[11px] font-bold text-zinc-600">
                            · {v.meaning}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* MÀN HÌNH 3: CHI TIẾT GIÁO ÁN BÀI HỌC (LESSON VIEW) */}
        {/* ================================================================= */}
        {viewMode === 'lesson' && (
          <YctLessonView
            levelInfo={currentLevelInfo}
            lessons={currentLevelLessons}
            activeLesson={activeLesson}
            onSelectLesson={(les) => setSelectedLessonId(les.id)}
            onBackToRoadmap={() => setViewMode('roadmap')}
            onOpenFlashcard={handleOpenFlashcard}
            onOpenCertificate={() => setIsCertModalOpen(true)}
            onRequestEditImage={handleRequestEditImage}
            onRequestEditAudio={handleRequestEditAudio}
            onRequestAddVideo={handleRequestAddVideo}
            onOpenStrokeWorksheet={handleOpenStrokeWorksheet}
            initialTab={activeLessonTab}
            onTabChange={(tab) => setActiveLessonTab(tab)}
            isSlideMode={isSlideMode}
            onToggleSlideMode={() => setIsSlideMode((s) => !s)}
          />
        )}

        {/* ================================================================= */}
        {/* MÀN HÌNH 5: THƯ VIỆN TẠO FILE (CHỮ HÁN & MẪU TỪ VỰNG) CHO YCT */}
        {/* ================================================================= */}
        {viewMode === 'stroke-worksheet' && (
          <CreateFileHubPage
            portalMode="yct"
            yctLevels={YCT_LEVELS}
            yctLessons={ALL_YCT_LESSONS}
            controlledTemplate={createFileTemplate}
            onTemplateChange={(tpl) => setCreateFileTemplate(tpl)}
            initialChars={worksheetPreset?.chars}
            initialTitle={worksheetPreset?.title}
            onBack={() => setViewMode(worksheetPreset?.returnView || 'home')}
          />
        )}

        {/* ================================================================= */}
        {/* MÀN HÌNH 4: BẢNG TỪ VỰNG YCT 1 A-Z (BỐ CỤC CHUẨN HÌNH 2, KHÔNG LỒNG 2 DIV) */}
        {/* ================================================================= */}
        {viewMode === 'vocab-bank' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border-[1.5px] border-zinc-900 shadow-[2px_2px_0px_rgba(0,0,0,0.8)] p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => setViewMode('home')}
                    className="cute-btn px-3 py-1.5 rounded-xl bg-[#FAF6EE] hover:bg-amber-100 text-xs font-black flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Trang chủ YCT</span>
                  </button>
                  <div>
                    <h1 className="text-lg sm:text-xl font-black text-black">
                      Bảng Từ Vựng YCT 1 · 词语表 ({ALL_YCT1_VOCAB_ITEMS.length} từ · Trang 62–64)
                    </h1>
                    <p className="text-xs font-bold text-zinc-500">
                      Bấm trực tiếp vào ô Pinyin hoặc Nghĩa bên trong thẻ để bật / tắt hiển thị
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const chars = filteredVocabBank.map((v) => v.hanzi).join('');
                    handleOpenStrokeWorksheet({
                      chars,
                      title: searchQuery.trim()
                        ? `Phiếu luyện viết YCT 1 · Lọc theo “${searchQuery.trim()}”`
                        : 'Phiếu luyện viết từ vựng YCT 1 (A–Z)',
                    });
                  }}
                  className="cute-btn px-3.5 py-2 rounded-xl bg-[#DCFCE7] hover:bg-emerald-200 text-black text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In phiếu tập viết ({filteredVocabBank.length} từ)</span>
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm từ vựng theo chữ Hán, Pinyin hoặc nghĩa tiếng Việt (VD: 老师, māo, táo, gia đình)..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#FAF6EE] border-[1.5px] border-zinc-900 text-xs sm:text-sm font-bold text-black focus:outline-none focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredVocabBank.map((vocab) => (
                <div
                  key={vocab.id}
                  onClick={() => handleOpenFlashcard(vocab, filteredVocabBank)}
                  className="grid grid-cols-12 gap-3.5 items-stretch min-h-[210px] cursor-pointer group"
                >
                  {/* BÊN TRÁI: HÌNH MINH HOẠ (1 div duy nhất, không chồng 2 div) */}
                  <YctIllustration
                    item={vocab}
                    size="fill"
                    className="col-span-5"
                    onRequestEditImage={handleRequestEditImage}
                  />

                  {/* BÊN PHẢI: Ô TRÊN [HÁN TỰ LỚN] + Ô DƯỚI [NGHĨA, PINYIN] */}
                  <div className="col-span-7 flex flex-col justify-between gap-3">
                    <div className="flex-1 border-[1.5px] border-zinc-900 rounded-xl bg-[#FFFDF7] group-hover:bg-[#FEF9C3]/35 p-3.5 flex items-center justify-center text-center relative shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.8)] transition-colors">
                      <span className="absolute top-2 left-3 text-[10px] font-black uppercase text-zinc-400">
                        Bài {vocab.lessonNumber} · HÁN TỰ
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playChineseAudio(vocab.hanzi);
                        }}
                        className="absolute top-2 right-2.5 p-1.5 rounded-xl bg-[#FEF08A] border-[1.5px] border-zinc-900 shadow-[1px_1px_0px_rgba(0,0,0,0.75)]"
                      >
                        <Volume2 className="w-4 h-4 text-black" />
                      </button>
                      <div
                        className={`font-hanzi text-black leading-none mt-2 ${
                          vocab.hanzi.length <= 2
                            ? 'text-5xl sm:text-6xl'
                            : vocab.hanzi.length <= 4
                            ? 'text-4xl sm:text-5xl'
                            : 'text-3xl sm:text-4xl'
                        }`}
                      >
                        {vocab.hanzi}
                      </div>
                    </div>

                    <div className="flex-1 border-[1.5px] border-zinc-900 rounded-xl bg-[#FAF6EE] p-3 flex flex-col justify-center gap-2 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.8)]">
                      <span className="text-[10px] font-black uppercase text-zinc-500">
                        NGHĨA & PINYIN (BẤM ĐỂ BẬT / TẮT)
                      </span>

                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowPinyin((p) => !p);
                        }}
                        className={`py-1.5 px-3 rounded-xl border-[1.5px] border-zinc-900 text-center transition-all ${
                          showPinyin
                            ? 'bg-[#DCFCE7] text-emerald-950'
                            : 'bg-zinc-200/70 border-dashed text-zinc-500'
                        }`}
                      >
                        {showPinyin ? (
                          <span className="text-base sm:text-lg font-mono font-black">
                            {vocab.pinyin}
                          </span>
                        ) : (
                          <span className="text-xs font-bold flex items-center justify-center gap-1">
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Đã ẩn Pinyin</span>
                          </span>
                        )}
                      </div>

                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowMeaning((m) => !m);
                        }}
                        className={`py-1.5 px-3 rounded-xl border-[1.5px] border-zinc-900 text-center transition-all ${
                          showMeaning
                            ? 'bg-[#FCE7F3] text-black'
                            : 'bg-zinc-200/70 border-dashed text-zinc-500'
                        }`}
                      >
                        {showMeaning ? (
                          <span className="text-sm sm:text-base font-black text-zinc-900 line-clamp-1">
                            {vocab.meaning}
                          </span>
                        ) : (
                          <span className="text-xs font-bold flex items-center justify-center gap-1">
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Đã ẩn Nghĩa</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      {!isSlideMode && (
        <footer className="border-t border-stone-200/90 bg-white/80 py-5 text-xs text-zinc-500 mt-10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <RanxiuLogo size="sm" />
              <span className="text-stone-300" aria-hidden="true">|</span>
              <span>Giáo trình chuẩn YCT 1–6</span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#F7F7F4] border border-stone-200 text-zinc-600 font-medium">
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${
                    syncStatus === 'connected'
                      ? 'bg-[#1B7A4B]'
                      : syncStatus === 'syncing' || syncStatus === 'connecting'
                      ? 'bg-amber-500'
                      : 'bg-zinc-400'
                  }`}
                />
                <Cloud className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                <span>{syncDetail}</span>
              </div>

              <button
                type="button"
                onClick={handleManualSyncFirebase}
                disabled={isSyncingManual}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white hover:bg-stone-100 text-zinc-700 border border-stone-200 font-medium transition-colors cursor-pointer disabled:opacity-50"
                title="Đẩy toàn bộ giáo trình YCT, hình ảnh, video & audio hội thoại/bài thi lên Cloud Firestore"
              >
                <RefreshCw
                  className={`w-3 h-3 ${
                    isSyncingManual || syncStatus === 'syncing' ? 'animate-spin' : ''
                  }`}
                  aria-hidden="true"
                />
                <span>Đồng bộ</span>
              </button>
            </div>
          </div>
        </footer>
      )}

      {/* Interactive YCT Flashcard Modal */}
      <YctFlashcardModal
        item={activeFlashcard}
        deck={activeFlashcardDeck}
        initialShowPinyin={showPinyin}
        initialShowMeaning={showMeaning}
        onSelectCard={(card) => setActiveFlashcard(card)}
        onRequestEditImage={handleRequestEditImage}
        onClose={() => setActiveFlashcard(null)}
      />

      {/* Media Picker Modal (Tải File hoặc Nhập URL cho Hình ảnh, Video, Audio) */}
      <YctMediaPickerModal
        target={mediaPickerTarget}
        onClose={() => setMediaPickerTarget(null)}
      />

      {/* YCT 1 Certificate Modal */}
      <YctCertificateModal
        isOpen={isCertModalOpen}
        onClose={() => setIsCertModalOpen(false)}
        defaultTeacherName={teacherSession.teacherName}
      />

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={isChangePassOpen}
        onClose={() => setIsChangePassOpen(false)}
        onNameUpdated={onUpdateTeacherName}
      />
    </div>
  );
};
