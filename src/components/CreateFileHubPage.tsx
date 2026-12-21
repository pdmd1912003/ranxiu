import React, { useState, useEffect } from 'react';
import { ArrowLeft, FileText, ArrowRight } from 'lucide-react';
import { Lesson } from '../types';
import { YctLesson, YctLevelInfo } from '../yct/yctTypes';
import { StrokeWorksheetPage, TemplateMode } from './StrokeWorksheetPage';
import {
  VocabWorksheetPage,
  VocabTemplateMode,
  VocabPrintItem,
} from './VocabWorksheetPage';

export type CreateFileTemplateId =
  | 'hub'
  | 'stroke-order'
  | 'big-char'
  | 'vocab-practice'
  | 'vocab-check'
  | 'pinyin-write';

interface CreateFileHubPageProps {
  lessons?: Lesson[];
  portalMode?: 'hsk' | 'yct';
  yctLevels?: YctLevelInfo[];
  yctLessons?: YctLesson[];
  initialTemplate?: CreateFileTemplateId;
  controlledTemplate?: CreateFileTemplateId;
  onTemplateChange?: (tpl: CreateFileTemplateId) => void;
  initialChars?: string;
  initialVocabItems?: VocabPrintItem[];
  initialTitle?: string;
  onBack: () => void;
}

/**
 * Crisp miniature A4 preview thumbnails for each template card on the Tạo File hub.
 */
const StrokeOrderThumb: React.FC = () => (
  <div className="w-full h-full bg-white border border-black/15 rounded-md p-3 flex flex-col gap-2 text-left select-none shadow-xs">
    <div className="text-center font-black text-[9px] text-zinc-800">
      Luyện viết theo thứ tự nét
    </div>
    {[
      { char: '永', py: 'yǒng', hv: 'VĨNH', meaning: 'Mãi mãi' },
      { char: '学', py: 'xué', hv: 'HỌC', meaning: 'Học tập' },
      { char: '汉', py: 'hàn', hv: 'HÁN', meaning: 'Tiếng Hán' },
    ].map((row) => (
      <div key={row.char} className="space-y-0.5">
        <div className="flex items-center gap-1 text-[7px] text-zinc-500">
          <span className="font-black text-zinc-800">{row.hv}</span>
          <span>{row.py}</span>
          <span className="truncate">{row.meaning}</span>
        </div>
        <div className="grid grid-cols-8 border-t border-l border-zinc-300">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-square border-r border-b border-zinc-300 flex items-center justify-center font-hanzi text-[10px]"
            >
              {idx === 0 ? (
                <span className="text-zinc-900">{row.char}</span>
              ) : idx <= 3 ? (
                <span className="text-red-500/90 text-[9px]">{row.char}</span>
              ) : (
                <span className="text-zinc-300">{row.char}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);

const BigCharThumb: React.FC = () => (
  <div className="w-full h-full bg-white border border-black/15 rounded-md p-3 flex flex-col gap-2 text-left select-none shadow-xs">
    <div className="text-center font-black text-[9px] text-zinc-800">Ô chữ lớn</div>
    {[
      { char: '永', py: 'yǒng', hv: 'VĨNH' },
      { char: '学', py: 'xué', hv: 'HỌC' },
      { char: '字', py: 'zì', hv: 'TỰ' },
    ].map((row) => (
      <div key={row.char} className="flex border-t border-l border-zinc-300">
        <div className="w-9 h-9 border-r border-b border-zinc-300 flex items-center justify-center font-hanzi text-xl text-zinc-900 shrink-0">
          {row.char}
        </div>
        <div className="flex-1 flex flex-col">
          <div className="flex-1 border-r border-b border-zinc-300 px-1.5 flex items-center gap-1 text-[7px] text-zinc-600">
            <span className="font-bold text-zinc-900">{row.py}</span>
            <span className="font-black text-zinc-500">{row.hv}</span>
            <span className="ml-auto text-red-500 font-hanzi text-[8px]">{row.char}</span>
          </div>
          <div className="grid grid-cols-6 flex-1">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="border-r border-b border-zinc-300 flex items-center justify-center font-hanzi text-[9px] text-zinc-300"
              >
                {row.char}
              </div>
            ))}
          </div>
        </div>
      </div>
    ))}
  </div>
);

const VocabPracticeThumb: React.FC = () => (
  <div className="w-full h-full bg-white border border-black/15 rounded-md p-3 flex flex-col gap-2 text-left select-none shadow-xs">
    <div className="text-center font-black text-[9px] text-zinc-800">Luyện viết từ vựng</div>
    {[
      { w: '学习', py: ['xué', 'xí'], meaning: 'HỌC TẬP - Học tập', ex: '我在学习汉语。' },
      { w: '朋友', py: ['péng', 'yǒu'], meaning: 'BẰNG HỮU - Bạn bè', ex: '他是我的朋友。' },
      { w: '老师', py: ['lǎo', 'shī'], meaning: 'LÃO SƯ - Giáo viên', ex: '老师很忙。' },
    ].map((row) => (
      <div key={row.w} className="space-y-0.5">
        <div className="flex items-center justify-between text-[7px]">
          <span className="font-hanzi font-bold text-zinc-900">
            {row.w} <span className="font-sans text-zinc-500">({row.py.join(' ')})</span>
          </span>
          <span className="font-hanzi text-zinc-500">{row.ex}</span>
        </div>
        <div className="grid grid-cols-8 text-[6px] text-center text-zinc-400">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
            <span key={idx}>{idx < 4 ? row.py[idx % 2] : ''}</span>
          ))}
        </div>
        <div className="grid grid-cols-8 border-t border-l border-zinc-300">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
            <div
              key={idx}
              className="aspect-square border-r border-b border-zinc-300 flex items-center justify-center font-hanzi text-[9px] text-zinc-300"
            >
              {idx < 4 ? row.w[idx % 2] : ''}
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);

const VocabCheckThumb: React.FC = () => (
  <div className="w-full h-full bg-white border border-black/15 rounded-md p-3 flex flex-col gap-2 text-left select-none shadow-xs">
    <div className="text-center font-black text-[9px] text-zinc-800">
      Bảng tự kiểm tra từ vựng
    </div>
    <table className="w-full border-collapse text-[7px]">
      <thead>
        <tr className="bg-[#DCFCE7]">
          <th className="border border-zinc-300 px-1 py-0.5 text-left">STT</th>
          <th className="border border-zinc-300 px-1 py-0.5 text-left">Từ vựng</th>
          <th className="border border-zinc-300 px-1 py-0.5 text-left">Pinyin</th>
          <th className="border border-zinc-300 px-1 py-0.5 text-left">Nghĩa</th>
          <th className="border border-zinc-300 px-1 py-0.5 text-left">Viết lại</th>
        </tr>
      </thead>
      <tbody>
        {['学习', '朋友', '老师', '工作', '汉语', '中国'].map((w, i) => (
          <tr key={w}>
            <td className="border border-zinc-200 px-1 py-1 text-zinc-400">{i + 1}</td>
            <td className="border border-zinc-200 px-1 py-1 font-hanzi font-bold text-zinc-900">
              {w}
            </td>
            <td className="border border-zinc-200 px-1 py-1" />
            <td className="border border-zinc-200 px-1 py-1" />
            <td className="border border-zinc-200 px-1 py-1" />
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const PinyinWriteThumb: React.FC = () => (
  <div className="w-full h-full bg-white border border-black/15 rounded-md p-3 flex flex-col gap-3 text-left select-none shadow-xs">
    <div className="text-center font-black text-[9px] text-zinc-800">
      Nhìn pinyin viết chữ Hán
    </div>
    {[
      [
        ['xué', 'xí'],
        ['péng', 'yǒu'],
        ['lǎo', 'shī'],
      ],
      [
        ['gōng', 'zuò'],
        ['hàn', 'yǔ'],
        ['zhōng', 'guó'],
      ],
      [
        ['nǐ', 'hǎo'],
        ['xiè', 'xie'],
        ['zài', 'jiàn'],
      ],
    ].map((row, rIdx) => (
      <div key={rIdx} className="flex items-end justify-between gap-2">
        {row.map((pair, pIdx) => (
          <div key={pIdx} className="flex flex-col">
            <div className="grid grid-cols-2 text-[6.5px] font-bold text-zinc-700 text-center">
              <span>{pair[0]}</span>
              <span>{pair[1]}</span>
            </div>
            <div className="grid grid-cols-2 border-t border-l border-red-300">
              <div className="w-5 h-5 border-r border-b border-red-300" />
              <div className="w-5 h-5 border-r border-b border-red-300" />
            </div>
          </div>
        ))}
      </div>
    ))}
  </div>
);

export const CreateFileHubPage: React.FC<CreateFileHubPageProps> = ({
  lessons = [],
  portalMode = 'hsk',
  yctLevels = [],
  yctLessons = [],
  initialTemplate,
  controlledTemplate,
  onTemplateChange,
  initialChars,
  initialVocabItems,
  initialTitle,
  onBack,
}) => {
  const isYct = portalMode === 'yct';

  // If caller passed initialChars (e.g., clicking "In phiếu viết" inside a lesson), jump straight to stroke-order
  const resolvedInitial: CreateFileTemplateId =
    controlledTemplate ||
    initialTemplate ||
    (initialChars ? 'stroke-order' : initialVocabItems ? 'vocab-practice' : 'hub');

  const [internalTemplate, setInternalTemplate] = useState<CreateFileTemplateId>(resolvedInitial);
  const activeTemplate = controlledTemplate !== undefined ? controlledTemplate : internalTemplate;

  useEffect(() => {
    if (controlledTemplate !== undefined) return;
    if (initialTemplate) {
      setInternalTemplate(initialTemplate);
    } else if (initialChars) {
      setInternalTemplate('stroke-order');
    } else if (initialVocabItems) {
      setInternalTemplate('vocab-practice');
    } else {
      setInternalTemplate('hub');
    }
  }, [controlledTemplate, initialTemplate, initialChars, initialVocabItems]);

  const handleOpenTemplate = (tpl: CreateFileTemplateId) => {
    if (onTemplateChange) {
      onTemplateChange(tpl);
    } else {
      setInternalTemplate(tpl);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (activeTemplate === 'stroke-order' || activeTemplate === 'big-char') {
    return (
      <div className="tab-panel-fade">
        <StrokeWorksheetPage
          lessons={lessons}
          portalMode={portalMode}
          yctLevels={yctLevels}
          yctLessons={yctLessons}
          initialChars={initialChars}
          initialTitle={initialTitle}
          initialTemplateMode={activeTemplate as TemplateMode}
          backLabel="Thư viện mẫu Tạo File"
          onBack={() => handleOpenTemplate('hub')}
        />
      </div>
    );
  }

  if (
    activeTemplate === 'vocab-practice' ||
    activeTemplate === 'vocab-check' ||
    activeTemplate === 'pinyin-write'
  ) {
    return (
      <div className="tab-panel-fade">
        <VocabWorksheetPage
          lessons={lessons}
          portalMode={portalMode}
          yctLevels={yctLevels}
          yctLessons={yctLessons}
          initialTemplateMode={activeTemplate as VocabTemplateMode}
          initialItems={initialVocabItems}
          initialTitle={initialTitle}
          backLabel="Thư viện mẫu Tạo File"
          onBack={() => handleOpenTemplate('hub')}
        />
      </div>
    );
  }

  // HUB VIEW: Thư viện mẫu Tạo File
  const hanziTemplates: Array<{
    id: CreateFileTemplateId;
    title: string;
    desc: string;
    thumb: React.ReactNode;
    accent: string;
  }> = [
    {
      id: 'stroke-order',
      title: 'Luyện viết theo thứ tự nét',
      desc: 'Mỗi chữ: ô mẫu → từng bước thêm nét (nét mới tô đỏ) → hàng chữ mờ để tô.',
      thumb: <StrokeOrderThumb />,
      accent: 'bg-[#DCFCE7]',
    },
    {
      id: 'big-char',
      title: 'Ô chữ lớn',
      desc: 'Chữ mẫu ô lớn 2×2 bên trái, pinyin + nghĩa ở trên, các hàng chữ mờ để tô bên phải.',
      thumb: <BigCharThumb />,
      accent: 'bg-[#FEF08A]',
    },
  ];

  const vocabTemplates: Array<{
    id: CreateFileTemplateId;
    title: string;
    desc: string;
    thumb: React.ReactNode;
    accent: string;
  }> = [
    {
      id: 'vocab-practice',
      title: 'Luyện viết từ vựng',
      desc: 'Từ + pinyin + nghĩa + câu ví dụ, pinyin trên từng ô, hàng tô lặp từ theo lượt.',
      thumb: <VocabPracticeThumb />,
      accent: 'bg-[#FCE7F3]',
    },
    {
      id: 'vocab-check',
      title: 'Bảng tự kiểm tra từ vựng',
      desc: 'In sẵn từ — tự điền pinyin, nghĩa và viết lại chữ để kiểm tra ghi nhớ.',
      thumb: <VocabCheckThumb />,
      accent: 'bg-[#DCFCE7]',
    },
    {
      id: 'pinyin-write',
      title: 'Nhìn pinyin viết chữ Hán',
      desc: 'In pinyin trên các cụm ô trống, mỗi từ một cụm — tự viết lại chữ Hán (看拼音写汉字).',
      thumb: <PinyinWriteThumb />,
      accent: 'bg-[#FFE4E6]',
    },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto tab-panel-fade">
      {/* Header Banner */}
      <div className="bg-white border-[1.5px] border-zinc-900 rounded-xl p-5 sm:p-6 shadow-[2px_2px_0px_rgba(0,0,0,0.8)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-zinc-600 hover:text-black transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isYct ? 'Quay lại trang YCT' : 'Quay lại trang chủ'}</span>
          </button>

          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-lg border-[1.5px] border-zinc-900 flex items-center justify-center shadow-[1px_1px_0px_rgba(0,0,0,0.8)] shrink-0 ${
                isYct ? 'bg-[#FEF08A]' : 'bg-[#DCFCE7]'
              }`}
            >
              <FileText className="w-5 h-5 text-black" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-black tracking-tight">
                  {isYct ? 'Tạo File YCT' : 'Tạo File'}
                </h1>
                <span className="px-2 py-0.5 rounded-md bg-[#FCE7F3] border border-zinc-900 text-[11px] font-black text-black">
                  5 Mẫu In PDF A4
                </span>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-zinc-600 mt-0.5">
                生成练习本 — Tạo phiếu luyện viết chữ Hán theo thứ tự nét &amp; bộ phiếu học từ vựng sắc nét, in miễn phí ngay trên trình duyệt.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Category 1: Mẫu chữ Hán */}
      <section className="space-y-3.5">
        <div className="bg-zinc-900 text-white rounded-lg px-4 py-2 text-center text-sm font-black tracking-wide shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.3)]">
          Mẫu chữ Hán
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hanziTemplates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleOpenTemplate(tpl.id)}
              className="cute-card p-4 text-left flex flex-col gap-3.5 bg-white hover:bg-[#FFFDF7] cursor-pointer group"
            >
              <div className="w-full h-56 rounded-lg bg-[#FAF6EE] border border-black/15 p-3 overflow-hidden group-hover:border-black/40 transition-colors">
                {tpl.thumb}
              </div>

              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="text-base font-black text-black group-hover:text-emerald-800 transition-colors">
                    {tpl.title}
                  </h3>
                  <p className="text-xs font-medium text-zinc-600 leading-relaxed">
                    {tpl.desc}
                  </p>
                </div>
                <span
                  className={`p-2 rounded-lg border-[1.5px] border-zinc-900 ${tpl.accent} shrink-0 transition-transform group-hover:translate-x-0.5`}
                >
                  <ArrowRight className="w-4 h-4 text-black" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Category 2: Mẫu từ vựng */}
      <section className="space-y-3.5">
        <div className="bg-zinc-900 text-white rounded-lg px-4 py-2 text-center text-sm font-black tracking-wide shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.3)]">
          Mẫu từ vựng
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {vocabTemplates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleOpenTemplate(tpl.id)}
              className="cute-card p-4 text-left flex flex-col gap-3.5 bg-white hover:bg-[#FFFDF7] cursor-pointer group"
            >
              <div className="w-full h-56 rounded-lg bg-[#FAF6EE] border border-black/15 p-3 overflow-hidden group-hover:border-black/40 transition-colors">
                {tpl.thumb}
              </div>

              <div className="flex items-start justify-between gap-2.5 flex-1">
                <div className="space-y-1">
                  <h3 className="text-sm sm:text-base font-black text-black group-hover:text-emerald-800 transition-colors">
                    {tpl.title}
                  </h3>
                  <p className="text-xs font-medium text-zinc-600 leading-relaxed">
                    {tpl.desc}
                  </p>
                </div>
                <span
                  className={`p-2 rounded-lg border-[1.5px] border-zinc-900 ${tpl.accent} shrink-0 transition-transform group-hover:translate-x-0.5`}
                >
                  <ArrowRight className="w-4 h-4 text-black" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
