import React from 'react';
import { ArrowRight, Check, ChevronRight, FileText, Volume2 } from 'lucide-react';
import { LEVELS } from '../data/curriculumData';
import { LevelId, Lesson } from '../types';
import { HanziClickable } from './HanziClickable';

interface LevelSelectorProps {
  lessons: Lesson[];
  onSelectLevel: (lvl: LevelId) => void;
  onOpenPinyinChart: () => void;
  onOpenStrokeWorksheet: () => void;
  onShowStroke?: (char: string) => void;
}

export const LevelSelector: React.FC<LevelSelectorProps> = ({
  onSelectLevel,
  onOpenPinyinChart,
  onOpenStrokeWorksheet,
  onShowStroke,
}) => {
  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-300">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#DCF2E6] border border-[#9BD2B4] flex items-center justify-center font-hanzi text-2xl text-[#0B4326] shrink-0">
            汉
          </div>
          <div className="space-y-0.5">
            <h1 className="text-2xl sm:text-[28px] font-extrabold text-zinc-950 tracking-[-0.02em]">
              Giáo Trình Tiếng Trung HSK
            </h1>
            <p className="text-sm text-zinc-700 font-medium">
              Lộ trình chuẩn từ Pinyin nền tảng đến HSK 1–6
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenStrokeWorksheet}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-stone-100 text-zinc-900 font-semibold text-xs sm:text-sm rounded-xl border border-stone-300 shadow-xs transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4 text-zinc-700" aria-hidden="true" />
            <span>Tạo File A4</span>
          </button>

          <button
            type="button"
            onClick={onOpenPinyinChart}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#146C40] hover:bg-[#0E5431] text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            <span>Bảng Phát Âm Pinyin</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Levels List */}
      <div className="space-y-3">
        {LEVELS.map((lvl) => {
          const isCompleted = lvl.progressPercent === 100;
          const isStudying = lvl.status === 'Đang học';

          return (
            <div
              key={lvl.id}
              onClick={() => onSelectLevel(lvl.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectLevel(lvl.id);
                }
              }}
              className="group bg-white rounded-2xl border border-stone-300/95 p-5 sm:p-6 shadow-[0_4px_14px_-6px_rgba(17,19,21,0.09),0_1px_2px_rgba(17,19,21,0.05)] hover:border-[#146C40] hover:shadow-[0_12px_26px_-10px_rgba(20,108,64,0.16)] transition-[border-color,box-shadow,background-color] duration-200 cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5"
            >
              <div className="flex items-start sm:items-center gap-4 sm:gap-5 w-full sm:w-auto min-w-0">
                {/* Chinese Code Box */}
                <div
                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-xl border flex items-center justify-center font-hanzi font-normal text-xl sm:text-2xl shrink-0 transition-colors ${
                    isCompleted || isStudying
                      ? 'bg-[#DCF2E6] border-[#9BD2B4] text-[#0B4326]'
                      : 'bg-[#EFECE4] border-stone-300 text-zinc-900 group-hover:border-[#9BD2B4] group-hover:bg-[#DCF2E6]/70'
                  }`}
                >
                  <HanziClickable
                    text={lvl.code}
                    onShowStroke={onShowStroke || (() => {})}
                  />
                </div>

                {/* Level Details */}
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base sm:text-lg font-bold text-zinc-950 tracking-[-0.01em] group-hover:text-[#0B4326] transition-colors">
                      {lvl.title}
                    </h2>

                    <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#EFECE4] border border-stone-300/70 text-zinc-800">
                      {lvl.badge}
                    </span>

                    {isStudying && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DCF2E6] border border-[#9BD2B4] text-[#0B4326]">
                        Đang học
                      </span>
                    )}

                    {isCompleted && (
                      <span className="sm:hidden inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DCF2E6] border border-[#9BD2B4] text-[#0B4326]">
                        <Check className="w-3 h-3" aria-hidden="true" />
                        <span>Hoàn thành</span>
                      </span>
                    )}
                  </div>

                  {/* Metadata Tags */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-zinc-700">
                    {lvl.tags.map((tag, tIdx) => (
                      <span key={tIdx} className="inline-flex items-center gap-1.5">
                        {tIdx > 0 && (
                          <span className="w-1 h-1 rounded-full bg-stone-400" aria-hidden="true" />
                        )}
                        <span>{tag}</span>
                      </span>
                    ))}
                  </div>

                  {/* Subtle Progress Line */}
                  <div className="w-full max-w-sm pt-1 flex items-center gap-3">
                    <div className="flex-1 h-2 bg-[#E6E4DC] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-[width] duration-300 ${
                          isCompleted || isStudying ? 'bg-[#146C40]' : 'bg-transparent'
                        }`}
                        style={{ width: `${lvl.progressPercent}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-zinc-600 tabular-nums whitespace-nowrap">
                      {isCompleted
                        ? '100%'
                        : isStudying
                        ? `${lvl.progressPercent}%`
                        : 'Chưa bắt đầu'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right CTA */}
              <div className="shrink-0 self-end sm:self-center flex items-center gap-2.5">
                {isCompleted ? (
                  <>
                    <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#DCF2E6] border border-[#9BD2B4] text-[#0B4326]">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Hoàn thành</span>
                    </span>
                    <span className="w-9 h-9 rounded-xl border border-stone-300 flex items-center justify-center text-zinc-700 group-hover:text-[#146C40] group-hover:border-[#9BD2B4] group-hover:bg-[#DCF2E6]/60 transition-colors">
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </>
                ) : isStudying ? (
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DCF2E6] border border-[#9BD2B4] text-[#0B4326] group-hover:bg-[#146C40] group-hover:border-[#146C40] group-hover:text-white font-bold text-xs sm:text-sm transition-colors">
                    <span>Tiếp tục học</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#EFECE4] border border-stone-300 text-zinc-900 group-hover:bg-stone-200 font-semibold text-xs sm:text-sm transition-colors">
                    <span>Mở lộ trình</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
