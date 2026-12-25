import React, { useState } from 'react';
import { Volume2, ArrowLeft, ArrowRight } from 'lucide-react';
import { CUTE_PINYIN_CARDS } from '../data/curriculumData';
import { playChineseAudio } from '../utils/speech';
import { HanziClickable } from './HanziClickable';

interface PinyinChartRoomProps {
  onBack: () => void;
  onGoToLesson: () => void;
  onShowStroke?: (char: string) => void;
}

export const PinyinChartRoom: React.FC<PinyinChartRoomProps> = ({
  onBack,
  onGoToLesson,
  onShowStroke,
}) => {
  const [activeCardId, setActiveCardId] = useState<string>('c-a');
  const [currentlyPlaying, setCurrentlyPlaying] = useState<string | null>(null);

  const handlePlaySound = (text: string, cardId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setActiveCardId(cardId);
    setCurrentlyPlaying(cardId);
    playChineseAudio(text, {
      rate: 0.85,
      onEnd: () => setCurrentlyPlaying(null),
      onError: () => setCurrentlyPlaying(null),
    });
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-stone-300">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 flex items-center justify-center text-zinc-800 transition-colors cursor-pointer shrink-0"
            aria-label="Quay lại"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-[-0.02em] text-zinc-950">
              Bảng Phát Âm Pinyin Cơ Bản
            </h1>
            <p className="text-xs sm:text-sm text-zinc-700 font-medium">
              Nhấn vào từng thẻ âm để nghe phát âm chuẩn và hướng dẫn khẩu hình
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onGoToLesson}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#146C40] hover:bg-[#0E5431] text-white font-bold text-xs sm:text-sm transition-colors shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <span>Vào bài học Pinyin</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Grid of Pinyin Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {CUTE_PINYIN_CARDS.map((card) => {
          const isSelected = activeCardId === card.id;
          const isPlaying = currentlyPlaying === card.id;

          return (
            <div
              key={card.id}
              onClick={() => handlePlaySound(card.audioText, card.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handlePlaySound(card.audioText, card.id);
                }
              }}
              className={`cursor-pointer rounded-2xl p-5 border transition-[border-color,background-color,box-shadow] duration-150 flex flex-col justify-between select-none ${
                isSelected
                  ? 'bg-[#DCF2E6] border-[#146C40] shadow-[0_10px_24px_-10px_rgba(20,108,64,0.22)]'
                  : 'bg-white border-stone-300/95 shadow-[0_3px_10px_-5px_rgba(17,19,21,0.08)] hover:border-stone-400 hover:shadow-md'
              }`}
            >
              {/* Top row */}
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={(e) => handlePlaySound(card.audioText, card.id, e)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#1B7A4B] text-white'
                      : 'bg-[#F7F7F4] text-zinc-600 hover:bg-[#EAF6EF] hover:text-[#115232]'
                  }`}
                >
                  <Volume2
                    className={`w-3.5 h-3.5 ${isPlaying ? 'animate-pulse' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Nghe</span>
                </button>
              </div>

              {/* Center Letter */}
              <div className="my-5 text-center">
                <div className="font-bold text-5xl sm:text-6xl tracking-[-0.03em] leading-none text-zinc-900">
                  {card.letter}
                </div>
              </div>

              {/* Bottom explanations */}
              <div className="space-y-1.5 text-center text-xs">
                <div className="font-semibold text-zinc-800">{card.pronounceGuide}</div>

                <div className="text-xs">
                  {(() => {
                    const parts = card.exampleZh.split(' ');
                    const pinyinPart = parts[0] || '';
                    const hanziPart = parts.slice(1).join(' ');
                    return (
                      <span className="text-[#115232] font-medium">
                        <span>{pinyinPart} </span>
                        {hanziPart && (
                          <HanziClickable
                            text={hanziPart}
                            onShowStroke={onShowStroke || (() => {})}
                            className="font-hanzi text-sm font-normal text-zinc-900"
                          />
                        )}
                      </span>
                    );
                  })()}
                  <span className="text-zinc-500"> — {card.exampleVi}</span>
                </div>

                <p className="text-[11px] leading-relaxed pt-1 text-zinc-500">
                  {card.mouthTip}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Bar */}
      <div className="pt-5 flex items-center justify-between border-t border-stone-200">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-stone-100 text-zinc-700 font-medium text-xs sm:text-sm rounded-xl border border-stone-200 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Quay lại</span>
        </button>

        <button
          type="button"
          onClick={onGoToLesson}
          className="inline-flex items-center gap-2 px-5 py-2 bg-[#1B7A4B] hover:bg-[#15633C] text-white font-semibold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer"
        >
          <span>Vào bài học Pinyin</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
