import React, { useState, useEffect, useMemo, useRef } from 'react';
import { TopNav } from './components/TopNav';
import { RanxiuLogo } from './components/RanxiuLogo';
import { LevelSelector } from './components/LevelSelector';
import { LessonTreeRoadmap } from './components/LessonTreeRoadmap';
import { PinyinChartRoom } from './components/PinyinChartRoom';
import { LessonDetailView, LessonTabType } from './components/LessonDetailView';
import { TeacherCreatorModal } from './components/TeacherCreatorModal';
import { EditItemModal, EditModalTarget } from './components/EditItemModal';
import { StrokeOrderModal } from './components/StrokeOrderModal';
import { CreateFileHubPage, CreateFileTemplateId } from './components/CreateFileHubPage';
import { TeacherLoginScreen } from './components/TeacherLoginScreen';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { YctPortalApp } from './yct/YctPortalApp';
import { LevelId, Lesson, FlashCard, ReadingText, GrammarNote, ComprehensiveExerciseSection, TeacherSession } from './types';
import { LEVELS } from './data/curriculumData';
import {
  getAllLessons,
  updateReadingText,
  updateGrammarNote,
  updateLessonExercises,
  reorderLessonFlashcards,
  subscribeToFirestoreLessons,
  seedCurriculumToFirestore,
} from './utils/storage';
import {
  getTeacherSession,
  logoutTeacher,
  getActivePortal,
  setActivePortal,
  PortalType,
} from './utils/auth';
import { X, Cloud, RefreshCw } from 'lucide-react';

const NAV_STATE_KEY = 'ranxiu_last_view_state';

interface NavState {
  __ranxiu?: 'hsk';
  view: 'curriculum' | 'pinyin-chart' | 'lesson-tree' | 'lesson' | 'stroke-worksheet';
  levelId: LevelId;
  lessonId?: string;
  tab?: LessonTabType;
  template?: CreateFileTemplateId;
}

function parseNavStateFromUrl(): NavState | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const viewParam = params.get('view') as NavState['view'] | null;
  const levelParam = params.get('level') as LevelId | null;
  const lessonParam = params.get('lesson') || undefined;
  const tabParam = params.get('tab') as LessonTabType | null;
  const templateParam = params.get('template') as CreateFileTemplateId | null;

  if (viewParam || levelParam || lessonParam || tabParam || templateParam) {
    return {
      __ranxiu: 'hsk',
      view: viewParam || 'curriculum',
      levelId: levelParam || 'hsk1',
      lessonId: lessonParam,
      tab: tabParam || 'vocab-list',
      template: templateParam || 'hub',
    };
  }
  return null;
}

function getInitialNavState(): { state: NavState; restoredFromStorage: boolean } {
  if (typeof window === 'undefined') {
    return {
      state: { __ranxiu: 'hsk', view: 'curriculum', levelId: 'hsk1', tab: 'vocab-list', template: 'hub' },
      restoredFromStorage: false,
    };
  }

  // 1. URL search params (khi reload F5 hoặc mở link trực tiếp)
  const fromUrl = parseNavStateFromUrl();
  if (fromUrl) {
    return { state: fromUrl, restoredFromStorage: false };
  }

  // 2. LocalStorage lưu trạng thái lần gần nhất
  try {
    const saved = localStorage.getItem(NAV_STATE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.view) {
        return {
          state: {
            __ranxiu: 'hsk',
            view: parsed.view,
            levelId: parsed.levelId || 'hsk1',
            lessonId: parsed.lessonId,
            tab: parsed.tab || 'vocab-list',
            template: parsed.template || 'hub',
          },
          restoredFromStorage: parsed.view !== 'curriculum',
        };
      }
    }
  } catch {
    //
  }

  return {
    state: { __ranxiu: 'hsk', view: 'curriculum', levelId: 'hsk1', tab: 'vocab-list', template: 'hub' },
    restoredFromStorage: false,
  };
}

function buildHskUrl(state: NavState): string {
  const params = new URLSearchParams();
  if (state.view !== 'curriculum') params.set('view', state.view);
  if (state.levelId && state.view !== 'curriculum' && state.view !== 'stroke-worksheet' && state.view !== 'pinyin-chart') {
    params.set('level', state.levelId);
  }
  if (state.lessonId && state.view === 'lesson') params.set('lesson', state.lessonId);
  if (state.tab && state.view === 'lesson') params.set('tab', state.tab);
  if (state.template && state.view === 'stroke-worksheet' && state.template !== 'hub') {
    params.set('template', state.template);
  }
  const qs = params.toString();
  return qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
}

export default function App() {
  const initialBoot = useMemo(() => getInitialNavState(), []);
  const initialNav = initialBoot.state;

  // Quản lý 2 trang độc lập hoàn toàn (HSK & YCT), chọn trang trước khi đăng nhập
  const [activePortal, setActivePortalState] = useState<PortalType | null>(() => {
    const savedPortal = getActivePortal();
    if (!savedPortal) return null;
    const session = getTeacherSession(savedPortal);
    return session ? savedPortal : null;
  });
  const [hskSession, setHskSession] = useState<TeacherSession | null>(() =>
    getTeacherSession('hsk')
  );
  const [yctSession, setYctSession] = useState<TeacherSession | null>(() =>
    getTeacherSession('yct')
  );

  const [isChangePassModalOpen, setIsChangePassModalOpen] = useState<boolean>(false);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [firebaseStatus, setFirebaseStatus] = useState<
    'connecting' | 'connected' | 'seeding' | 'offline'
  >('connecting');
  const [firebaseStatusDetail, setFirebaseStatusDetail] = useState<string>(
    'Đang kết nối Firebase...'
  );
  const [isSyncingManual, setIsSyncingManual] = useState<boolean>(false);
  const [currentView, setCurrentView] = useState<
    'curriculum' | 'pinyin-chart' | 'lesson-tree' | 'lesson' | 'stroke-worksheet'
  >(initialNav.view);
  const [createFileTemplate, setCreateFileTemplate] = useState<CreateFileTemplateId>(
    initialNav.template || 'hub'
  );
  const [worksheetPreset, setWorksheetPreset] = useState<{ chars?: string; title?: string } | null>(null);
  const [activeLevelId, setActiveLevelId] = useState<LevelId>(initialNav.levelId);
  const [selectedLessonId, setSelectedLessonId] = useState<string | undefined>(
    initialNav.lessonId
  );
  const [initialLessonTab, setInitialLessonTab] = useState<LessonTabType>(
    initialNav.tab || 'vocab-list'
  );
  const hasInitHskHistoryRef = useRef<boolean>(false);
  const isPoppingHskHistoryRef = useRef<boolean>(false);
  const lastHskHistoryKeyRef = useRef<string>('');
  const [isSlideModeActive, setIsSlideModeActive] = useState<boolean>(false);
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState<boolean>(false);
  const [teacherModalDefaultLevel, setTeacherModalDefaultLevel] = useState<LevelId>('hsk1');
  const [teacherModalDefaultLesson, setTeacherModalDefaultLesson] = useState<string | undefined>(
    undefined
  );
  const [editTarget, setEditTarget] = useState<EditModalTarget>(null);
  const [strokeChar, setStrokeChar] = useState<string | null>(null);

  // Đồng bộ URL & Browser History (pushState) cho trang HSK để nút Back / Forward của Chrome hoạt động chính xác
  useEffect(() => {
    if (activePortal !== 'hsk') {
      hasInitHskHistoryRef.current = false;
      lastHskHistoryKeyRef.current = '';
      return;
    }

    const navState: NavState = {
      __ranxiu: 'hsk',
      view: currentView,
      levelId: activeLevelId,
      lessonId: selectedLessonId,
      tab: initialLessonTab,
      template: createFileTemplate,
    };

    try {
      localStorage.setItem(NAV_STATE_KEY, JSON.stringify(navState));
    } catch {
      //
    }

    const newUrl = buildHskUrl(navState);
    const stateKey = JSON.stringify(navState);

    if (isPoppingHskHistoryRef.current) {
      isPoppingHskHistoryRef.current = false;
      lastHskHistoryKeyRef.current = stateKey;
      return;
    }

    if (!hasInitHskHistoryRef.current) {
      hasInitHskHistoryRef.current = true;
      lastHskHistoryKeyRef.current = stateKey;
      // Nếu vừa mở lại ở trang con (từ localStorage hoặc link sâu), đặt trang chủ ở dưới để bấm Back quay về Trang chủ thay vì thoát web
      if (navState.view !== 'curriculum') {
        const homeState: NavState = {
          __ranxiu: 'hsk',
          view: 'curriculum',
          levelId: activeLevelId,
          tab: 'vocab-list',
          template: 'hub',
        };
        window.history.replaceState(homeState, '', window.location.pathname);
        window.history.pushState(navState, '', newUrl);
      } else {
        window.history.replaceState(navState, '', newUrl);
      }
      return;
    }

    if (lastHskHistoryKeyRef.current !== stateKey) {
      lastHskHistoryKeyRef.current = stateKey;
      window.history.pushState(navState, '', newUrl);
    }
  }, [activePortal, currentView, activeLevelId, selectedLessonId, initialLessonTab, createFileTemplate]);

  // Hỗ trợ nút Back / Forward trên trình duyệt cho trang HSK
  useEffect(() => {
    if (activePortal !== 'hsk') return;
    const handlePopState = (event: PopStateEvent) => {
      const evState = event.state as NavState | null;
      const target: NavState =
        evState && evState.__ranxiu === 'hsk'
          ? evState
          : parseNavStateFromUrl() || {
              __ranxiu: 'hsk',
              view: 'curriculum',
              levelId: 'hsk1',
              tab: 'vocab-list',
              template: 'hub',
            };

      isPoppingHskHistoryRef.current = true;
      setIsSlideModeActive(false);
      setCurrentView(target.view);
      setActiveLevelId(target.levelId || 'hsk1');
      setSelectedLessonId(target.lessonId);
      setInitialLessonTab(target.tab || 'vocab-list');
      setCreateFileTemplate(target.template || 'hub');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activePortal]);

  // Load lessons from storage and subscribe to Firebase Firestore ONLY when inside HSK portal
  useEffect(() => {
    if (activePortal !== 'hsk') return;
    const loaded = getAllLessons();
    setLessons(loaded);

    const unsubscribe = subscribeToFirestoreLessons(
      (cloudLessons) => {
        setLessons(cloudLessons);
      },
      (status, detail) => {
        setFirebaseStatus(status);
        if (detail) setFirebaseStatusDetail(detail);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [activePortal]);

  const handleManualSyncFirebase = async () => {
    setIsSyncingManual(true);
    setFirebaseStatus('seeding');
    setFirebaseStatusDetail('Đang đồng bộ lên Firebase Firestore...');
    const res = await seedCurriculumToFirestore(lessons.length > 0 ? lessons : getAllLessons());
    setIsSyncingManual(false);
    if (res.success) {
      setFirebaseStatus('connected');
      setFirebaseStatusDetail(`Đã đồng bộ ${res.count} bài học lên Firebase (ranxiu-hsk-app)`);
    } else {
      setFirebaseStatus('offline');
      setFirebaseStatusDetail(res.error || 'Chưa kết nối được Firestore');
    }
  };

  const handleSelectLevel = (lvlId: LevelId) => {
    setActiveLevelId(lvlId);
    setCurrentView('lesson-tree');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectLessonFromTree = (
    lesson: Lesson,
    defaultTab: LessonTabType = 'vocab-list'
  ) => {
    setSelectedLessonId(lesson.id);
    setInitialLessonTab(defaultTab);
    setCurrentView('lesson');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPinyinChart = () => {
    setCurrentView('pinyin-chart');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStrokeWorksheet = (preset?: { chars?: string; title?: string }) => {
    setWorksheetPreset(preset || null);
    setCreateFileTemplate(preset?.chars ? 'stroke-order' : 'hub');
    setCurrentView('stroke-worksheet');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoHome = () => {
    setCurrentView('curriculum');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSlideMode = () => {
    setIsSlideModeActive((prev) => !prev);
  };

  const handleOpenTeacherModal = (lvlId?: LevelId, lessonId?: string) => {
    if (lvlId) {
      setTeacherModalDefaultLevel(lvlId);
    }
    setTeacherModalDefaultLesson(lessonId || selectedLessonId);
    setIsTeacherModalOpen(true);
  };

  const handleOpenEditCard = (
    card: FlashCard,
    levelId: LevelId,
    lessonId: string,
    readingTextId?: string
  ) => {
    setEditTarget({ type: 'flashcard', card, levelId, lessonId, readingTextId });
  };

  const handleOpenAddCardToReadingText = (
    levelId: LevelId,
    lessonId: string,
    readingTextId?: string,
    readingTextTitle?: string
  ) => {
    setEditTarget({
      type: 'add-flashcard',
      levelId,
      lessonId,
      readingTextId,
      readingTextTitle,
    });
  };

  const handleOpenEditText = (readingText: ReadingText, levelId: LevelId, lessonId: string) => {
    setEditTarget({ type: 'reading', readingText, levelId, lessonId });
  };

  const handleRefreshLessons = (updated: Lesson[]) => {
    setLessons(updated);
  };

  const handleUpdateTextAudio = (
    levelId: LevelId,
    lessonId: string,
    textId: string,
    updatedFields: Partial<ReadingText>
  ) => {
    const updated = updateReadingText(levelId, lessonId, textId, updatedFields);
    setLessons(updated);
  };

  const handleUpdateGrammarNote = (
    levelId: LevelId,
    lessonId: string,
    grammarIndex: number,
    updatedNote: GrammarNote
  ) => {
    const updated = updateGrammarNote(levelId, lessonId, grammarIndex, updatedNote);
    setLessons(updated);
  };

  const handleUpdateExercises = (
    levelId: LevelId,
    lessonId: string,
    updatedExercises: ComprehensiveExerciseSection[]
  ) => {
    const updated = updateLessonExercises(levelId, lessonId, updatedExercises);
    setLessons(updated);
  };

  const handleReorderFlashcards = (
    levelId: LevelId,
    lessonId: string,
    reorderedFlashcards: FlashCard[]
  ) => {
    const updated = reorderLessonFlashcards(levelId, lessonId, reorderedFlashcards);
    setLessons(updated);
  };

  const currentLevelInfo = useMemo(
    () => LEVELS.find((l) => l.id === activeLevelId) || LEVELS[0],
    [activeLevelId]
  );
  const currentLevelLessons = useMemo(
    () => lessons.filter((l) => l.levelId === activeLevelId),
    [lessons, activeLevelId]
  );

  // 1. Chưa chọn trang hoặc chưa đăng nhập vào trang đã chọn -> Hiện màn hình Chọn Trang & Đăng Nhập
  const isPortalAuthenticated =
    (activePortal === 'hsk' && Boolean(hskSession)) ||
    (activePortal === 'yct' && Boolean(yctSession));

  if (!activePortal || !isPortalAuthenticated) {
    return (
      <TeacherLoginScreen
        onLoginSuccess={(session, chosenPortal) => {
          if (chosenPortal === 'yct') {
            setYctSession(session);
          } else {
            setHskSession(session);
          }
          setActivePortal(chosenPortal);
          setActivePortalState(chosenPortal);
        }}
      />
    );
  }

  // 2. Nếu giáo viên đã chọn và đăng nhập vào TRANG YCT -> Hiển thị độc lập hoàn toàn YctPortalApp
  if (activePortal === 'yct' && yctSession) {
    return (
      <YctPortalApp
        teacherSession={yctSession}
        onUpdateTeacherName={(newName) => {
          setYctSession((prev) => (prev ? { ...prev, teacherName: newName } : null));
        }}
        onLogout={() => {
          logoutTeacher('yct');
          setYctSession(null);
          setActivePortalState(null);
        }}
        onSwitchPortal={() => {
          logoutTeacher('yct');
          setYctSession(null);
          setActivePortalState(null);
        }}
      />
    );
  }

  // 3. Nếu giáo viên đã chọn và đăng nhập vào TRANG HSK -> Hiển thị độc lập hoàn toàn trang HSK
  const handleHskLogout = () => {
    logoutTeacher('hsk');
    setHskSession(null);
    setActivePortalState(null);
  };

  return (
    <div className="min-h-screen bg-transparent text-zinc-900 flex flex-col">
      {/* Top Bar - Hidden when in Slide Mode */}
      {!isSlideModeActive && hskSession && (
        <TopNav
          currentView={currentView}
          activeLevelId={activeLevelId}
          onSelectLevel={handleSelectLevel}
          onOpenTeacherModal={() => handleOpenTeacherModal(activeLevelId)}
          onOpenPinyinChart={handleOpenPinyinChart}
          onOpenStrokeWorksheet={() => handleOpenStrokeWorksheet()}
          onGoHome={handleGoHome}
          isSlideModeActive={isSlideModeActive}
          onToggleSlideMode={handleToggleSlideMode}
          teacherName={hskSession.teacherName}
          onOpenChangePassword={() => setIsChangePassModalOpen(true)}
          onLogout={handleHskLogout}
        />
      )}

      {/* Floating Exit Button for Slide Mode */}
      {isSlideModeActive && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSlideMode}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold shadow-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Thoát trình chiếu [Esc]</span>
          </button>
        </div>
      )}

      {/* Main View Container */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-7 sm:py-9">
        {currentView === 'curriculum' && (
          <LevelSelector
            lessons={lessons}
            onSelectLevel={handleSelectLevel}
            onOpenPinyinChart={handleOpenPinyinChart}
            onOpenStrokeWorksheet={() => handleOpenStrokeWorksheet()}
            onShowStroke={setStrokeChar}
          />
        )}

        {currentView === 'stroke-worksheet' && (
          <CreateFileHubPage
            lessons={lessons}
            portalMode="hsk"
            controlledTemplate={createFileTemplate}
            onTemplateChange={(tpl) => setCreateFileTemplate(tpl)}
            initialChars={worksheetPreset?.chars}
            initialTitle={worksheetPreset?.title}
            onBack={handleGoHome}
          />
        )}

        {currentView === 'pinyin-chart' && (
          <PinyinChartRoom
            onBack={handleGoHome}
            onGoToLesson={() => {
              setActiveLevelId('pinyin');
              setCurrentView('lesson-tree');
            }}
            onShowStroke={setStrokeChar}
          />
        )}

        {currentView === 'lesson-tree' && (
          <LessonTreeRoadmap
            levelInfo={currentLevelInfo}
            lessons={currentLevelLessons}
            onBack={handleGoHome}
            onSelectLesson={handleSelectLessonFromTree}
            onOpenTeacherModal={(lvl) => handleOpenTeacherModal(lvl)}
            onShowStroke={setStrokeChar}
          />
        )}

        {currentView === 'lesson' && (
          <LessonDetailView
            levelInfo={currentLevelInfo}
            lessons={currentLevelLessons}
            initialLessonId={selectedLessonId}
            initialTab={initialLessonTab}
            onBack={() => setCurrentView('lesson-tree')}
            onSelectLessonChange={(id) => setSelectedLessonId(id)}
            onSelectTabChange={(tab) => setInitialLessonTab(tab)}
            onOpenTeacherModal={(lvl, lesId) => handleOpenTeacherModal(lvl, lesId)}
            onEditCard={handleOpenEditCard}
            onAddCardToReadingText={handleOpenAddCardToReadingText}
            onReorderFlashcards={handleReorderFlashcards}
            onEditText={handleOpenEditText}
            onUpdateTextAudio={handleUpdateTextAudio}
            onUpdateGrammarNote={handleUpdateGrammarNote}
            onUpdateExercises={handleUpdateExercises}
            isSlideModeActive={isSlideModeActive}
            onToggleSlideMode={handleToggleSlideMode}
            onShowStroke={setStrokeChar}
            onOpenStrokeWorksheet={(chars, title) =>
              handleOpenStrokeWorksheet({ chars, title })
            }
          />
        )}
      </main>

      {/* Footer */}
      {!isSlideModeActive && (
        <footer className="border-t border-stone-300/90 bg-white/90 mt-14 py-5 text-xs text-zinc-700">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 font-medium">
              <RanxiuLogo size="sm" />
              <span className="text-stone-400" aria-hidden="true">|</span>
              <span>Giáo trình Tiếng Trung HSK</span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#F5F4EF] border border-stone-300 text-zinc-800 font-semibold">
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${
                    firebaseStatus === 'connected'
                      ? 'bg-[#146C40]'
                      : firebaseStatus === 'seeding' || firebaseStatus === 'connecting'
                      ? 'bg-amber-600'
                      : 'bg-zinc-500'
                  }`}
                />
                <Cloud className="w-3.5 h-3.5 text-zinc-600" aria-hidden="true" />
                <span>{firebaseStatusDetail}</span>
              </div>

              <button
                type="button"
                onClick={handleManualSyncFirebase}
                disabled={isSyncingManual}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white hover:bg-stone-100 text-zinc-800 border border-stone-300 font-semibold transition-colors cursor-pointer disabled:opacity-50"
                title="Đẩy dữ liệu bài học lên Cloud Firestore"
              >
                <RefreshCw
                  className={`w-3 h-3 ${isSyncingManual ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Đồng bộ</span>
              </button>
            </div>
          </div>
        </footer>
      )}

      {/* Teacher Custom Creator & Audio Management Modal */}
      <TeacherCreatorModal
        isOpen={isTeacherModalOpen}
        onClose={() => setIsTeacherModalOpen(false)}
        lessons={lessons}
        onRefreshLessons={handleRefreshLessons}
        defaultLevelId={teacherModalDefaultLevel}
        defaultLessonId={teacherModalDefaultLesson || selectedLessonId}
      />

      {/* Edit Item Modal for Flashcards & Reading Texts */}
      <EditItemModal
        target={editTarget}
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        onRefreshLessons={handleRefreshLessons}
      />

      {/* Stroke Order Modal — click any Hán tự to open */}
      <StrokeOrderModal
        character={strokeChar}
        onClose={() => setStrokeChar(null)}
      />

      {/* Change Password & Teacher Profile Modal */}
      <ChangePasswordModal
        isOpen={isChangePassModalOpen}
        onClose={() => setIsChangePassModalOpen(false)}
        onNameUpdated={(newName) => {
          setHskSession((prev) => (prev ? { ...prev, teacherName: newName } : null));
        }}
      />
    </div>
  );
}
