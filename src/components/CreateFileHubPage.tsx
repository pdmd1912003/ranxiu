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
    <div className="space-y-8 max-w-5xl mx-auto tab-panel-fade">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-stone-200">
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isYct ? 'Quay lại trang YCT' : 'Quay lại trang chủ'}</span>
          </button>

          <div className="flex items-center gap-3.5">
            <div
              className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
                isYct
                  ? 'bg-[#FEF6E6] border-[#F3D9A4] text-[#B45309]'
                  : 'bg-[#EAF6EF] border-[#C3E6D2] text-[#1B7A4B]'
              }`}
            >
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-bold text-zinc-900 tracking-[-0.02em]">
                  {isYct ? 'Tạo File YCT' : 'Tạo File Luyện Viết & Từ Vựng'}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-[#F1F0EA] text-zinc-600 text-xs font-medium">
                  5 mẫu A4
                </span>
              </div>
              <p className="text-sm text-zinc-500 mt-0.5">
                <span className="font-hanzi text-zinc-700 mr-1.5">生成练习本</span>
                Tạo phiếu tập viết theo thứ tự nét và phiếu kiểm tra từ vựng, xuất PDF in sắc nét ngay trên trình duyệt.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Category 1: Mẫu chữ Hán */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-900">Mẫu luyện viết chữ Hán</h2>
          <span className="text-xs text-zinc-400">2 mẫu</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hanziTemplates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleOpenTemplate(tpl.id)}
              className="group bg-white rounded-2xl border border-stone-200/90 p-4 text-left flex flex-col gap-4 shadow-[0_1px_2px_rgba(24,24,27,0.03)] hover:border-[#1B7A4B]/45 hover:shadow-[0_10px_24px_-12px_rgba(24,24,27,0.1)] transition-[border-color,box-shadow] cursor-pointer"
            >
              <div className="w-full h-56 rounded-xl bg-[#F7F7F4] border border-stone-200/70 p-3 overflow-hidden">
                {tpl.thumb}
              </div>

              <div className="flex items-start justify-between gap-3 px-1">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-zinc-900 group-hover:text-[#115232] transition-colors">
                    {tpl.title}
                  </h3>
                  <p className="text-xs text-zinc-500 leading-relaxed">{tpl.desc}</p>
                </div>
                <span className="w-8 h-8 rounded-lg bg-[#F7F7F4] group-hover:bg-[#EAF6EF] text-zinc-500 group-hover:text-[#1B7A4B] flex items-center justify-center shrink-0 transition-colors">
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Category 2: Mẫu từ vựng */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-900">Mẫu phiếu từ vựng</h2>
          <span className="text-xs text-zinc-400">3 mẫu</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {vocabTemplates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleOpenTemplate(tpl.id)}
              className="group bg-white rounded-2xl border border-stone-200/90 p-4 text-left flex flex-col gap-4 shadow-[0_1px_2px_rgba(24,24,27,0.03)] hover:border-[#1B7A4B]/45 hover:shadow-[0_10px_24px_-12px_rgba(24,24,27,0.1)] transition-[border-color,box-shadow] cursor-pointer"
            >
              <div className="w-full h-56 rounded-xl bg-[#F7F7F4] border border-stone-200/70 p-3 overflow-hidden">
                {tpl.thumb}
              </div>

              <div className="flex items-start justify-between gap-2.5 flex-1 px-1">
                <div className="space-y-1">
                  <h3 className="text-sm sm:text-base font-semibold text-zinc-900 group-hover:text-[#115232] transition-colors">
                    {tpl.title}
                  </h3>
                  <p className="text-xs text-zinc-500 leading-relaxed">{tpl.desc}</p>
                </div>
                <span className="w-8 h-8 rounded-lg bg-[#F7F7F4] group-hover:bg-[#EAF6EF] text-zinc-500 group-hover:text-[#1B7A4B] flex items-center justify-center shrink-0 transition-colors">
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
