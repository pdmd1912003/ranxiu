import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Printer,
  BookOpen,
  Trash2,
  RotateCcw,
  Minus,
  Plus,
  X,
  Check,
  Loader2,
  FileText,
  Sparkles,
  HelpCircle,
  Copy,
  CheckCheck,
  PlusCircle,
} from 'lucide-react';
import { Lesson } from '../types';
import { LEVELS } from '../data/curriculumData';
import { YctLesson, YctLevelInfo } from '../yct/yctTypes';
import {
  HanziStrokeData,
  loadHanziStrokeData,
  getCachedStrokeData,
  buildCharMetadataIndex,
  buildYctCharMetadataIndex,
} from '../utils/hanziStrokeData';
import {
  GridType,
  GridColor,
  ScriptStyle,
  KhaiFontStyle,
  TraceStyle,
  GRID_COLOR_MAP,
  GRID_OPTIONS,
  TRACE_STYLE_OPTIONS,
  GridGuideSvg,
} from './StrokeWorksheetPage';

export type VocabTemplateMode = 'vocab-practice' | 'vocab-check' | 'pinyin-write';

export interface VocabPrintItem {
  id: string;
  word: string;
  pinyin: string;
  syllables: string[];
  hanViet: string;
  meaning: string;
  example?: string;
  exampleMeaning?: string;
}

interface VocabWorksheetSettings {
  templateMode: VocabTemplateMode;
  title: string;
  showHeader: boolean;
  gridType: GridType;
  gridColor: GridColor;
  columnsPerRow: number; // 6 - 16
  traceRows: number; // 0 - 6
  blankRows: number; // 0 - 6
  fadedWordRepeats: number; // 0 - 12 (for vocab-practice)
  scriptStyle: ScriptStyle;
  khaiFont: KhaiFontStyle;
  traceStyle: TraceStyle;
  opacityPercent: number; // 10 - 100
  fontSizePercent: number; // 50 - 95
  tableFontSizePx: number; // 12 - 28 (for vocab-check)
  showPinyin: boolean;
  showHanViet: boolean;
  showMeaning: boolean;
  showExample: boolean;
  showMeaningHintInPinyinWrite: boolean;
}

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const A4_PAD_X_MM = 12;
const A4_PAD_TOP_MM = 10;
const A4_PAD_BOTTOM_MM = 10;
const USABLE_WIDTH_MM = 210 - A4_PAD_X_MM * 2; // 186mm
const USABLE_HEIGHT_MM = 297 - A4_PAD_TOP_MM - A4_PAD_BOTTOM_MM; // 277mm

const DEFAULT_HSK_VOCAB_ITEMS: VocabPrintItem[] = [
  {
    id: 'default-1',
    word: '学习',
    pinyin: 'xué xí',
    syllables: ['xué', 'xí'],
    hanViet: 'HỌC TẬP',
    meaning: 'Học tập',
    example: '我在学习汉语。',
    exampleMeaning: 'Tôi đang học tiếng Trung.',
  },
  {
    id: 'default-2',
    word: '朋友',
    pinyin: 'péng yǒu',
    syllables: ['péng', 'yǒu'],
    hanViet: 'BẰNG HỮU',
    meaning: 'Bạn bè',
    example: '他是我的朋友。',
    exampleMeaning: 'Anh ấy là bạn của tôi.',
  },
  {
    id: 'default-3',
    word: '老师',
    pinyin: 'lǎo shī',
    syllables: ['lǎo', 'shī'],
    hanViet: 'LÃO SƯ',
    meaning: 'Giáo viên',
    example: '老师很忙。',
    exampleMeaning: 'Giáo viên rất bận.',
  },
  {
    id: 'default-4',
    word: '工作',
    pinyin: 'gōng zuò',
    syllables: ['gōng', 'zuò'],
    hanViet: 'CÔNG TÁC',
    meaning: 'Công việc',
    example: '他在找工作。',
    exampleMeaning: 'Anh ấy đang tìm việc.',
  },
];

const DEFAULT_YCT_VOCAB_ITEMS: VocabPrintItem[] = [
  {
    id: 'yct-def-1',
    word: '你好',
    pinyin: 'nǐ hǎo',
    syllables: ['nǐ', 'hǎo'],
    hanViet: 'NỄ HẢO',
    meaning: 'Xin chào',
    example: '老师好！你好！',
    exampleMeaning: 'Em chào cô ạ! Chào bạn!',
  },
  {
    id: 'yct-def-2',
    word: '老师',
    pinyin: 'lǎo shī',
    syllables: ['lǎo', 'shī'],
    hanViet: 'LÃO SƯ',
    meaning: 'Thầy giáo, cô giáo',
    example: '再见，老师！',
    exampleMeaning: 'Tạm biệt cô giáo ạ!',
  },
  {
    id: 'yct-def-3',
    word: '朋友',
    pinyin: 'péng yǒu',
    syllables: ['péng', 'yǒu'],
    hanViet: 'BẰNG HỮU',
    meaning: 'Bạn bè',
    example: '我是你的好朋友。',
    exampleMeaning: 'Mình là bạn tốt của cậu.',
  },
  {
    id: 'yct-def-4',
    word: '苹果',
    pinyin: 'píng guǒ',
    syllables: ['píng', 'guǒ'],
    hanViet: 'BÌNH QUẢ',
    meaning: 'Quả táo',
    example: '我喜欢吃苹果。',
    exampleMeaning: 'Mình thích ăn táo.',
  },
];

const SAMPLE_JSON_GUIDE = JSON.stringify(
  [
    {
      word: '你好',
      pinyin: 'nǐ hǎo',
      meaning: 'Xin chào',
      example: '你好，我是小明。',
      exampleMeaning: 'Xin chào, tôi là Tiểu Minh.',
    },
    {
      word: '学习',
      pinyin: 'xué xí',
      meaning: 'Học tập',
      example: '我在学习汉语。',
      exampleMeaning: 'Tôi đang học tiếng Trung.',
    },
  ],
  null,
  2
);

const AI_PROMPT_TEMPLATE = `Bạn là công cụ chuyển danh sách từ vựng tiếng Trung sang JSON cho trang Tạo File của Ranxiu.
Hãy trả về ĐÚNG mảng JSON (không thêm giải thích ngoài JSON) theo định dạng:
[
  {
    "word": "学习",
    "pinyin": "xué xí",
    "hanViet": "HỌC TẬP",
    "meaning": "Học tập",
    "example": "我在学习汉语。",
    "exampleMeaning": "Tôi đang học tiếng Trung."
  }
]
Lưu ý: tách các âm tiết pinyin bằng dấu cách để khớp đúng từng chữ Hán. Danh sách từ của tôi:
`;

function getDefaultSettings(
  mode: VocabTemplateMode,
  isYct: boolean
): VocabWorksheetSettings {
  return {
    templateMode: mode,
    title: '',
    showHeader: true,
    gridType: isYct ? 'mi' : 'tian',
    gridColor: mode === 'pinyin-write' ? 'red' : isYct ? 'green' : 'gray',
    columnsPerRow: isYct ? 10 : 12,
    traceRows: 1,
    blankRows: 0,
    fadedWordRepeats: 3,
    scriptStyle: 'khai',
    khaiFont: 'cnstroke',
    traceStyle: 'faded',
    opacityPercent: 30,
    fontSizePercent: 80,
    tableFontSizePx: 14,
    showPinyin: true,
    showHanViet: !isYct,
    showMeaning: true,
    showExample: true,
    showMeaningHintInPinyinWrite: false,
  };
}

/**
 * Split a pinyin string into syllable tokens aligned with the Chinese characters of `word`.
 * Falls back to looking up each character in `charMetaIndex` when pinyin is missing or glued together.
 */
function alignPinyinSyllables(
  word: string,
  rawPinyin: string,
  charMetaIndex: Record<string, { pinyin: string; hanViet: string; meaning: string }>
): string[] {
  const chars = word.match(/[\u4e00-\u9fff]/g) || [];
  if (chars.length === 0) return [];

  const cleaned = rawPinyin
    .replace(/[.,!?，。！？()（）]/g, ' ')
    .trim();
  const spaceTokens = cleaned ? cleaned.split(/\s+/).filter(Boolean) : [];
  if (spaceTokens.length === chars.length) {
    return spaceTokens;
  }

  // Try splitting glued pinyin using apostrophes or per-character dictionary lookup
  const perChar = chars.map((ch) => charMetaIndex[ch]?.pinyin || '');
  if (perChar.every(Boolean)) {
    return perChar;
  }

  if (spaceTokens.length === 1 && chars.length > 1) {
    // Attempt syllable segmentation using tone-marked vowels + standard finals
    const raw = spaceTokens[0];
    const matched = raw.match(
      /[bpmfdtnlgkhjqxrzcsyw]*[aāáǎàeēéěèiīíǐìoōóǒòuūúǔùüǖǘǚǜ]+(?:ng|n|r)?/gi
    );
    if (matched && matched.length === chars.length) {
      return matched;
    }
  }

  return chars.map((ch, idx) => spaceTokens[idx] || charMetaIndex[ch]?.pinyin || '');
}

/**
 * Render a traced/faded/hollow Hanzi character inside a practice box.
 */
const VocabCellGlyph: React.FC<{
  char: string;
  strokeData: HanziStrokeData | null;
  settings: VocabWorksheetSettings;
}> = ({ char, strokeData, settings }) => {
  const scale = settings.fontSizePercent / 100;
  const opacity = settings.opacityPercent / 100;
  const useVector =
    settings.scriptStyle === 'khai' &&
    Boolean(strokeData && strokeData.strokes.length > 0) &&
    (settings.khaiFont === 'cnstroke' || settings.traceStyle !== 'faded');

  if (useVector && strokeData) {
    const traceProps =
      settings.traceStyle === 'faded'
        ? { fill: '#18181b', stroke: 'none' }
        : settings.traceStyle === 'hollow'
        ? { fill: 'none', stroke: '#18181b', strokeWidth: 20, strokeLinejoin: 'round' as const }
        : settings.traceStyle === 'dashed'
        ? {
            fill: 'none',
            stroke: '#18181b',
            strokeWidth: 22,
            strokeDasharray: '42 26',
            strokeLinejoin: 'round' as const,
          }
        : {
            fill: 'none',
            stroke: '#18181b',
            strokeWidth: 13,
            strokeDasharray: '26 22',
            strokeLinejoin: 'round' as const,
          };

    return (
      <svg
        viewBox="0 0 1024 1024"
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{ opacity }}
      >
        <g transform={`translate(512, 512) scale(${scale}) translate(-512, -512)`}>
          <g transform="translate(0, 900) scale(1, -1)">
            {strokeData.strokes.map((d, i) => (
              <path key={i} d={d} {...traceProps} />
            ))}
          </g>
        </g>
      </svg>
    );
  }

  const fontFamily =
    settings.scriptStyle === 'hanh'
      ? "'Zhi Mang Xing', 'KaiTi', 'STKaiti', cursive"
      : "'KaiTi', 'STKaiti', 'Kaiti SC', 'LXGW WenKai Screen', serif";
  const fontSize = Math.round(820 * scale);
  const textProps =
    settings.traceStyle === 'faded'
      ? { fill: '#18181b', stroke: 'none' }
      : settings.traceStyle === 'hollow'
      ? { fill: 'none', stroke: '#18181b', strokeWidth: 16 }
      : settings.traceStyle === 'dashed'
      ? { fill: 'none', stroke: '#18181b', strokeWidth: 18, strokeDasharray: '38 24' }
      : { fill: 'none', stroke: '#18181b', strokeWidth: 11, strokeDasharray: '24 20' };

  return (
    <svg
      viewBox="0 0 1024 1024"
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ opacity }}
    >
      <text
        x="512"
        y="540"
        textAnchor="middle"
        dominantBaseline="central"
        {...textProps}
        style={{ fontFamily, fontSize: `${fontSize}px`, fontWeight: 400 }}
      >
        {char}
      </text>
    </svg>
  );
};

interface VocabWorksheetPageProps {
  lessons?: Lesson[];
  portalMode?: 'hsk' | 'yct';
  yctLevels?: YctLevelInfo[];
  yctLessons?: YctLesson[];
  initialTemplateMode?: VocabTemplateMode;
  initialItems?: VocabPrintItem[];
  initialTitle?: string;
  backLabel?: string;
  onBack: () => void;
}

export const VocabWorksheetPage: React.FC<VocabWorksheetPageProps> = ({
  lessons = [],
  portalMode = 'hsk',
  yctLevels = [],
  yctLessons = [],
  initialTemplateMode = 'vocab-practice',
  initialItems,
  initialTitle,
  backLabel = 'Thư viện mẫu',
  onBack,
}) => {
  const isYct = portalMode === 'yct';

  const [items, setItems] = useState<VocabPrintItem[]>(
    () => initialItems && initialItems.length > 0
      ? initialItems
      : isYct
      ? DEFAULT_YCT_VOCAB_ITEMS
      : DEFAULT_HSK_VOCAB_ITEMS
  );
  const [settings, setSettings] = useState<VocabWorksheetSettings>(() => ({
    ...getDefaultSettings(initialTemplateMode, isYct),
    title: initialTitle || '',
  }));

  const [bulkInput, setBulkInput] = useState<string>('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState<boolean>(false);
  const [copiedKind, setCopiedKind] = useState<'json' | 'prompt' | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState<boolean>(false);
  const [pickerLevelId, setPickerLevelId] = useState<string>(isYct ? 'yct1' : 'hsk1');
  const [pickerSelectedWords, setPickerSelectedWords] = useState<VocabPrintItem[]>([]);

  const [strokeMap, setStrokeMap] = useState<Record<string, HanziStrokeData | null>>({});
  const [loadingCount, setLoadingCount] = useState<number>(0);

  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const [previewScale, setPreviewScale] = useState<number>(1);

  // Sync if initialTemplateMode changes from hub
  useEffect(() => {
    setSettings((prev) => ({
      ...prev,
      templateMode: initialTemplateMode,
      gridColor:
        initialTemplateMode === 'pinyin-write'
          ? 'red'
          : prev.templateMode === 'pinyin-write'
          ? isYct
            ? 'green'
            : 'gray'
          : prev.gridColor,
    }));
  }, [initialTemplateMode, isYct]);

  // Measure preview container width to scale A4 pages cleanly
  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;
    const updateScale = () => {
      const available = Math.max(260, el.clientWidth - 24);
      setPreviewScale(Math.min(1, available / A4_WIDTH_PX));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build lookup dictionary from Ranxiu curriculum
  const autoMetaIndex = useMemo(
    () => (isYct ? buildYctCharMetadataIndex(yctLessons) : buildCharMetadataIndex(lessons)),
    [isYct, yctLessons, lessons]
  );

  // Build exact word lookup from curriculum for auto-filling manual input
  const curriculumWordMap = useMemo(() => {
    const map = new Map<string, VocabPrintItem>();
    if (isYct) {
      for (const les of yctLessons) {
        for (const v of les.vocabItems || []) {
          const clean = v.hanzi
            .replace(/[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭]/g, '')
            .replace(/\([^)]*\)/g, '')
            .replace(/（[^）]*）/g, '')
            .trim();
          if (!clean || map.has(clean)) continue;
          const syllables = alignPinyinSyllables(clean, v.pinyin, autoMetaIndex);
          const chars = clean.match(/[\u4e00-\u9fff]/g) || [];
          const hv = chars
            .map((ch) => autoMetaIndex[ch]?.hanViet || '')
            .filter(Boolean)
            .join(' ')
            .toUpperCase();
          map.set(clean, {
            id: `yct-${v.id}`,
            word: clean,
            pinyin: syllables.join(' ') || v.pinyin,
            syllables,
            hanViet: hv,
            meaning: v.meaning,
            example: v.exampleHanzi,
            exampleMeaning: v.exampleMeaning,
          });
        }
      }
    } else {
      for (const les of lessons) {
        for (const fc of les.flashcards || []) {
          const clean = fc.hanzi.replace(/\([^)]*\)/g, '').replace(/（[^）]*）/g, '').trim();
          if (!clean || map.has(clean)) continue;
          const syllables = alignPinyinSyllables(clean, fc.pinyin, autoMetaIndex);
          map.set(clean, {
            id: `hsk-${fc.id}`,
            word: clean,
            pinyin: syllables.join(' ') || fc.pinyin,
            syllables,
            hanViet: (fc.hanViet || '').toUpperCase(),
            meaning: fc.meaning,
            example: fc.exampleSentence?.hanzi,
            exampleMeaning: fc.exampleSentence?.meaning,
          });
        }
      }
    }
    return map;
  }, [isYct, yctLessons, lessons, autoMetaIndex]);

  // Unique characters across all current items (needed for vector stroke rendering in vocab-practice)
  const uniqueChars = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      const chars = item.word.match(/[\u4e00-\u9fff]/g) || [];
      for (const ch of chars) set.add(ch);
    }
    return Array.from(set);
  }, [items]);

  // Fetch Hanzi stroke vectors when in vocab-practice mode
  useEffect(() => {
    if (settings.templateMode !== 'vocab-practice') return;
    let cancelled = false;
    const toFetch = uniqueChars.filter((ch) => getCachedStrokeData(ch) === undefined);

    const immediate: Record<string, HanziStrokeData | null> = {};
    let hasImmediate = false;
    for (const ch of uniqueChars) {
      const cached = getCachedStrokeData(ch);
      if (cached !== undefined && strokeMap[ch] === undefined) {
        immediate[ch] = cached;
        hasImmediate = true;
      }
    }
    if (hasImmediate) {
      setStrokeMap((prev) => ({ ...prev, ...immediate }));
    }
    if (toFetch.length === 0) return;

    setLoadingCount((c) => c + toFetch.length);
    Promise.all(
      toFetch.map(async (ch) => [ch, await loadHanziStrokeData(ch)] as const)
    ).then((entries) => {
      if (cancelled) return;
      setStrokeMap((prev) => {
        const next = { ...prev };
        for (const [ch, data] of entries) next[ch] = data;
        return next;
      });
      setLoadingCount((c) => Math.max(0, c - toFetch.length));
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uniqueChars, settings.templateMode]);

  // Helper: build a normalized VocabPrintItem from raw word/fields
  const buildVocabItem = (
    rawWord: string,
    overrides?: Partial<Omit<VocabPrintItem, 'id' | 'word' | 'syllables'>>
  ): VocabPrintItem => {
    const word = rawWord.replace(/\([^)]*\)/g, '').replace(/（[^）]*）/g, '').trim();
    const known = curriculumWordMap.get(word);
    const chars = word.match(/[\u4e00-\u9fff]/g) || [];
    const fallbackHv = chars
      .map((ch) => autoMetaIndex[ch]?.hanViet || '')
      .filter(Boolean)
      .join(' ')
      .toUpperCase();
    const rawPinyin = overrides?.pinyin?.trim() || known?.pinyin || '';
    const syllables = alignPinyinSyllables(word, rawPinyin, autoMetaIndex);
    const displayPinyin = rawPinyin || syllables.join(' ');
    const meaning =
      overrides?.meaning?.trim() ||
      known?.meaning ||
      (chars.length === 1 ? autoMetaIndex[chars[0]]?.meaning || '' : '');

    return {
      id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      word,
      pinyin: displayPinyin,
      syllables,
      hanViet: (overrides?.hanViet?.trim() || known?.hanViet || fallbackHv).toUpperCase(),
      meaning,
      example: overrides?.example?.trim() || known?.example || '',
      exampleMeaning: overrides?.exampleMeaning?.trim() || known?.exampleMeaning || '',
    };
  };

  // Parse bulk text (lines or JSON) and add to active word list
  const handleImportBulk = () => {
    const raw = bulkInput.trim();
    if (!raw) return;

    const added: VocabPrintItem[] = [];

    // 1. Try JSON array first
    if (raw.startsWith('[') || raw.startsWith('{')) {
      try {
        const parsed = JSON.parse(raw);
        const arr = Array.isArray(parsed) ? parsed : [parsed];
        for (const entry of arr) {
          const w = String(entry.word || entry.hanzi || '').trim();
          if (!w) continue;
          added.push(
            buildVocabItem(w, {
              pinyin: entry.pinyin ? String(entry.pinyin) : undefined,
              hanViet: entry.hanViet ? String(entry.hanViet) : undefined,
              meaning: entry.meaning ? String(entry.meaning) : undefined,
              example: entry.example ? String(entry.example) : undefined,
              exampleMeaning: entry.exampleMeaning ? String(entry.exampleMeaning) : undefined,
            })
          );
        }
      } catch {
        setImportFeedback('JSON chưa đúng định dạng — kiểm tra dấu ngoặc kép hoặc bấm Hướng dẫn nhập.');
        return;
      }
    } else {
      // 2. Line-by-line format: "你好 - xin chào" or "你好 | nǐ hǎo | xin chào | example | exampleMeaning"
      const lines = raw
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      for (const line of lines) {
        if (line.includes('|')) {
          const parts = line.split('|').map((p) => p.trim());
          if (parts[0]) {
            added.push(
              buildVocabItem(parts[0], {
                pinyin: parts[1] || undefined,
                meaning: parts[2] || undefined,
                example: parts[3] || undefined,
                exampleMeaning: parts[4] || undefined,
              })
            );
          }
        } else if (line.includes('-')) {
          const idx = line.indexOf('-');
          const left = line.slice(0, idx).trim();
          const right = line.slice(idx + 1).trim();
          if (left) {
            added.push(buildVocabItem(left, { meaning: right || undefined }));
          }
        } else {
          // Could also be space/comma-separated words if no dash
          const tokens = line.split(/[,，、;\s]+/).filter(Boolean);
          for (const tk of tokens) {
            added.push(buildVocabItem(tk));
          }
        }
      }
    }

    if (added.length === 0) {
      setImportFeedback('Không tìm thấy từ vựng hợp lệ để nhập.');
      return;
    }

    setItems((prev) => {
      const existingWords = new Set(prev.map((p) => p.word));
      const fresh = added.filter((a) => !existingWords.has(a.word));
      return [...prev, ...fresh];
    });
    setBulkInput('');
    setImportFeedback(`Đã thêm ${added.length} từ vào danh sách bản in!`);
    window.setTimeout(() => setImportFeedback(null), 3000);
  };

  const handleUpdateItemField = (
    id: string,
    field: 'meaning' | 'pinyin' | 'hanViet' | 'example' | 'exampleMeaning',
    value: string
  ) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        if (field === 'pinyin') {
          return {
            ...it,
            pinyin: value,
            syllables: alignPinyinSyllables(it.word, value, autoMetaIndex),
          };
        }
        return { ...it, [field]: value };
      })
    );
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleSwitchTemplateMode = (mode: VocabTemplateMode) => {
    setSettings((prev) => ({
      ...prev,
      templateMode: mode,
      gridColor:
        mode === 'pinyin-write'
          ? 'red'
          : prev.templateMode === 'pinyin-write'
          ? isYct
            ? 'green'
            : 'gray'
          : prev.gridColor,
    }));
  };

  const handleResetDefaults = () => {
    setSettings(getDefaultSettings(settings.templateMode, isYct));
  };

  const handleCopyText = (kind: 'json' | 'prompt', text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKind(kind);
    window.setTimeout(() => setCopiedKind(null), 2000);
  };

  // Curriculum Picker Levels (HSK 1–6 or YCT 1–6)
  const pickerLevels = useMemo(() => {
    if (isYct) {
      return yctLevels.map((lvl) => {
        const lvlLessons = yctLessons
          .filter((l) => l.levelId === lvl.id)
          .sort((a, b) => a.lessonNumber - b.lessonNumber);
        const lessonGroups = lvlLessons
          .map((les) => {
            const words: VocabPrintItem[] = [];
            const seen = new Set<string>();
            for (const v of les.vocabItems || []) {
              const clean = v.hanzi
                .replace(/[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭]/g, '')
                .replace(/\([^)]*\)/g, '')
                .replace(/（[^）]*）/g, '')
                .trim();
              if (!clean || seen.has(clean)) continue;
              seen.add(clean);
              words.push(
                curriculumWordMap.get(clean) ||
                  buildVocabItem(clean, {
                    pinyin: v.pinyin,
                    meaning: v.meaning,
                    example: v.exampleHanzi,
                    exampleMeaning: v.exampleMeaning,
                  })
              );
            }
            return {
              id: les.id,
              title: `${les.themeEmoji} Bài ${les.lessonNumber}: ${les.titleZh} (${les.titleVi})`,
              words,
            };
          })
          .filter((g) => g.words.length > 0);
        const totalWords = lessonGroups.reduce((s, g) => s + g.words.length, 0);
        return { level: { id: lvl.id, title: lvl.title }, lessonGroups, totalWords };
      });
    }

    return LEVELS.filter((lvl) => lvl.id !== 'pinyin').map((lvl) => {
      const lvlLessons = lessons
        .filter((l) => l.levelId === lvl.id)
        .sort((a, b) => a.lessonNumber - b.lessonNumber);
      const lessonGroups = lvlLessons
        .map((les) => {
          const words: VocabPrintItem[] = [];
          const seen = new Set<string>();
          for (const fc of les.flashcards || []) {
            const clean = fc.hanzi.replace(/\([^)]*\)/g, '').replace(/（[^）]*）/g, '').trim();
            if (!clean || seen.has(clean)) continue;
            seen.add(clean);
            words.push(
              curriculumWordMap.get(clean) ||
                buildVocabItem(clean, {
                  pinyin: fc.pinyin,
                  hanViet: fc.hanViet,
                  meaning: fc.meaning,
                  example: fc.exampleSentence?.hanzi,
                  exampleMeaning: fc.exampleSentence?.meaning,
                })
            );
          }
          return {
            id: les.id,
            title: les.titleVi,
            words,
          };
        })
        .filter((g) => g.words.length > 0);
      const totalWords = lessonGroups.reduce((s, g) => s + g.words.length, 0);
      return { level: { id: lvl.id, title: lvl.title }, lessonGroups, totalWords };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isYct, yctLevels, yctLessons, lessons, curriculumWordMap]);

  const activePickerLevelData = useMemo(
    () => pickerLevels.find((p) => p.level.id === pickerLevelId) || pickerLevels[0],
    [pickerLevels, pickerLevelId]
  );

  const openCurriculumPicker = () => {
    setPickerSelectedWords([...items]);
    const firstWithWords = pickerLevels.find((p) => p.totalWords > 0);
    if (firstWithWords) setPickerLevelId(firstWithWords.level.id);
    setIsPickerOpen(true);
  };

  const togglePickerWord = (w: VocabPrintItem) => {
    setPickerSelectedWords((prev) =>
      prev.some((p) => p.word === w.word)
        ? prev.filter((p) => p.word !== w.word)
        : [...prev, w]
    );
  };

  const togglePickerLessonWords = (words: VocabPrintItem[]) => {
    const allSelected = words.every((w) => pickerSelectedWords.some((p) => p.word === w.word));
    if (allSelected) {
      const set = new Set(words.map((w) => w.word));
      setPickerSelectedWords((prev) => prev.filter((p) => !set.has(p.word)));
    } else {
      setPickerSelectedWords((prev) => {
        const next = [...prev];
        for (const w of words) {
          if (!next.some((p) => p.word === w.word)) next.push(w);
        }
        return next;
      });
    }
  };

  const applyPickerWords = () => {
    setItems(pickerSelectedWords);
    setIsPickerOpen(false);
  };

  // =========================================================================
  // PAGINATION FOR EACH OF THE 3 VOCABULARY TEMPLATES
  // =========================================================================

  // 1. Template A: Luyện viết từ vựng (vocab-practice)
  interface VocabPracticeBlock {
    item: VocabPrintItem;
    rows: Array<Array<{ char: string | null; pinyin: string | null }>>;
    cellSizeMm: number;
    heightMm: number;
  }

  const vocabPracticePages = useMemo<VocabPracticeBlock[][]>(() => {
    if (settings.templateMode !== 'vocab-practice') return [[]];
    const cols = settings.columnsPerRow;
    const cellSizeMm = USABLE_WIDTH_MM / cols;
    const pinyinRowMm = settings.showPinyin ? 4.2 : 0;
    const infoBarHeightMm = 11.5;
    const blockGapMm = 4.5;

    const blocks: VocabPracticeBlock[] = items.map((item) => {
      const chars = item.word.match(/[\u4e00-\u9fff]/g) || Array.from(item.word);
      const wordLen = Math.max(1, chars.length);

      const rows: Array<Array<{ char: string | null; pinyin: string | null }>> = [];
      const totalTraceRows = Math.max(0, settings.traceRows);
      const totalBlankRows = Math.max(0, settings.blankRows);

      // Build trace rows: repeat word `fadedWordRepeats` times across cells, rest blank
      for (let r = 0; r < totalTraceRows; r++) {
        const row: Array<{ char: string | null; pinyin: string | null }> = [];
        const maxTraceCells = Math.min(cols, settings.fadedWordRepeats * wordLen);
        for (let c = 0; c < cols; c++) {
          if (c < maxTraceCells) {
            const charIdx = c % wordLen;
            row.push({
              char: chars[charIdx] || null,
              pinyin: item.syllables[charIdx] || null,
            });
          } else {
            row.push({ char: null, pinyin: null });
          }
        }
        rows.push(row);
      }

      // Extra blank rows
      for (let r = 0; r < totalBlankRows; r++) {
        rows.push(Array.from({ length: cols }, () => ({ char: null, pinyin: null })));
      }

      if (rows.length === 0) {
        rows.push(Array.from({ length: cols }, () => ({ char: null, pinyin: null })));
      }

      const rowHeightMm = cellSizeMm + pinyinRowMm;
      return {
        item,
        rows,
        cellSizeMm,
        heightMm: infoBarHeightMm + rows.length * rowHeightMm,
      };
    });

    if (blocks.length === 0) return [[]];
    const footerHeightMm = 7;
    const headerHeightMm = settings.showHeader ? 16 : 0;
    const maxHeight = USABLE_HEIGHT_MM - footerHeightMm;

    const resultPages: VocabPracticeBlock[][] = [];
    let currentPage: VocabPracticeBlock[] = [];
    let currentHeight = headerHeightMm;

    for (const block of blocks) {
      const needed = currentPage.length > 0 ? blockGapMm + block.heightMm : block.heightMm;
      if (currentPage.length > 0 && currentHeight + needed > maxHeight) {
        resultPages.push(currentPage);
        currentPage = [block];
        currentHeight = block.heightMm;
      } else {
        currentPage.push(block);
        currentHeight += needed;
      }
    }
    if (currentPage.length > 0) resultPages.push(currentPage);
    return resultPages;
  }, [items, settings]);

  // 2. Template B: Bảng tự kiểm tra từ vựng (vocab-check)
  const vocabCheckPages = useMemo<Array<Array<{ index: number; item: VocabPrintItem }>>>(() => {
    if (settings.templateMode !== 'vocab-check') return [[]];
    if (items.length === 0) return [[]];

    const footerHeightMm = 7;
    const headerHeightMm = settings.showHeader ? 16 : 0;
    const tableHeaderMm = 9;
    const rowHeightMm = Math.max(8.5, settings.tableFontSizePx * 0.68);
    const maxHeight = USABLE_HEIGHT_MM - footerHeightMm;

    const pagesArr: Array<Array<{ index: number; item: VocabPrintItem }>> = [];
    let current: Array<{ index: number; item: VocabPrintItem }> = [];
    let usedMm = headerHeightMm + tableHeaderMm;

    items.forEach((item, idx) => {
      if (current.length > 0 && usedMm + rowHeightMm > maxHeight) {
        pagesArr.push(current);
        current = [{ index: idx + 1, item }];
        usedMm = tableHeaderMm + rowHeightMm;
      } else {
        current.push({ index: idx + 1, item });
        usedMm += rowHeightMm;
      }
    });
    if (current.length > 0) pagesArr.push(current);
    return pagesArr;
  }, [items, settings]);

  // 3. Template C: Nhìn pinyin viết chữ Hán (pinyin-write)
  interface PinyinCluster {
    id: string;
    word: string;
    meaning: string;
    syllables: string[];
  }
  interface PinyinLine {
    clusters: PinyinCluster[];
    isBlankRow?: boolean;
  }

  const pinyinWritePages = useMemo<PinyinLine[][]>(() => {
    if (settings.templateMode !== 'pinyin-write') return [[]];
    if (items.length === 0) return [[]];

    const cols = settings.columnsPerRow;
    const lines: PinyinLine[] = [];
    let currentClusters: PinyinCluster[] = [];
    let usedCols = 0;

    for (const item of items) {
      const chars = item.word.match(/[\u4e00-\u9fff]/g) || Array.from(item.word);
      const len = Math.max(1, chars.length);
      const syllables = chars.map((ch, i) => item.syllables[i] || autoMetaIndex[ch]?.pinyin || '');
      const cluster: PinyinCluster = {
        id: item.id,
        word: item.word,
        meaning: item.meaning,
        syllables,
      };

      const gapSlots = currentClusters.length > 0 ? 1 : 0;
      if (currentClusters.length > 0 && usedCols + gapSlots + len > cols) {
        lines.push({ clusters: currentClusters });
        for (let b = 0; b < settings.blankRows; b++) {
          lines.push({ clusters: [], isBlankRow: true });
        }
        currentClusters = [cluster];
        usedCols = len;
      } else {
        currentClusters.push(cluster);
        usedCols += gapSlots + len;
      }
    }
    if (currentClusters.length > 0) {
      lines.push({ clusters: currentClusters });
      for (let b = 0; b < settings.blankRows; b++) {
        lines.push({ clusters: [], isBlankRow: true });
      }
    }

    const cellSizeMm = USABLE_WIDTH_MM / cols;
    const lineHeightMm =
      cellSizeMm + 5.5 + (settings.showMeaningHintInPinyinWrite ? 4.2 : 0) + 4.5;
    const footerHeightMm = 7;
    const headerHeightMm = settings.showHeader ? 16 : 0;
    const maxHeight = USABLE_HEIGHT_MM - footerHeightMm;

    const resultPages: PinyinLine[][] = [];
    let pageLines: PinyinLine[] = [];
    let currentHeight = headerHeightMm;

    for (const line of lines) {
      if (pageLines.length > 0 && currentHeight + lineHeightMm > maxHeight) {
        resultPages.push(pageLines);
        pageLines = [line];
        currentHeight = lineHeightMm;
      } else {
        pageLines.push(line);
        currentHeight += lineHeightMm;
      }
    }
    if (pageLines.length > 0) resultPages.push(pageLines);
    return resultPages;
  }, [items, settings, autoMetaIndex]);

  const totalPages =
    settings.templateMode === 'vocab-practice'
      ? vocabPracticePages.length
      : settings.templateMode === 'vocab-check'
      ? vocabCheckPages.length
      : pinyinWritePages.length;

  const colorTheme = GRID_COLOR_MAP[settings.gridColor];

  const defaultTitleByMode: Record<VocabTemplateMode, string> = {
    'vocab-practice': isYct ? 'Phiếu luyện viết từ vựng YCT' : 'Luyện viết từ vựng',
    'vocab-check': isYct ? 'Bảng tự kiểm tra từ vựng YCT' : 'Bảng tự kiểm tra từ vựng',
    'pinyin-write': isYct ? 'Nhìn pinyin viết chữ Hán (YCT)' : 'Nhìn pinyin viết chữ Hán',
  };

  const subtitleByMode: Record<VocabTemplateMode, string> = {
    'vocab-practice':
      'Từ + pinyin + nghĩa + câu ví dụ, pinyin trên từng ô, hàng tô theo lượt.',
    'vocab-check':
      'In sẵn từ — tự điền pinyin, nghĩa và viết lại chữ để kiểm tra.',
    'pinyin-write':
      'In pinyin trên các cụm ô trống, mỗi từ một cụm — tự viết lại chữ Hán để kiểm tra trí nhớ.',
  };

  const effectiveTitle = settings.title.trim() || defaultTitleByMode[settings.templateMode];

  // Shared A4 Page Shell Renderer
  const renderA4Page = (pageIdx: number, content: React.ReactNode) => (
    <div
      key={pageIdx}
      className="stroke-page-scaler relative"
      style={{
        width: `${A4_WIDTH_PX * previewScale}px`,
        height: `${A4_HEIGHT_PX * previewScale}px`,
      }}
    >
      <div
        className="stroke-a4-page bg-white relative overflow-hidden border border-black/20 shadow-[0_8px_28px_rgba(0,0,0,0.12)]"
        style={{
          width: `${A4_WIDTH_PX}px`,
          height: `${A4_HEIGHT_PX}px`,
          transform: `scale(${previewScale})`,
          transformOrigin: 'top left',
          padding: `${A4_PAD_TOP_MM}mm ${A4_PAD_X_MM}mm ${A4_PAD_BOTTOM_MM}mm ${A4_PAD_X_MM}mm`,
          boxSizing: 'border-box',
        }}
      >
        {/* Subtle Ranxiu Monochrome Logo + Text Watermark */}
        <div
          className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="inline-flex items-center gap-4"
            style={{
              opacity: 0.055,
              transform: 'rotate(-24deg)',
            }}
          >
            <img
              src="/ranxiu-logo.png"
              alt=""
              className="object-contain shrink-0"
              style={{
                width: '104px',
                height: '104px',
                filter: 'grayscale(100%) brightness(0.3) contrast(1.4)',
              }}
              draggable={false}
            />
            <span
              className="font-black tracking-[0.12em] uppercase text-zinc-900 leading-none whitespace-nowrap"
              style={{ fontSize: '82px' }}
            >
              {isYct ? 'RANXIU YCT' : 'RANXIU'}
            </span>
          </div>
        </div>

        {/* Page 1 Worksheet Header */}
        {pageIdx === 0 && settings.showHeader && (
          <div className="relative z-10 text-center" style={{ marginBottom: '4mm' }}>
            <h2 className="font-black text-zinc-900 leading-tight" style={{ fontSize: '17px' }}>
              {effectiveTitle}
            </h2>
            <div
              className="flex items-center justify-end gap-6 text-zinc-700 font-semibold mt-1.5"
              style={{ fontSize: '11px' }}
            >
              {isYct ? (
                <>
                  <span>Họ tên bé: ______________________</span>
                  <span>Lớp: ____________</span>
                  <span>Ngày: ______________</span>
                </>
              ) : (
                <>
                  <span>Họ tên: __________________________</span>
                  <span>Ngày: ________________</span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Main Page Content */}
        <div className="relative z-10">{content}</div>

        {/* A4 Footer */}
        <div
          className="absolute left-0 right-0 flex items-center justify-between text-zinc-400 font-medium"
          style={{
            bottom: '5.5mm',
            paddingLeft: `${A4_PAD_X_MM}mm`,
            paddingRight: `${A4_PAD_X_MM}mm`,
            fontSize: '9.5px',
          }}
        >
          <span>
            {isYct
              ? `Ranxiu YCT · ${defaultTitleByMode[settings.templateMode]}`
              : `Ranxiu · ${defaultTitleByMode[settings.templateMode]}`}
          </span>
          <span>
            Trang {pageIdx + 1} / {totalPages}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Top Page Header (Hidden in Print) */}
      <div className="print-hidden bg-white border-[1.5px] border-zinc-900 rounded-xl p-4 sm:p-5 shadow-[2px_2px_0px_rgba(0,0,0,0.8)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-zinc-600 hover:text-black transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className={`w-10 h-10 rounded-lg border-[1.5px] border-zinc-900 flex items-center justify-center font-hanzi text-xl text-black shadow-[1px_1px_0px_rgba(0,0,0,0.8)] shrink-0 ${
                isYct ? 'bg-[#FEF08A]' : 'bg-[#FCE7F3]'
              }`}
            >
              词
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-black tracking-tight leading-tight">
                {defaultTitleByMode[settings.templateMode]}
              </h1>
              <p className="text-xs text-zinc-600 font-semibold mt-0.5">
                {subtitleByMode[settings.templateMode]}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end md:self-center shrink-0">
          {loadingCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF6EE] border border-zinc-900 text-xs font-bold text-zinc-700">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Đang tải nét...
            </span>
          )}
          <span className="px-3 py-1.5 rounded-lg bg-[#FAF6EE] border-[1.5px] border-zinc-900 text-xs font-black text-black shadow-[1px_1px_0px_rgba(0,0,0,0.75)]">
            {totalPages} trang A4
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={items.length === 0}
            className="cute-btn flex items-center gap-2 px-4 py-2.5 rounded-lg bg-black hover:bg-zinc-800 disabled:opacity-40 text-white text-xs sm:text-sm font-black cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>In / Lưu PDF</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Left A4 Preview, Right Settings Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* LEFT: Live A4 Preview & Print Root */}
        <div
          ref={previewContainerRef}
          className="stroke-print-root bg-[#FAF6EE]/90 border-[1.5px] border-zinc-900 rounded-xl p-3 sm:p-4 shadow-[2px_2px_0px_rgba(0,0,0,0.8)] min-h-[500px]"
        >
          <div className="print-hidden flex items-center justify-between px-1 pb-3 mb-3 border-b border-black/10">
            <div className="flex items-center gap-2 text-xs font-black text-black">
              <FileText className="w-4 h-4" />
              <span>Xem trước bản in (Khổ giấy A4 · 210 × 297 mm)</span>
            </div>
            <span className="text-[11px] font-bold text-zinc-500">
              {items.length} từ vựng
            </span>
          </div>

          {items.length === 0 ? (
            <div className="print-hidden bg-white border-2 border-dashed border-black/25 rounded-lg py-20 px-6 text-center space-y-3">
              <div className="text-4xl font-hanzi text-zinc-300">词 汇</div>
              <p className="text-sm font-black text-zinc-700">
                Chưa có từ vựng nào để tạo bản in
              </p>
              <p className="text-xs text-zinc-500 font-medium">
                Nhập từ vựng ở khung bên phải hoặc bấm &quot;
                {isYct ? 'Chọn từ theo cấp YCT' : 'Chọn từ theo cấp HSK'}&quot; để bắt đầu.
              </p>
            </div>
          ) : (
            <div className="stroke-pages-stack flex flex-col items-center gap-6">
              {/* TEMPLATE A: LUYỆN VIẾT TỪ VỰNG */}
              {settings.templateMode === 'vocab-practice' &&
                vocabPracticePages.map((pageBlocks, pageIdx) =>
                  renderA4Page(
                    pageIdx,
                    <div className="flex flex-col" style={{ gap: '4.5mm' }}>
                      {pageBlocks.map((block) => (
                        <div key={block.item.id} className="w-full">
                          {/* 2-Column Info Header */}
                          <div
                            className="flex items-start justify-between gap-4"
                            style={{ marginBottom: '1.5mm' }}
                          >
                            {/* Left: Word + (Pinyin) / HAN VIET - Meaning */}
                            <div className="min-w-0">
                              <div className="flex items-baseline gap-1.5 leading-tight">
                                <span
                                  className="font-hanzi font-bold text-zinc-900"
                                  style={{ fontSize: '14px' }}
                                >
                                  {block.item.word}
                                </span>
                                {settings.showPinyin && block.item.pinyin && (
                                  <span
                                    className="text-zinc-600 font-medium"
                                    style={{ fontSize: '10.5px' }}
                                  >
                                    ({block.item.pinyin})
                                  </span>
                                )}
                              </div>
                              {(settings.showHanViet || settings.showMeaning) && (
                                <div
                                  className="text-zinc-700 leading-snug mt-0.5 truncate"
                                  style={{ fontSize: '10px' }}
                                >
                                  {settings.showHanViet && block.item.hanViet && (
                                    <span className="font-extrabold uppercase text-zinc-900">
                                      {block.item.hanViet}
                                      {settings.showMeaning && block.item.meaning ? ' - ' : ''}
                                    </span>
                                  )}
                                  {settings.showMeaning && block.item.meaning && (
                                    <span>{block.item.meaning}</span>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Right: Example Sentence + Vietnamese translation */}
                            {settings.showExample && block.item.example && (
                              <div className="text-right shrink-0 max-w-[52%]">
                                <div
                                  className="font-hanzi text-zinc-800 leading-tight"
                                  style={{ fontSize: '11.5px' }}
                                >
                                  {block.item.example}
                                </div>
                                {block.item.exampleMeaning && (
                                  <div
                                    className="italic text-zinc-500 leading-snug mt-0.5"
                                    style={{ fontSize: '9.5px' }}
                                  >
                                    {block.item.exampleMeaning}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Practice Grid Rows with Pinyin directly above each cell */}
                          <div className="flex flex-col" style={{ gap: '1.2mm' }}>
                            {block.rows.map((row, rIdx) => (
                              <div key={rIdx} className="w-full">
                                {settings.showPinyin && (
                                  <div className="flex w-full" style={{ height: '4mm' }}>
                                    {row.map((cell, cIdx) => (
                                      <div
                                        key={cIdx}
                                        className="flex-1 text-center text-zinc-600 font-medium leading-none flex items-end justify-center pb-0.5 overflow-hidden"
                                        style={{ fontSize: '8.5px' }}
                                      >
                                        {cell.pinyin || ''}
                                      </div>
                                    ))}
                                  </div>
                                )}
                                <div
                                  className="flex w-full"
                                  style={{
                                    borderTop: `1px solid ${colorTheme.border}`,
                                    borderLeft: `1px solid ${colorTheme.border}`,
                                  }}
                                >
                                  {row.map((cell, cIdx) => (
                                    <div
                                      key={cIdx}
                                      className="relative flex-1"
                                      style={{
                                        height: `${block.cellSizeMm}mm`,
                                        borderRight: `1px solid ${colorTheme.border}`,
                                        borderBottom: `1px solid ${colorTheme.border}`,
                                      }}
                                    >
                                      <GridGuideSvg
                                        type={settings.gridType}
                                        guideColor={colorTheme.guide}
                                      />
                                      {cell.char && (
                                        <VocabCellGlyph
                                          char={cell.char}
                                          strokeData={
                                            strokeMap[cell.char] ??
                                            getCachedStrokeData(cell.char) ??
                                            null
                                          }
                                          settings={settings}
                                        />
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                )}

              {/* TEMPLATE B: BẢNG TỰ KIỂM TRA TỪ VỰNG */}
              {settings.templateMode === 'vocab-check' &&
                vocabCheckPages.map((pageRows, pageIdx) =>
                  renderA4Page(
                    pageIdx,
                    <table
                      className="w-full border-collapse"
                      style={{ fontSize: `${settings.tableFontSizePx}px` }}
                    >
                      <thead>
                        <tr style={{ backgroundColor: '#DCFCE7' }}>
                          <th
                            className="border border-zinc-400 text-left font-black text-zinc-900 px-2.5 py-2"
                            style={{ width: '9%', fontSize: '12px' }}
                          >
                            STT
                          </th>
                          <th
                            className="border border-zinc-400 text-left font-black text-zinc-900 px-2.5 py-2"
                            style={{ width: '21%', fontSize: '12px' }}
                          >
                            Từ vựng
                          </th>
                          <th
                            className="border border-zinc-400 text-left font-black text-zinc-900 px-2.5 py-2"
                            style={{ width: '22%', fontSize: '12px' }}
                          >
                            Pinyin
                          </th>
                          <th
                            className="border border-zinc-400 text-left font-black text-zinc-900 px-2.5 py-2"
                            style={{ width: '25%', fontSize: '12px' }}
                          >
                            Nghĩa
                          </th>
                          <th
                            className="border border-zinc-400 text-left font-black text-zinc-900 px-2.5 py-2"
                            style={{ width: '23%', fontSize: '12px' }}
                          >
                            Viết lại
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {pageRows.map(({ index, item }) => (
                          <tr key={item.id}>
                            <td
                              className="border border-zinc-300 text-zinc-600 px-2.5 py-2 font-medium"
                              style={{ fontSize: '11.5px' }}
                            >
                              {index}
                            </td>
                            <td className="border border-zinc-300 font-hanzi font-bold text-zinc-900 px-2.5 py-2">
                              {item.word}
                            </td>
                            <td className="border border-zinc-300 px-2.5 py-2" />
                            <td className="border border-zinc-300 px-2.5 py-2" />
                            <td className="border border-zinc-300 px-2.5 py-2" />
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )
                )}

              {/* TEMPLATE C: NHÌN PINYIN VIẾT CHỮ HÁN (看拼音写汉字) */}
              {settings.templateMode === 'pinyin-write' &&
                pinyinWritePages.map((pageLines, pageIdx) => {
                  const cellSizeMm = USABLE_WIDTH_MM / settings.columnsPerRow;
                  return renderA4Page(
                    pageIdx,
                    <div className="flex flex-col" style={{ gap: '5.5mm' }}>
                      {pageLines.map((line, lineIdx) =>
                        line.isBlankRow ? (
                          <div
                            key={`blank-${lineIdx}`}
                            className="flex w-full"
                            style={{
                              borderTop: `1px solid ${colorTheme.border}`,
                              borderLeft: `1px solid ${colorTheme.border}`,
                            }}
                          >
                            {Array.from({ length: settings.columnsPerRow }).map((_, cIdx) => (
                              <div
                                key={cIdx}
                                className="relative flex-1"
                                style={{
                                  height: `${cellSizeMm}mm`,
                                  borderRight: `1px solid ${colorTheme.border}`,
                                  borderBottom: `1px solid ${colorTheme.border}`,
                                }}
                              >
                                <GridGuideSvg
                                  type={settings.gridType}
                                  guideColor={colorTheme.guide}
                                />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div
                            key={`line-${lineIdx}`}
                            className="flex flex-wrap items-end"
                            style={{ columnGap: `${cellSizeMm}mm` }}
                          >
                            {line.clusters.map((cluster) => (
                              <div key={cluster.id} className="inline-flex flex-col items-start">
                                {/* Pinyin row above cluster boxes */}
                                <div className="flex" style={{ height: '5mm' }}>
                                  {cluster.syllables.map((syl, sIdx) => (
                                    <div
                                      key={sIdx}
                                      className="text-center text-zinc-900 font-semibold flex items-end justify-center pb-0.5"
                                      style={{
                                        width: `${cellSizeMm}mm`,
                                        fontSize: '10.5px',
                                      }}
                                    >
                                      {syl}
                                    </div>
                                  ))}
                                </div>

                                {/* Adjacent blank grid boxes for the word */}
                                <div
                                  className="flex"
                                  style={{
                                    borderTop: `1px solid ${colorTheme.border}`,
                                    borderLeft: `1px solid ${colorTheme.border}`,
                                  }}
                                >
                                  {cluster.syllables.map((_, sIdx) => (
                                    <div
                                      key={sIdx}
                                      className="relative"
                                      style={{
                                        width: `${cellSizeMm}mm`,
                                        height: `${cellSizeMm}mm`,
                                        borderRight: `1px solid ${colorTheme.border}`,
                                        borderBottom: `1px solid ${colorTheme.border}`,
                                      }}
                                    >
                                      <GridGuideSvg
                                        type={settings.gridType}
                                        guideColor={colorTheme.guide}
                                      />
                                    </div>
                                  ))}
                                </div>

                                {/* Optional Vietnamese meaning hint under cluster */}
                                {settings.showMeaningHintInPinyinWrite && cluster.meaning && (
                                  <div
                                    className="text-zinc-500 text-center truncate mt-0.5"
                                    style={{
                                      maxWidth: `${cluster.syllables.length * cellSizeMm + 6}mm`,
                                      fontSize: '8.5px',
                                    }}
                                  >
                                    {cluster.meaning}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        {/* RIGHT: Sticky Settings Sidebar (Hidden in Print) */}
        <aside className="print-hidden space-y-4 lg:sticky lg:top-20">
          {/* 1. Mẫu in cùng loại (Đổi mẫu không mất danh sách từ vựng) */}
          <section className="bg-white border-[1.5px] border-zinc-900 rounded-xl p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.8)] space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-black">Mẫu in cùng loại</h3>
              <span className="text-[11px] text-zinc-500 font-semibold">
                Đổi mẫu không mất từ
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                {
                  id: 'vocab-practice' as VocabTemplateMode,
                  label: 'Luyện viết từ vựng',
                  badge: '学 习',
                },
                {
                  id: 'vocab-check' as VocabTemplateMode,
                  label: 'Bảng tự kiểm tra',
                  badge: '1 | 词',
                },
                {
                  id: 'pinyin-write' as VocabTemplateMode,
                  label: 'Nhìn pinyin viết chữ',
                  badge: 'xué xí',
                },
              ].map((tpl) => {
                const active = settings.templateMode === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSwitchTemplateMode(tpl.id)}
                    className={`p-2 rounded-lg border-[1.5px] text-left transition-all flex flex-col gap-1.5 cursor-pointer ${
                      active
                        ? 'bg-black text-white border-black shadow-[1.5px_1.5px_0px_#10b981]'
                        : 'bg-[#FAF6EE] text-black border-black/30 hover:border-black'
                    }`}
                  >
                    <span className="px-1.5 py-0.5 text-[10px] font-mono font-black bg-white text-black rounded border border-black/20 self-start">
                      {tpl.badge}
                    </span>
                    <span className="text-[11px] font-black leading-tight">{tpl.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Từ vựng cần luyện */}
          <section className="bg-white border-[1.5px] border-zinc-900 rounded-xl p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.8)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-black">Từ vựng cần luyện</h3>
              <button
                type="button"
                onClick={() => setIsGuideModalOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:underline cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Hướng dẫn nhập</span>
              </button>
            </div>

            <textarea
              value={bulkInput}
              onChange={(e) => setBulkInput(e.target.value)}
              rows={3}
              placeholder={
                'Mỗi dòng một từ, thêm nghĩa sau dấu "-" (không bắt buộc):\n你好 - xin chào\n世界\nHoặc dán JSON: [{"word":"你好","meaning":"xin chào"}]'
              }
              className="w-full rounded-lg border-[1.5px] border-zinc-900 bg-[#FAF6EE] px-3 py-2 text-xs font-semibold text-black placeholder:text-zinc-400 focus:outline-none focus:bg-white transition-colors resize-y"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleImportBulk}
                disabled={!bulkInput.trim()}
                className="cute-btn flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-black hover:bg-zinc-800 disabled:opacity-40 text-white text-xs font-black cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Nhập vào danh sách</span>
              </button>
              <button
                type="button"
                onClick={openCurriculumPicker}
                className={`cute-btn flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-black text-xs font-black cursor-pointer ${
                  isYct
                    ? 'bg-[#FEF08A] hover:bg-amber-300'
                    : 'bg-[#DCFCE7] hover:bg-emerald-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{isYct ? 'Chọn từ YCT' : 'Chọn từ HSK'}</span>
              </button>
            </div>

            {importFeedback && (
              <div className="text-[11px] font-bold text-emerald-900 bg-[#DCFCE7] border border-emerald-700/40 rounded-lg px-2.5 py-1.5">
                {importFeedback}
              </div>
            )}

            {/* Active Word List */}
            <div className="border-[1.5px] border-black/15 rounded-lg overflow-hidden bg-[#FAF6EE]/60">
              <div className="px-3 py-2 flex items-center justify-between border-b border-black/10 bg-[#FAF6EE]">
                <span className="text-xs font-black text-black">
                  {items.length} từ sẽ có trong bản in
                </span>
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setItems([])}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Xóa tất cả</span>
                  </button>
                )}
              </div>

              {items.length > 0 && (
                <div className="max-h-60 overflow-y-auto divide-y divide-black/10 bg-white">
                  {items.map((item) => (
                    <div key={item.id} className="p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span className="font-hanzi text-lg font-bold text-black shrink-0">
                            {item.word}
                          </span>
                          <input
                            type="text"
                            value={item.pinyin}
                            onChange={(e) =>
                              handleUpdateItemField(item.id, 'pinyin', e.target.value)
                            }
                            placeholder="pinyin…"
                            aria-label={`${item.word} pinyin`}
                            className="w-24 px-1.5 py-0.5 text-[11px] font-mono font-bold text-emerald-800 rounded border border-transparent hover:border-black/25 focus:border-black focus:bg-[#FAF6EE] focus:outline-none"
                          />
                          {item.hanViet && (
                            <span className="text-[10px] font-black uppercase text-zinc-500 truncate hidden sm:inline">
                              {item.hanViet}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          className="p-1 text-zinc-400 hover:text-red-600 rounded cursor-pointer shrink-0"
                          title={`Xóa từ ${item.word}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={item.meaning}
                        onChange={(e) =>
                          handleUpdateItemField(item.id, 'meaning', e.target.value)
                        }
                        placeholder="Nghĩa tiếng Việt…"
                        aria-label={`${item.word} nghĩa`}
                        className="w-full px-2 py-1 text-xs font-medium rounded border border-black/20 focus:border-black bg-[#FAF6EE]/50 focus:bg-white focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 3. Trang */}
          <section className="bg-white border-[1.5px] border-zinc-900 rounded-xl p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.8)] space-y-3">
            <h3 className="text-sm font-black text-black">Trang</h3>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-700 block">Tiêu đề</label>
              <input
                type="text"
                value={settings.title}
                onChange={(e) => setSettings((prev) => ({ ...prev, title: e.target.value }))}
                placeholder={defaultTitleByMode[settings.templateMode]}
                className="w-full px-3 py-2 rounded-lg border-[1.5px] border-black/30 focus:border-black bg-[#FAF6EE] focus:bg-white text-xs font-bold text-black focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-bold text-zinc-800">Tiêu đề + Họ tên/Ngày</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.showHeader}
                onClick={() =>
                  setSettings((prev) => ({ ...prev, showHeader: !prev.showHeader }))
                }
                className={`w-11 h-6 rounded-full border-2 border-black transition-colors relative cursor-pointer ${
                  settings.showHeader ? 'bg-black' : 'bg-zinc-200'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white border border-black transition-transform absolute top-0.5 ${
                    settings.showHeader ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* 4. Loại ô (vocab-practice & pinyin-write) */}
          {settings.templateMode !== 'vocab-check' && (
            <section className="bg-white border-[1.5px] border-zinc-900 rounded-xl p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.8)] space-y-3">
              <h3 className="text-sm font-black text-black">Loại ô</h3>
              <div className="grid grid-cols-5 gap-1.5">
                {GRID_OPTIONS.map((opt) => {
                  const active = settings.gridType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSettings((prev) => ({ ...prev, gridType: opt.id }))}
                      className={`p-1.5 rounded-lg border-[1.5px] flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#DCFCE7] border-black shadow-[1px_1px_0px_rgba(0,0,0,0.8)]'
                          : 'bg-[#FAF6EE] border-black/20 hover:border-black'
                      }`}
                    >
                      <div className="w-7 h-7 relative bg-white">
                        <GridGuideSvg
                          type={opt.id}
                          guideColor={colorTheme.guide}
                          borderColor={colorTheme.border}
                          showOuter
                        />
                      </div>
                      <span className="text-[10px] font-black text-black leading-tight text-center">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-bold text-zinc-800">Màu ô</span>
                <div className="flex items-center gap-2">
                  {(['green', 'red', 'blue', 'gray'] as GridColor[]).map((color) => {
                    const active = settings.gridColor === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        title={GRID_COLOR_MAP[color].label}
                        onClick={() => setSettings((prev) => ({ ...prev, gridColor: color }))}
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-transform cursor-pointer ${
                          active
                            ? 'border-black scale-110 shadow-[1px_1px_0px_#000]'
                            : 'border-black/30'
                        }`}
                        style={{ backgroundColor: GRID_COLOR_MAP[color].swatch }}
                      >
                        {active && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* 5. Bố cục (vocab-practice & pinyin-write) */}
          {settings.templateMode !== 'vocab-check' && (
            <section className="bg-white border-[1.5px] border-zinc-900 rounded-xl p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.8)] space-y-3">
              <h3 className="text-sm font-black text-black">Bố cục</h3>

              {/* Số ô mỗi hàng */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-800">Số ô mỗi hàng</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        columnsPerRow: Math.max(6, prev.columnsPerRow - 1),
                      }))
                    }
                    disabled={settings.columnsPerRow <= 6}
                    className="w-7 h-7 rounded-lg border-[1.5px] border-zinc-900 bg-[#FAF6EE] hover:bg-white disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center text-xs font-black font-mono">
                    {settings.columnsPerRow}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        columnsPerRow: Math.min(16, prev.columnsPerRow + 1),
                      }))
                    }
                    disabled={settings.columnsPerRow >= 16}
                    className="w-7 h-7 rounded-lg border-[1.5px] border-zinc-900 bg-[#FAF6EE] hover:bg-white disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {settings.templateMode === 'vocab-practice' && (
                <>
                  {/* Số hàng tô */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-800">Số hàng tô</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setSettings((prev) => ({
                            ...prev,
                            traceRows: Math.max(0, prev.traceRows - 1),
                          }))
                        }
                        disabled={settings.traceRows <= 0}
                        className="w-7 h-7 rounded-lg border-[1.5px] border-zinc-900 bg-[#FAF6EE] hover:bg-white disabled:opacity-35 flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-black font-mono">
                        {settings.traceRows}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSettings((prev) => ({
                            ...prev,
                            traceRows: Math.min(6, prev.traceRows + 1),
                          }))
                        }
                        disabled={settings.traceRows >= 6}
                        className="w-7 h-7 rounded-lg border-[1.5px] border-zinc-900 bg-[#FAF6EE] hover:bg-white disabled:opacity-35 flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* Số hàng trống */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-800">Số hàng trống</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        blankRows: Math.max(0, prev.blankRows - 1),
                      }))
                    }
                    disabled={settings.blankRows <= 0}
                    className="w-7 h-7 rounded-lg border-[1.5px] border-zinc-900 bg-[#FAF6EE] hover:bg-white disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center text-xs font-black font-mono">
                    {settings.blankRows}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        blankRows: Math.min(6, prev.blankRows + 1),
                      }))
                    }
                    disabled={settings.blankRows >= 6}
                    className="w-7 h-7 rounded-lg border-[1.5px] border-zinc-900 bg-[#FAF6EE] hover:bg-white disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {settings.templateMode === 'vocab-practice' && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs font-bold text-zinc-800">
                    <span>Số từ mờ mỗi hàng tô</span>
                    <span className="font-mono font-black text-black">
                      {settings.fadedWordRepeats}/12
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    step={1}
                    value={settings.fadedWordRepeats}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        fadedWordRepeats: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-black cursor-pointer"
                  />
                </div>
              )}
            </section>
          )}

          {/* 6. Chữ */}
          {settings.templateMode === 'vocab-check' ? (
            <section className="bg-white border-[1.5px] border-zinc-900 rounded-xl p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.8)] space-y-3">
              <h3 className="text-sm font-black text-black">Chữ</h3>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-800">
                  <span>Cỡ chữ trong bảng</span>
                  <span className="font-mono font-black text-black">
                    {settings.tableFontSizePx}px
                  </span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={28}
                  step={1}
                  value={settings.tableFontSizePx}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      tableFontSizePx: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-black cursor-pointer"
                />
              </div>
              <div className="pt-2 border-t border-black/10">
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="w-full py-2 px-3 rounded-lg border-[1.5px] border-black/30 hover:border-black bg-[#FAF6EE] hover:bg-white text-xs font-black text-black flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Khôi phục mặc định</span>
                </button>
              </div>
            </section>
          ) : settings.templateMode === 'vocab-practice' ? (
            <section className="bg-white border-[1.5px] border-zinc-900 rounded-xl p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.8)] space-y-3">
              <h3 className="text-sm font-black text-black">Chữ</h3>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSettings((prev) => ({ ...prev, scriptStyle: 'khai' }))}
                  className={`py-2 px-3 rounded-lg border-[1.5px] text-xs font-black transition-all cursor-pointer ${
                    settings.scriptStyle === 'khai'
                      ? 'bg-[#DCFCE7] text-black border-black shadow-[1px_1px_0px_rgba(0,0,0,0.8)]'
                      : 'bg-[#FAF6EE] text-zinc-700 border-black/25 hover:border-black'
                  }`}
                >
                  Khải thư
                </button>
                <button
                  type="button"
                  onClick={() => setSettings((prev) => ({ ...prev, scriptStyle: 'hanh' }))}
                  className={`py-2 px-3 rounded-lg border-[1.5px] text-xs font-black transition-all cursor-pointer ${
                    settings.scriptStyle === 'hanh'
                      ? 'bg-[#FCE7F3] text-black border-black shadow-[1px_1px_0px_rgba(0,0,0,0.8)]'
                      : 'bg-[#FAF6EE] text-zinc-700 border-black/25 hover:border-black'
                  }`}
                >
                  Hành thư
                </button>
              </div>

              {settings.scriptStyle === 'khai' && (
                <div className="space-y-1.5 bg-[#FAF6EE] p-2.5 rounded-lg border border-black/15">
                  <label className="flex items-center gap-2 text-xs font-bold text-black cursor-pointer">
                    <input
                      type="radio"
                      name="vocabKhaiFont"
                      checked={settings.khaiFont === 'cnstroke'}
                      onChange={() =>
                        setSettings((prev) => ({ ...prev, khaiFont: 'cnstroke' }))
                      }
                      className="accent-black"
                    />
                    <span>笔顺 CNstrokeorder (Chuẩn nét)</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-black cursor-pointer">
                    <input
                      type="radio"
                      name="vocabKhaiFont"
                      checked={settings.khaiFont === 'qingfeng'}
                      onChange={() =>
                        setSettings((prev) => ({ ...prev, khaiFont: 'qingfeng' }))
                      }
                      className="accent-black"
                    />
                    <span>清风体 (Khải thư thanh mảnh)</span>
                  </label>
                </div>
              )}

              <div className="space-y-1.5">
                <span className="text-xs font-bold text-zinc-700 block">Kiểu chữ tô</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {TRACE_STYLE_OPTIONS.map((opt) => {
                    const active = settings.traceStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setSettings((prev) => ({ ...prev, traceStyle: opt.id }))
                        }
                        className={`py-1.5 px-2.5 rounded-lg border-[1.5px] text-xs font-black transition-all cursor-pointer ${
                          active
                            ? 'bg-black text-white border-black'
                            : 'bg-[#FAF6EE] text-zinc-800 border-black/25 hover:border-black'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-800">
                  <span>Độ đậm</span>
                  <span className="font-mono font-black text-black">
                    {settings.opacityPercent}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={settings.opacityPercent}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      opacityPercent: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-black cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-800">
                  <span>Cỡ chữ</span>
                  <span className="font-mono font-black text-black">
                    {settings.fontSizePercent}%
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={95}
                  step={5}
                  value={settings.fontSizePercent}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      fontSizePercent: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-black cursor-pointer"
                />
              </div>
            </section>
          ) : null}

          {/* 7. Hiển thị & Khôi phục mặc định */}
          {settings.templateMode !== 'vocab-check' && (
            <section className="bg-white border-[1.5px] border-zinc-900 rounded-xl p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.8)] space-y-3">
              <h3 className="text-sm font-black text-black">Hiển thị</h3>

              {settings.templateMode === 'vocab-practice' ? (
                <>
                  {[
                    { key: 'showPinyin' as const, label: 'Pinyin' },
                    { key: 'showHanViet' as const, label: 'Hán Việt' },
                    { key: 'showMeaning' as const, label: 'Nghĩa' },
                    { key: 'showExample' as const, label: 'Câu ví dụ' },
                  ].map((tog) => (
                    <div key={tog.key} className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-800">{tog.label}</span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={settings[tog.key]}
                        onClick={() =>
                          setSettings((prev) => ({ ...prev, [tog.key]: !prev[tog.key] }))
                        }
                        className={`w-11 h-6 rounded-full border-2 border-black transition-colors relative cursor-pointer ${
                          settings[tog.key] ? 'bg-black' : 'bg-zinc-200'
                        }`}
                      >
                        <span
                          className={`block w-4 h-4 rounded-full bg-white border border-black transition-transform absolute top-0.5 ${
                            settings[tog.key] ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-800">
                    Gợi ý nghĩa tiếng Việt
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.showMeaningHintInPinyinWrite}
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        showMeaningHintInPinyinWrite: !prev.showMeaningHintInPinyinWrite,
                      }))
                    }
                    className={`w-11 h-6 rounded-full border-2 border-black transition-colors relative cursor-pointer ${
                      settings.showMeaningHintInPinyinWrite ? 'bg-black' : 'bg-zinc-200'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white border border-black transition-transform absolute top-0.5 ${
                        settings.showMeaningHintInPinyinWrite
                          ? 'translate-x-5'
                          : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              )}

              <div className="pt-2 border-t border-black/10">
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="w-full py-2 px-3 rounded-lg border-[1.5px] border-black/30 hover:border-black bg-[#FAF6EE] hover:bg-white text-xs font-black text-black flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Khôi phục mặc định</span>
                </button>
              </div>
            </section>
          )}

          {/* Print Tip */}
          <div className="bg-[#DCFCE7]/80 border-[1.5px] border-zinc-900 rounded-xl p-3 text-xs font-bold text-zinc-800 flex items-start gap-2">
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-emerald-900" />
            <span>
              Mẹo: Bấm <strong>In / Lưu PDF</strong> rồi chọn{' '}
              <strong>“Lưu dưới dạng PDF”</strong> trong hộp thoại in của trình duyệt để tải file A4 sắc nét.
            </span>
          </div>
        </aside>
      </div>

      {/* Curriculum Vocabulary Picker Modal (HSK 1-6 or YCT 1-6) */}
      {isPickerOpen && (
        <div
          className="print-hidden fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setIsPickerOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Chọn từ vựng để tạo file in"
            className="bg-white border-[1.5px] border-zinc-900 rounded-xl shadow-[2.5px_2.5px_0px_rgba(0,0,0,0.85)] w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-5 border-b-[1.5px] border-zinc-900 bg-[#FAF6EE] flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-black text-black">
                  Chọn từ vựng để tạo file in
                </h3>
                <p className="text-xs text-zinc-600 font-semibold">
                  {isYct
                    ? 'Chọn từng từ hoặc cả bài từ giáo trình YCT 1–6 (tự động kèm Pinyin & Nghĩa)'
                    : 'Chọn từng từ hoặc cả bài từ giáo trình HSK của Ranxiu (tự động kèm Pinyin, Hán Việt, Nghĩa & Ví dụ)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPickerOpen(false)}
                className="p-2 rounded-lg border-[1.5px] border-zinc-900 bg-white hover:bg-[#FCE7F3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Level Tabs */}
            <div className="px-4 py-3 border-b border-black/10 flex items-center gap-1.5 overflow-x-auto bg-white">
              {pickerLevels.map(({ level, totalWords }) => {
                const active = activePickerLevelData?.level.id === level.id;
                return (
                  <button
                    key={level.id}
                    type="button"
                    onClick={() => setPickerLevelId(level.id)}
                    className={`px-3 py-1.5 rounded-lg border-[1.5px] text-xs font-black whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? 'bg-[#DCFCE7] border-black text-black shadow-[1px_1px_0px_rgba(0,0,0,0.8)]'
                        : 'bg-[#FAF6EE] border-black/20 text-zinc-700 hover:border-black'
                    }`}
                  >
                    {level.title} ({totalWords})
                  </button>
                );
              })}
            </div>

            {/* Lesson Word Groups */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {!activePickerLevelData || activePickerLevelData.lessonGroups.length === 0 ? (
                <div className="text-center py-12 text-xs font-bold text-zinc-500">
                  Cấp độ này hiện chưa có từ vựng. Bạn có thể nhập thủ công ở ô văn bản.
                </div>
              ) : (
                activePickerLevelData.lessonGroups.map(({ id, title, words }) => {
                  const allSelected = words.every((w) =>
                    pickerSelectedWords.some((p) => p.word === w.word)
                  );
                  return (
                    <div
                      key={id}
                      className="border-[1.5px] border-black/20 rounded-lg p-3.5 bg-[#FAF6EE]/40 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-black text-xs sm:text-sm text-black">
                          {title}{' '}
                          <span className="text-zinc-500 font-bold">({words.length} từ)</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => togglePickerLessonWords(words)}
                          className={`px-2.5 py-1 rounded-lg border-[1.5px] text-[11px] font-black transition-all cursor-pointer ${
                            allSelected
                              ? 'bg-black text-white border-black'
                              : 'bg-white text-black border-black/40 hover:border-black'
                          }`}
                        >
                          {allSelected ? 'Bỏ chọn bài' : 'Chọn cả bài'}
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {words.map((w) => {
                          const selected = pickerSelectedWords.some((p) => p.word === w.word);
                          return (
                            <button
                              key={w.word}
                              type="button"
                              onClick={() => togglePickerWord(w)}
                              className={`px-2.5 py-1 rounded-lg border-[1.5px] text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                                selected
                                  ? 'bg-[#DCFCE7] border-black text-black shadow-[1px_1px_0px_rgba(0,0,0,0.8)]'
                                  : 'bg-white border-black/20 text-zinc-800 hover:border-black'
                              }`}
                              title={`${w.pinyin} — ${w.meaning}`}
                            >
                              <span className="font-hanzi text-base">{w.word}</span>
                              <span className="text-[10px] font-bold text-zinc-500 max-w-[90px] truncate">
                                {w.meaning}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t-[1.5px] border-zinc-900 bg-[#FAF6EE] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-black text-black">
                <span>Đã chọn: {pickerSelectedWords.length} từ</span>
                {pickerSelectedWords.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPickerSelectedWords([])}
                    className="px-2.5 py-1 rounded-lg bg-white border border-black/30 text-[11px] font-bold text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    Bỏ chọn hết
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={pickerSelectedWords.length === 0}
                onClick={applyPickerWords}
                className="cute-btn px-4 py-2 rounded-lg bg-black hover:bg-zinc-800 disabled:opacity-40 text-white text-xs font-black cursor-pointer"
              >
                Tạo file ({pickerSelectedWords.length} từ)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guide & AI Prompt Modal */}
      {isGuideModalOpen && (
        <div
          className="print-hidden fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setIsGuideModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Hướng dẫn nhập từ vựng"
            className="bg-white border-[1.5px] border-zinc-900 rounded-xl shadow-[2.5px_2.5px_0px_rgba(0,0,0,0.85)] w-full max-w-xl max-h-[85vh] overflow-y-auto p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-black/15 pb-3">
              <h3 className="text-base font-black text-black">Hướng dẫn nhập từ vựng nhanh</h3>
              <button
                type="button"
                onClick={() => setIsGuideModalOpen(false)}
                className="p-1.5 rounded-lg border border-black/30 hover:bg-[#FCE7F3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-zinc-700 font-medium">
              <p>
                <strong>Cách 1 · Nhập từng dòng:</strong> gõ mỗi dòng một từ, có thể kèm nghĩa sau dấu{' '}
                <code className="px-1 py-0.5 bg-[#FAF6EE] rounded font-bold">-</code> (VD:{' '}
                <code>你好 - Xin chào</code>) hoặc đủ 5 cột cách nhau bởi{' '}
                <code className="px-1 py-0.5 bg-[#FAF6EE] rounded font-bold">|</code> (
                <code>Từ | Pinyin | Nghĩa | Câu ví dụ | Dịch ví dụ</code>).
              </p>
              <p>
                <strong>Cách 2 · Dán JSON mẫu (có đủ câu ví dụ):</strong>
              </p>
              <pre className="p-3 rounded-lg bg-[#FAF6EE] border border-black/20 text-[11px] font-mono overflow-x-auto text-zinc-800">
                {SAMPLE_JSON_GUIDE}
              </pre>
              <button
                type="button"
                onClick={() => handleCopyText('json', SAMPLE_JSON_GUIDE)}
                className="cute-btn px-3 py-1.5 rounded-lg bg-[#DCFCE7] text-black text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKind === 'json' ? (
                  <CheckCheck className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKind === 'json' ? 'Đã chép JSON mẫu!' : 'Copy JSON mẫu'}</span>
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-black/10 text-xs text-zinc-700">
              <p className="font-black text-black">
                Cách 3 · Dùng Prompt AI để tự động tạo JSON kèm câu ví dụ:
              </p>
              <pre className="p-3 rounded-lg bg-[#FAF6EE] border border-black/20 text-[11px] font-mono whitespace-pre-wrap text-zinc-800">
                {AI_PROMPT_TEMPLATE}
              </pre>
              <button
                type="button"
                onClick={() => handleCopyText('prompt', AI_PROMPT_TEMPLATE)}
                className="cute-btn px-3 py-1.5 rounded-lg bg-[#FCE7F3] text-black text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKind === 'prompt' ? (
                  <CheckCheck className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKind === 'prompt' ? 'Đã chép Prompt AI!' : 'Copy prompt AI'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
