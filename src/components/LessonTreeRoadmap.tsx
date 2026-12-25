import React, { useState } from 'react';
import {
  ArrowLeft,
  Clock,
  ChevronRight,
  PlusCircle,
  Users,
  ChevronDown,
  ChevronUp,
  Volume2,
  Brush,
} from 'lucide-react';
import { LevelInfo, Lesson, LevelId } from '../types';
import { NEW_HSK1_CHARACTERS } from '../data/curriculumData';
import { HanziClickable } from './HanziClickable';
import { playChineseAudio } from '../utils/speech';
import { LessonTabType } from './LessonDetailView';

interface LessonTreeRoadmapProps {
  levelInfo: LevelInfo;
  lessons: Lesson[];
  onBack: () => void;
  onSelectLesson: (lesson: Lesson, defaultTab?: LessonTabType) => void;
  onOpenTeacherModal: (levelId: LevelId) => void;
  onShowStroke?: (char: string) => void;
}

export const LessonTreeRoadmap: React.FC<LessonTreeRoadmapProps> = ({
  levelInfo,
  lessons,
  onBack,
  onSelectLesson,
  onOpenTeacherModal,
  onShowStroke,
}) => {
  const [showCharacters, setShowCharacters] = useState<boolean>(false);

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-12">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-stone-300">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 flex items-center justify-center text-zinc-800 transition-colors cursor-pointer shrink-0"
            aria-label="Quay lại danh sách cấp độ"
            title="Quay lại danh sách cấp độ"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-700">
              <span className="font-hanzi text-sm text-[#0B4326] bg-[#DCF2E6] border border-[#9BD2B4] px-2 py-0.5 rounded-md">
                <HanziClickable text={levelInfo.code} onShowStroke={onShowStroke || (() => {})} />
              </span>
              <span className="font-semibold tabular-nums">{lessons.length} bài học</span>
            </div>
            <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-[-0.02em] text-zinc-950">
              {levelInfo.title}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenTeacherModal(levelInfo.id)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#146C40] hover:bg-[#0E5431] text-white font-bold text-xs sm:text-sm rounded-xl transition-colors self-start sm:self-auto cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" aria-hidden="true" />
          <span>Thêm bài khóa &amp; audio</span>
        </button>
      </div>

      {/* HSK 1 & HSK 2 Textbook Characters Cast Banner */}
      {(levelInfo.id === 'hsk1' || levelInfo.id === 'hsk2') && (
        <div className="bg-white rounded-2xl border border-stone-200/90 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#1B7A4B]" aria-hidden="true" />
              <span>Nhân vật giáo trình ({levelInfo.title})</span>
            </h2>

            <button
              type="button"
              onClick={() => setShowCharacters(!showCharacters)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F7F7F4] hover:bg-stone-200/70 text-zinc-700 font-medium text-xs rounded-lg transition-colors self-start sm:self-auto shrink-0 cursor-pointer"
            >
              <span>{showCharacters ? 'Thu gọn' : 'Xem 11 nhân vật'}</span>
              {showCharacters ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {showCharacters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3 border-t border-stone-100">
              {NEW_HSK1_CHARACTERS.map((char) => (
                <div
                  key={char.id}
                  className="p-3 rounded-xl bg-[#F7F7F4] border border-stone-200/70 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <HanziClickable
                        text={char.nameZh}
                        onShowStroke={onShowStroke || (() => {})}
                        className="font-hanzi text-base font-normal text-zinc-900"
                      />
                      <span className="text-xs font-medium text-[#115232]">
                        {char.namePinyin}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-zinc-800 mt-0.5">{char.nameVi}</div>
                    <p className="text-xs text-zinc-500 mt-0.5 leading-snug">{char.role}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => playChineseAudio(char.nameZh)}
                    className="p-1.5 rounded-lg bg-white hover:bg-[#EAF6EF] text-zinc-600 hover:text-[#1B7A4B] border border-stone-200 shrink-0 transition-colors cursor-pointer"
                    aria-label={`Nghe tên ${char.nameVi}`}
                    title={`Nghe tên ${char.nameVi}`}
                  >
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Central Spine Tree */}
      <div className="relative my-6">
        <div
          aria-hidden="true"
          className="hidden md:block absolute left-1/2 top-4 bottom-4 -translate-x-1/2 w-[1.5px] bg-stone-300"
        />

        <div className="space-y-6">
          {lessons.map((lesson, index) => {
            const isLeft = index % 2 === 0;
            const nodeNumber = index + 1;

            return (
              <div key={lesson.id} className="relative flex flex-col md:flex-row items-center">
                <div className="w-full md:w-1/2 md:pr-9">
                  {isLeft ? (
                    <LessonNodeCard
                      lesson={lesson}
                      onSelectLesson={onSelectLesson}
                      onShowStroke={onShowStroke}
                    />
                  ) : (
                    <div className="hidden md:block" />
                  )}
                </div>

                {/* Center Node Number */}
                <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 z-10 w-8 h-8 rounded-full border border-[#9BD2B4] bg-[#DCF2E6] text-[#0B4326] font-bold text-xs tabular-nums items-center justify-center shadow-xs">
                  {nodeNumber}
                </div>

                <div className="w-full md:w-1/2 md:pl-9 mt-3 md:mt-0">
                  {!isLeft ? (
                    <LessonNodeCard
                      lesson={lesson}
                      onSelectLesson={onSelectLesson}
                      onShowStroke={onShowStroke}
                    />
                  ) : (
                    <div className="hidden md:block" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface LessonNodeCardProps {
  lesson: Lesson;
  onSelectLesson: (lesson: Lesson, defaultTab?: LessonTabType) => void;
  onShowStroke?: (char: string) => void;
}

const LessonNodeCard: React.FC<LessonNodeCardProps> = ({ lesson, onSelectLesson }) => {
  return (
    <div
      onClick={() => onSelectLesson(lesson, 'vocab-list')}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectLesson(lesson, 'vocab-list');
        }
      }}
      className="group bg-white rounded-2xl border border-stone-300/95 p-5 shadow-[0_4px_14px_-6px_rgba(17,19,21,0.09),0_1px_2px_rgba(17,19,21,0.05)] hover:border-[#146C40] hover:shadow-[0_12px_24px_-10px_rgba(20,108,64,0.16)] transition-[border-color,box-shadow] duration-200 cursor-pointer space-y-3"
    >
      {/* Top row: Bài & Duration */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2.5 py-0.5 rounded-md font-bold bg-[#DCF2E6] border border-[#9BD2B4]/80 text-[#0B4326] tabular-nums shrink-0">
            Bài {lesson.lessonNumber}
          </span>

          {lesson.titleZh && (
            <span className="font-hanzi text-sm text-zinc-700 truncate">
              {lesson.titleZh}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-zinc-600 font-medium shrink-0">
          <span className="flex items-center gap-1 tabular-nums">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{lesson.durationMinutes || 45} phút</span>
          </span>
          <ChevronRight
            className="w-4 h-4 text-zinc-500 group-hover:text-[#146C40] group-hover:translate-x-0.5 transition-[color,transform]"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Title */}
      <div className="space-y-0.5">
        <h3 className="text-base font-bold text-zinc-950 group-hover:text-[#0B4326] transition-colors">
          {lesson.titleVi}
        </h3>
        {lesson.titlePinyin && (
          <p className="text-xs font-semibold text-[#146C40]">{lesson.titlePinyin}</p>
        )}
      </div>

      {/* Clean Action Links */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        {lesson.pills.map((pill, pIdx) => (
          <button
            key={pIdx}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (pill.action === 'flashcard') {
                onSelectLesson(lesson, 'flashcards');
              } else if (pill.action === 'reading') {
                onSelectLesson(lesson, 'reading');
              } else if (pill.action === 'grammar') {
                onSelectLesson(lesson, 'grammar');
              } else if (pill.action === 'exercises') {
                onSelectLesson(lesson, 'exercises');
              } else if (pill.action === 'hanzi-writer') {
                onSelectLesson(lesson, 'hanzi-writer');
              } else {
                onSelectLesson(lesson, 'vocab-list');
              }
            }}
            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#EFECE4] hover:bg-[#DCF2E6] text-zinc-800 hover:text-[#0B4326] border border-stone-300/80 transition-colors cursor-pointer"
          >
            {pill.label}
          </button>
        ))}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectLesson(lesson, 'exercises');
          }}
          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#EFECE4] hover:bg-[#DCF2E6] text-zinc-800 hover:text-[#0B4326] border border-stone-300/80 transition-colors cursor-pointer"
        >
          Bài tập
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectLesson(lesson, 'hanzi-writer');
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#EFECE4] hover:bg-[#DCF2E6] text-zinc-800 hover:text-[#0B4326] border border-stone-300/80 transition-colors cursor-pointer"
        >
          <Brush className="w-3 h-3" aria-hidden="true" />
          <span>Tập viết</span>
        </button>
      </div>
    </div>
  );
};
