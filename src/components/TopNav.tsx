import React, { useState, useEffect, useRef } from 'react';
import { Volume2, PlusCircle, Presentation, KeyRound, LogOut, FileText, User } from 'lucide-react';
import { LevelId } from '../types';
import { RanxiuLogo } from './RanxiuLogo';

interface TopNavProps {
  currentView: 'curriculum' | 'pinyin-chart' | 'lesson-tree' | 'lesson' | 'stroke-worksheet';
  activeLevelId: LevelId;
  onSelectLevel: (lvl: LevelId) => void;
  onOpenTeacherModal: () => void;
  onOpenPinyinChart: () => void;
  onOpenStrokeWorksheet: () => void;
  onGoHome: () => void;
  isSlideModeActive: boolean;
  onToggleSlideMode: () => void;
  teacherName?: string;
  onOpenChangePassword?: () => void;
  onLogout?: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  currentView,
  activeLevelId,
  onSelectLevel,
  onOpenTeacherModal,
  onOpenPinyinChart,
  onOpenStrokeWorksheet,
  onGoHome,
  isSlideModeActive,
  onToggleSlideMode,
  teacherName,
  onOpenChangePassword,
  onLogout,
}) => {
  const [isHiddenOnScroll, setIsHiddenOnScroll] = useState<boolean>(false);
  const lastScrollYRef = useRef<number>(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
      if (currentY > 45 && currentY > lastScrollYRef.current + 6) {
        setIsHiddenOnScroll(true);
      } else if (currentY < lastScrollYRef.current - 6 || currentY <= 20) {
        setIsHiddenOnScroll(false);
      }
      lastScrollYRef.current = currentY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
      active
        ? 'bg-[#DCF2E6] text-[#0B4326] border border-[#9BD2B4]/80'
        : 'text-zinc-700 hover:text-zinc-950 hover:bg-stone-200/70'
    }`;

  return (
    <header
      className={`sticky top-0 z-40 bg-[#F7F6F1]/90 backdrop-blur-md border-b border-stone-300/90 transition-[transform,opacity] duration-200 ${
        isHiddenOnScroll
          ? '-translate-y-full opacity-0 pointer-events-none'
          : 'translate-y-0 opacity-100'
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Brand: Ranxiu */}
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center text-left group shrink-0 cursor-pointer rounded-lg"
          aria-label="Ranxiu — Trang chủ HSK"
        >
          <RanxiuLogo size="md" />
        </button>

        {/* Navigation links */}
        <nav aria-label="Điều hướng HSK" className="hidden lg:flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onGoHome}
            className={navLinkClass(currentView === 'curriculum')}
          >
            Cấp độ
          </button>

          <button
            type="button"
            onClick={onOpenPinyinChart}
            className={navLinkClass(currentView === 'pinyin-chart')}
          >
            <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Pinyin</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectLevel('hsk1')}
            className={navLinkClass(
              (currentView === 'lesson-tree' || currentView === 'lesson') && activeLevelId === 'hsk1'
            )}
          >
            HSK 1
          </button>

          <button
            type="button"
            onClick={() => onSelectLevel('hsk2')}
            className={navLinkClass(
              (currentView === 'lesson-tree' || currentView === 'lesson') && activeLevelId === 'hsk2'
            )}
          >
            HSK 2
          </button>

          <button
            type="button"
            onClick={() => onSelectLevel('hsk3')}
            className={navLinkClass(
              (currentView === 'lesson-tree' || currentView === 'lesson') && activeLevelId === 'hsk3'
            )}
          >
            HSK 3–6
          </button>

          <button
            type="button"
            onClick={onOpenStrokeWorksheet}
            className={navLinkClass(currentView === 'stroke-worksheet')}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Tạo File</span>
          </button>
        </nav>

        {/* Primary actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenTeacherModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#0B4326] bg-[#DCF2E6] hover:bg-[#C6E8D6] border border-[#9BD2B4] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            title="Tạo bài khóa và thêm audio riêng"
          >
            <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Tạo bài khóa</span>
            <span className="sm:hidden">Thêm</span>
          </button>

          <button
            type="button"
            onClick={onToggleSlideMode}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              isSlideModeActive
                ? 'bg-[#DCF2E6] text-[#0B4326] border border-[#9BD2B4]'
                : 'bg-zinc-950 hover:bg-zinc-800 text-white'
            }`}
          >
            <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{isSlideModeActive ? 'Thoát slide' : 'Trình chiếu'}</span>
          </button>

          {/* Teacher Profile & Controls */}
          {teacherName && (
            <div className="flex items-center gap-1.5 pl-2 ml-0.5 border-l border-stone-300">
              <button
                type="button"
                onClick={onOpenChangePassword}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-300 text-xs font-semibold text-zinc-800 transition-colors cursor-pointer"
                title="Cài đặt tài khoản & đổi mật mã giáo viên"
              >
                <User className="w-3.5 h-3.5 text-zinc-600" aria-hidden="true" />
                <span className="max-w-[96px] truncate hidden md:inline">{teacherName}</span>
                <KeyRound className="w-3 h-3 text-zinc-500" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-zinc-700 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                title="Đăng xuất / Chọn trang khác (HSK / YCT)"
                aria-label="Đổi trang hoặc đăng xuất"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden lg:inline">Đổi trang</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
