import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Printer,
  BookOpen,
  Trash2,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Minus,
  Plus,
  X,
  Check,
  Loader2,
  FileText,
  Sparkles,
} from 'lucide-react';
import { Lesson } from '../types';
import { LEVELS } from '../data/curriculumData';
import { YctLesson, YctLevelInfo } from '../yct/yctTypes';
import {
  HanziStrokeData,
  CharMeta,
  loadHanziStrokeData,
  getCachedStrokeData,
  extractUniqueHanzi,
  buildCharMetadataIndex,
  buildYctCharMetadataIndex,
} from '../utils/hanziStrokeData';

export type TemplateMode = 'stroke-order' | 'big-char';
export type GridType = 'tian' | 'mi' | 'square' | 'hui' | 'jiu';
export type GridColor = 'gray' | 'green' | 'red' | 'blue';
export type ScriptStyle = 'khai' | 'hanh';
export type KhaiFontStyle = 'cnstroke' | 'qingfeng';
export type TraceStyle = 'faded' | 'hollow' | 'dashed' | 'thin-dashed';

export interface WorksheetSettings {
  templateMode: TemplateMode;
  title: string;
  showHeader: boolean;
  gridType: GridType;
  gridColor: GridColor;
  columnsPerRow: number; // 6 - 16
  traceRows: number; // 0 - 8
  blankRows: number; // 0 - 8
  traceCountPerRow: number; // 0 - columnsPerRow
  scriptStyle: ScriptStyle;
  khaiFont: KhaiFontStyle;
  traceStyle: TraceStyle;
  opacityPercent: number; // 10 - 100
  fontSizePercent: number; // 50 - 95
  showPinyin: boolean;
  showHanViet: boolean;
  showMeaning: boolean;
}

const DEFAULT_SETTINGS: WorksheetSettings = {
  templateMode: 'stroke-order',
  title: '',
  showHeader: true,
  gridType: 'tian',
  gridColor: 'gray',
  columnsPerRow: 12,
  traceRows: 1,
  blankRows: 0,
  traceCountPerRow: 12,
  scriptStyle: 'khai',
  khaiFont: 'cnstroke',
  traceStyle: 'faded',
  opacityPercent: 30,
  fontSizePercent: 80,
  showPinyin: true,
  showHanViet: true,
  showMeaning: true,
};

const YCT_DEFAULT_SETTINGS: WorksheetSettings = {
  templateMode: 'stroke-order',
  title: '',
  showHeader: true,
  gridType: 'mi',
  gridColor: 'green',
  columnsPerRow: 10,
  traceRows: 1,
  blankRows: 1,
  traceCountPerRow: 10,
  scriptStyle: 'khai',
  khaiFont: 'cnstroke',
  traceStyle: 'faded',
  opacityPercent: 35,
  fontSizePercent: 82,
  showPinyin: true,
  showHanViet: false,
  showMeaning: true,
};

const DEFAULT_CHARS = '永远学习汉字';
const YCT_DEFAULT_CHARS = '你好我叫星星';

export const GRID_COLOR_MAP: Record<
  GridColor,
  { border: string; guide: string; swatch: string; label: string }
> = {
  green: { border: '#22c55e', guide: '#86efac', swatch: '#22c55e', label: 'Xanh lá' },
  red: { border: '#ef4444', guide: '#fca5a5', swatch: '#ef4444', label: 'Đỏ' },
  blue: { border: '#3b82f6', guide: '#93c5fd', swatch: '#3b82f6', label: 'Xanh dương' },
  gray: { border: '#9ca3af', guide: '#d1d5db', swatch: '#9ca3af', label: 'Xám' },
};

export const GRID_OPTIONS: Array<{ id: GridType; label: string }> = [
  { id: 'tian', label: 'Điền tự' },
  { id: 'mi', label: 'Mễ tự' },
  { id: 'square', label: 'Ô vuông' },
  { id: 'hui', label: 'Hồi cung' },
  { id: 'jiu', label: 'Cửu cung' },
];

export const TRACE_STYLE_OPTIONS: Array<{ id: TraceStyle; label: string }> = [
  { id: 'faded', label: 'Tô mờ' },
  { id: 'hollow', label: 'Chữ rỗng' },
  { id: 'dashed', label: 'Rỗng nét đứt' },
  { id: 'thin-dashed', label: 'Nét đứt mảnh' },
];

// A4 pixel geometry at 96dpi (210mm x 297mm)
const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const A4_PAD_X_MM = 12;
const A4_PAD_TOP_MM = 10;
const A4_PAD_BOTTOM_MM = 10;
const USABLE_WIDTH_MM = 210 - A4_PAD_X_MM * 2; // 186mm
const USABLE_HEIGHT_MM = 297 - A4_PAD_TOP_MM - A4_PAD_BOTTOM_MM; // 277mm

interface CellDescriptor {
  kind: 'model' | 'stroke-step' | 'trace' | 'blank';
  stepCount?: number;
}

interface CharacterBlockLayout {
  char: string;
  meta: CharMeta;
  strokeData: HanziStrokeData | null;
  rows: CellDescriptor[][];
  isBigCharMode: boolean;
  bigCharExtraRows: CellDescriptor[][];
  bigCharSideRows: [CellDescriptor[], CellDescriptor[]];
  cellSizeMm: number;
  heightMm: number;
}

interface StrokeWorksheetPageProps {
  lessons?: Lesson[];
  portalMode?: 'hsk' | 'yct';
  yctLevels?: YctLevelInfo[];
  yctLessons?: YctLesson[];
  initialChars?: string;
  initialTitle?: string;
  initialTemplateMode?: TemplateMode;
  backLabel?: string;
  onBack: () => void;
}

/**
 * Miniature SVG icon for Grid Type buttons & full cell background guide lines.
 */
export const GridGuideSvg: React.FC<{
  type: GridType;
  guideColor: string;
  borderColor?: string;
  showOuter?: boolean;
  className?: string;
}> = ({ type, guideColor, borderColor, showOuter = false, className }) => {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className || 'absolute inset-0 w-full h-full pointer-events-none'}
      preserveAspectRatio="none"
    >
      {showOuter && (
        <rect
          x="2"
          y="2"
          width="96"
          height="96"
          fill="none"
          stroke={borderColor || guideColor}
          strokeWidth="4"
        />
      )}
      {type === 'tian' && (
        <>
          <line x1="0" y1="50" x2="100" y2="50" stroke={guideColor} strokeWidth="1.2" strokeDasharray="4,3" />
          <line x1="50" y1="0" x2="50" y2="100" stroke={guideColor} strokeWidth="1.2" strokeDasharray="4,3" />
        </>
      )}
      {type === 'mi' && (
        <>
          <line x1="0" y1="50" x2="100" y2="50" stroke={guideColor} strokeWidth="1.2" strokeDasharray="4,3" />
          <line x1="50" y1="0" x2="50" y2="100" stroke={guideColor} strokeWidth="1.2" strokeDasharray="4,3" />
          <line x1="0" y1="0" x2="100" y2="100" stroke={guideColor} strokeWidth="1" strokeDasharray="3,4" />
          <line x1="100" y1="0" x2="0" y2="100" stroke={guideColor} strokeWidth="1" strokeDasharray="3,4" />
        </>
      )}
      {type === 'hui' && (
        <rect
          x="22"
          y="16"
          width="56"
          height="68"
          fill="none"
          stroke={guideColor}
          strokeWidth="1.3"
        />
      )}
      {type === 'jiu' && (
        <>
          <line x1="33.33" y1="0" x2="33.33" y2="100" stroke={guideColor} strokeWidth="1.1" strokeDasharray="3,3" />
          <line x1="66.66" y1="0" x2="66.66" y2="100" stroke={guideColor} strokeWidth="1.1" strokeDasharray="3,3" />
          <line x1="0" y1="33.33" x2="100" y2="33.33" stroke={guideColor} strokeWidth="1.1" strokeDasharray="3,3" />
          <line x1="0" y1="66.66" x2="100" y2="66.66" stroke={guideColor} strokeWidth="1.1" strokeDasharray="3,3" />
        </>
      )}
    </svg>
  );
};

/**
 * Renders the character glyph inside a single grid cell (model, red incremental stroke step, or styled trace).
 */
const HanziCellGlyph: React.FC<{
  char: string;
  cell: CellDescriptor;
  strokeData: HanziStrokeData | null;
  settings: WorksheetSettings;
}> = ({ char, cell, strokeData, settings }) => {
  if (cell.kind === 'blank') return null;

  const scale = settings.fontSizePercent / 100;
  const opacity = settings.opacityPercent / 100;
  const useVectorStrokes =
    settings.scriptStyle === 'khai' &&
    Boolean(strokeData && strokeData.strokes.length > 0) &&
    (cell.kind === 'stroke-step' || settings.khaiFont === 'cnstroke' || settings.traceStyle !== 'faded');

  if (useVectorStrokes && strokeData) {
    const strokes = strokeData.strokes;

    if (cell.kind === 'model') {
      return (
        <svg viewBox="0 0 1024 1024" className="absolute inset-0 w-full h-full pointer-events-none">
          <g transform={`translate(512, 512) scale(${scale}) translate(-512, -512)`}>
            <g transform="translate(0, 900) scale(1, -1)">
              {strokes.map((d, i) => (
                <path key={i} d={d} fill="#18181b" />
              ))}
            </g>
          </g>
        </svg>
      );
    }

    if (cell.kind === 'stroke-step') {
      const count = Math.min(cell.stepCount || 1, strokes.length);
      return (
        <svg viewBox="0 0 1024 1024" className="absolute inset-0 w-full h-full pointer-events-none">
          <g transform={`translate(512, 512) scale(${scale}) translate(-512, -512)`}>
            <g transform="translate(0, 900) scale(1, -1)">
              {strokes.slice(0, count).map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill={i === count - 1 ? '#dc2626' : '#52525b'}
                />
              ))}
            </g>
          </g>
        </svg>
      );
    }

    // Tracing cell rendered with crisp vector outlines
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
            {strokes.map((d, i) => (
              <path key={i} d={d} {...traceProps} />
            ))}
          </g>
        </g>
      </svg>
    );
  }

  // Fallback or Hành thư / Khải thư cổ điển text glyph in SVG for exact scaling & outline support
  const fontFamily =
    settings.scriptStyle === 'hanh'
      ? "'Zhi Mang Xing', 'KaiTi', 'STKaiti', cursive"
      : "'KaiTi', 'STKaiti', 'Kaiti SC', 'LXGW WenKai Screen', serif";
  const fontSize = Math.round(820 * scale);

  if (cell.kind === 'model') {
    return (
      <svg viewBox="0 0 1024 1024" className="absolute inset-0 w-full h-full pointer-events-none">
        <text
          x="512"
          y="540"
          textAnchor="middle"
          dominantBaseline="central"
          fill="#18181b"
          style={{ fontFamily, fontSize: `${fontSize}px`, fontWeight: 400 }}
        >
          {char}
        </text>
      </svg>
    );
  }

  const textTraceProps =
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
        {...textTraceProps}
        style={{ fontFamily, fontSize: `${fontSize}px`, fontWeight: 400 }}
      >
        {char}
      </text>
    </svg>
  );
};

export const StrokeWorksheetPage: React.FC<StrokeWorksheetPageProps> = ({
  lessons = [],
  portalMode = 'hsk',
  yctLevels = [],
  yctLessons = [],
  initialChars,
  initialTitle,
  initialTemplateMode,
  backLabel = 'Thư viện mẫu',
  onBack,
}) => {
  const isYct = portalMode === 'yct';
  const baseDefaults = isYct ? YCT_DEFAULT_SETTINGS : DEFAULT_SETTINGS;

  const [rawInput, setRawInput] = useState<string>(
    initialChars || (isYct ? YCT_DEFAULT_CHARS : DEFAULT_CHARS)
  );
  const [settings, setSettings] = useState<WorksheetSettings>(() => ({
    ...baseDefaults,
    templateMode: initialTemplateMode || baseDefaults.templateMode,
    title: initialTitle || '',
  }));
  const [customMetaOverrides, setCustomMetaOverrides] = useState<Record<string, Partial<CharMeta>>>({});
  const [isMetaEditorOpen, setIsMetaEditorOpen] = useState<boolean>(false);
  const [isHskModalOpen, setIsHskModalOpen] = useState<boolean>(false);
  const [strokeMap, setStrokeMap] = useState<Record<string, HanziStrokeData | null>>({});
  const [loadingCount, setLoadingCount] = useState<number>(0);

  // Picker Modal state (supports both HSK and YCT level IDs)
  const [pickerLevelId, setPickerLevelId] = useState<string>(isYct ? 'yct1' : 'hsk1');
  const [pickerSelectedChars, setPickerSelectedChars] = useState<string[]>([]);

  // Responsive preview scaling
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const [previewScale, setPreviewScale] = useState<number>(1);

  // Sync if user opens from a different lesson or template card
  useEffect(() => {
    if (initialChars) {
      setRawInput(initialChars);
    }
    if (initialTitle !== undefined) {
      setSettings((prev) => ({ ...prev, title: initialTitle }));
    }
    if (initialTemplateMode) {
      setSettings((prev) => ({ ...prev, templateMode: initialTemplateMode }));
    }
  }, [initialChars, initialTitle, initialTemplateMode]);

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

  const uniqueChars = useMemo(() => extractUniqueHanzi(rawInput), [rawInput]);

  // Auto metadata index built from Ranxiu HSK or YCT curriculum + common Hanzi dict
  const autoMetaIndex = useMemo(
    () => (isYct ? buildYctCharMetadataIndex(yctLessons) : buildCharMetadataIndex(lessons)),
    [isYct, yctLessons, lessons]
  );

  // Fetch stroke order JSON data for every unique character
  useEffect(() => {
    let cancelled = false;
    const toFetch = uniqueChars.filter((ch) => getCachedStrokeData(ch) === undefined);

    // Seed already cached ones right away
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
      toFetch.map(async (ch) => {
        const data = await loadHanziStrokeData(ch);
        return [ch, data] as const;
      })
    ).then((entries) => {
      if (cancelled) return;
      setStrokeMap((prev) => {
        const next = { ...prev };
        for (const [ch, data] of entries) {
          next[ch] = data;
        }
        return next;
      });
      setLoadingCount((c) => Math.max(0, c - toFetch.length));
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uniqueChars]);

  const getCharMeta = (ch: string): CharMeta => {
    const auto = autoMetaIndex[ch] || { pinyin: '', hanViet: '', meaning: '' };
    const over = customMetaOverrides[ch] || {};
    return {
      pinyin: over.pinyin !== undefined ? over.pinyin : auto.pinyin,
      hanViet: over.hanViet !== undefined ? over.hanViet : auto.hanViet,
      meaning: over.meaning !== undefined ? over.meaning : auto.meaning,
    };
  };

  const updateCharMeta = (ch: string, field: keyof CharMeta, value: string) => {
    setCustomMetaOverrides((prev) => ({
      ...prev,
      [ch]: {
        ...(prev[ch] || {}),
        [field]: value,
      },
    }));
  };

  const updateColumnsPerRow = (delta: number) => {
    setSettings((prev) => {
      const nextCols = Math.max(6, Math.min(16, prev.columnsPerRow + delta));
      const wasMaxed = prev.traceCountPerRow >= prev.columnsPerRow;
      return {
        ...prev,
        columnsPerRow: nextCols,
        traceCountPerRow: wasMaxed ? nextCols : Math.min(prev.traceCountPerRow, nextCols),
      };
    });
  };

  const handleResetDefaults = () => {
    setSettings({ ...baseDefaults });
  };

  // Build rows & exact A4 pagination for every character
  const pages = useMemo<CharacterBlockLayout[][]>(() => {
    const cols = settings.columnsPerRow;
    const cellSizeMm = USABLE_WIDTH_MM / cols;
    const showInfoBar = settings.showPinyin || settings.showMeaning || settings.showHanViet;
    const infoBarHeightMm = showInfoBar ? 5.2 : 0;
    const blockGapMm = 3.5;

    const blocks: CharacterBlockLayout[] = uniqueChars.map((ch) => {
      const meta = getCharMeta(ch);
      const data = strokeMap[ch] ?? getCachedStrokeData(ch) ?? null;
      const strokeCount = data?.strokes.length || 0;

      const buildTraceRow = (rowCols: number): CellDescriptor[] => {
        const effectiveTraceCount = Math.min(settings.traceCountPerRow, rowCols);
        return Array.from({ length: rowCols }, (_, idx) => ({
          kind: idx < effectiveTraceCount ? 'trace' : 'blank',
        }));
      };

      const buildBlankRow = (rowCols: number): CellDescriptor[] =>
        Array.from({ length: rowCols }, () => ({ kind: 'blank' }));

      if (settings.templateMode === 'big-char') {
        const sideCols = Math.max(4, cols - 2);
        const sideRow1 = buildTraceRow(sideCols);
        const sideRow2 = buildTraceRow(sideCols);
        const extraRows: CellDescriptor[][] = [];
        for (let r = 0; r < settings.traceRows; r++) {
          extraRows.push(buildTraceRow(cols));
        }
        for (let r = 0; r < settings.blankRows; r++) {
          extraRows.push(buildBlankRow(cols));
        }
        const totalRows = 2 + extraRows.length;
        return {
          char: ch,
          meta,
          strokeData: data,
          rows: [],
          isBigCharMode: true,
          bigCharSideRows: [sideRow1, sideRow2],
          bigCharExtraRows: extraRows,
          cellSizeMm,
          heightMm: infoBarHeightMm + totalRows * cellSizeMm,
        };
      }

      // Standard "Luyện viết theo thứ tự nét" template
      const rows: CellDescriptor[][] = [];
      if (settings.scriptStyle === 'khai' && strokeCount > 0) {
        const flatFirstSection: CellDescriptor[] = [{ kind: 'model' }];
        for (let s = 1; s <= strokeCount; s++) {
          flatFirstSection.push({ kind: 'stroke-step', stepCount: s });
        }
        const strokeRowCount = Math.max(1, Math.ceil(flatFirstSection.length / cols));
        const totalFirstCells = strokeRowCount * cols;
        while (flatFirstSection.length < totalFirstCells) {
          flatFirstSection.push({ kind: 'trace' });
        }
        for (let r = 0; r < strokeRowCount; r++) {
          rows.push(flatFirstSection.slice(r * cols, (r + 1) * cols));
        }
      } else {
        // Hành thư or character without stroke data: box 1 = model, rest of row 1 = trace
        const firstRow: CellDescriptor[] = [{ kind: 'model' }];
        for (let c = 1; c < cols; c++) {
          firstRow.push({ kind: 'trace' });
        }
        rows.push(firstRow);
      }

      for (let r = 0; r < settings.traceRows; r++) {
        rows.push(buildTraceRow(cols));
      }
      for (let r = 0; r < settings.blankRows; r++) {
        rows.push(buildBlankRow(cols));
      }

      return {
        char: ch,
        meta,
        strokeData: data,
        rows,
        isBigCharMode: false,
        bigCharSideRows: [[], []],
        bigCharExtraRows: [],
        cellSizeMm,
        heightMm: infoBarHeightMm + rows.length * cellSizeMm,
      };
    });

    if (blocks.length === 0) return [[]];

    const footerHeightMm = 7;
    const headerHeightMm = settings.showHeader ? 15.5 : 0;

    const resultPages: CharacterBlockLayout[][] = [];
    let currentPage: CharacterBlockLayout[] = [];
    let currentHeight = headerHeightMm;
    const maxHeight = USABLE_HEIGHT_MM - footerHeightMm;

    for (const block of blocks) {
      const neededHeight =
        currentPage.length > 0 ? blockGapMm + block.heightMm : block.heightMm;
      if (currentPage.length > 0 && currentHeight + neededHeight > maxHeight) {
        resultPages.push(currentPage);
        currentPage = [block];
        currentHeight = block.heightMm;
      } else {
        currentPage.push(block);
        currentHeight += neededHeight;
      }
    }
    if (currentPage.length > 0) {
      resultPages.push(currentPage);
    }

    return resultPages;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uniqueChars, strokeMap, settings, customMetaOverrides, autoMetaIndex]);

  // Available levels (HSK or YCT) for Picker Modal
  const pickerLevels = useMemo(() => {
    if (isYct) {
      return yctLevels.map((lvl) => {
        const lvlLessons = yctLessons
          .filter((l) => l.levelId === lvl.id)
          .sort((a, b) => a.lessonNumber - b.lessonNumber);
        const seenInLevel = new Set<string>();
        const lessonGroups = lvlLessons
          .map((lesson) => {
            const charsInLesson: string[] = [];
            for (const item of [...(lesson.vocabItems || []), ...(lesson.keySentences || [])]) {
              const matches = item.hanzi.match(/[\u4e00-\u9fff]/g) || [];
              for (const ch of matches) {
                if (!seenInLevel.has(ch)) {
                  seenInLevel.add(ch);
                  charsInLesson.push(ch);
                }
              }
            }
            return {
              id: lesson.id,
              title: `${lesson.themeEmoji} Bài ${lesson.lessonNumber}: ${lesson.titleZh} (${lesson.titleVi})`,
              chars: charsInLesson,
            };
          })
          .filter((g) => g.chars.length > 0);
        return {
          level: { id: lvl.id, title: lvl.title },
          lessonGroups,
          totalChars: seenInLevel.size,
        };
      });
    }

    return LEVELS.filter((lvl) => lvl.id !== 'pinyin').map((lvl) => {
      const lvlLessons = lessons
        .filter((l) => l.levelId === lvl.id)
        .sort((a, b) => a.lessonNumber - b.lessonNumber);
      const seenInLevel = new Set<string>();
      const lessonGroups = lvlLessons
        .map((lesson) => {
          const charsInLesson: string[] = [];
          for (const card of lesson.flashcards || []) {
            const matches = card.hanzi.match(/[\u4e00-\u9fff]/g) || [];
            for (const ch of matches) {
              if (!seenInLevel.has(ch)) {
                seenInLevel.add(ch);
                charsInLesson.push(ch);
              }
            }
          }
          return {
            id: lesson.id,
            title: lesson.titleVi,
            chars: charsInLesson,
          };
        })
        .filter((g) => g.chars.length > 0);
      return {
        level: { id: lvl.id, title: lvl.title },
        lessonGroups,
        totalChars: seenInLevel.size,
      };
    });
  }, [isYct, yctLevels, yctLessons, lessons]);

  const activePickerLevelData = useMemo(
    () => pickerLevels.find((p) => p.level.id === pickerLevelId) || pickerLevels[0],
    [pickerLevels, pickerLevelId]
  );

  const openHskPicker = () => {
    setPickerSelectedChars([...uniqueChars]);
    const firstWithChars = pickerLevels.find((p) => p.totalChars > 0);
    if (firstWithChars) setPickerLevelId(firstWithChars.level.id);
    setIsHskModalOpen(true);
  };

  const togglePickerChar = (ch: string) => {
    setPickerSelectedChars((prev) =>
      prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch]
    );
  };

  const togglePickerLesson = (chars: string[]) => {
    const allSelected = chars.every((ch) => pickerSelectedChars.includes(ch));
    if (allSelected) {
      setPickerSelectedChars((prev) => prev.filter((c) => !chars.includes(c)));
    } else {
      setPickerSelectedChars((prev) => {
        const next = [...prev];
        for (const ch of chars) {
          if (!next.includes(ch)) next.push(ch);
        }
        return next;
      });
    }
  };

  const handleSelectAllInLevel = () => {
    if (!activePickerLevelData) return;
    const allLevelChars = activePickerLevelData.lessonGroups.flatMap((g) => g.chars);
    const allSelected = allLevelChars.every((ch) => pickerSelectedChars.includes(ch));
    if (allSelected) {
      setPickerSelectedChars((prev) => prev.filter((c) => !allLevelChars.includes(c)));
    } else {
      setPickerSelectedChars((prev) => {
        const next = [...prev];
        for (const ch of allLevelChars) {
          if (!next.includes(ch)) next.push(ch);
        }
        return next;
      });
    }
  };

  const applyPickerSelection = () => {
    setRawInput(pickerSelectedChars.join(''));
    setIsHskModalOpen(false);
  };

  const handlePrint = () => {
    window.print();
  };

  const colorTheme = GRID_COLOR_MAP[settings.gridColor];
  const effectiveTitle =
    settings.title.trim() ||
    (isYct
      ? settings.templateMode === 'big-char'
        ? 'Phiếu luyện viết YCT · Ô chữ lớn'
        : 'Phiếu luyện viết YCT · Theo thứ tự nét'
      : settings.templateMode === 'big-char'
      ? 'Luyện viết chữ Hán · Ô chữ lớn'
      : 'Luyện viết theo thứ tự nét');

  return (
    <div className="space-y-5">
      {/* Top Page Header (Hidden in Print) */}
      <div className="print-hidden bg-white border-2 border-black rounded-xl p-4 sm:p-5 shadow-[2px_2px_0px_rgba(0,0,0,0.85)] flex flex-col md:flex-row md:items-center justify-between gap-4">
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
              className={`w-10 h-10 rounded-lg border-2 border-black flex items-center justify-center font-hanzi text-xl text-black shadow-[1px_1px_0px_rgba(0,0,0,0.85)] shrink-0 ${
                isYct ? 'bg-[#FEF08A]' : 'bg-[#DCFCE7]'
              }`}
            >
              笔
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-black tracking-tight leading-tight">
                {isYct
                  ? settings.templateMode === 'big-char'
                    ? 'Tạo phiếu luyện viết YCT · Ô chữ lớn'
                    : 'Tạo phiếu luyện viết YCT theo thứ tự nét'
                  : settings.templateMode === 'big-char'
                  ? 'Luyện viết ô chữ lớn'
                  : 'Luyện viết theo thứ tự nét'}
              </h1>
              <p className="text-xs text-zinc-600 font-semibold mt-0.5">
                {isYct
                  ? 'Thiết kế riêng cho thiếu nhi YCT: ô Mễ tự to rõ, hướng dẫn nét đỏ từng bước, chọn chữ trực tiếp từ YCT 1–6.'
                  : settings.templateMode === 'big-char'
                  ? 'Mỗi chữ: ô mẫu lớn 2×2 bên trái → các hàng chữ mờ để tô và luyện viết.'
                  : 'Mỗi chữ: ô mẫu → từng bước thêm nét (nét mới tô đỏ) → hàng chữ mờ để tô.'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end md:self-center shrink-0">
          {loadingCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#FAF6EE] border border-black text-xs font-bold text-zinc-700">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Đang tải nét...
            </span>
          )}
          <span className="px-3 py-1.5 rounded-xl bg-[#FAF6EE] border-2 border-black text-xs font-black text-black shadow-[1px_1px_0px_rgba(0,0,0,0.85)]">
            {pages.length} trang A4
          </span>
          <button
            type="button"
            onClick={handlePrint}
            disabled={uniqueChars.length === 0}
            className="cute-btn flex items-center gap-2 px-4 py-2.5 rounded-lg bg-black hover:bg-zinc-800 disabled:opacity-40 text-white text-xs sm:text-sm font-black"
          >
            <Printer className="w-4 h-4" />
            <span>In / Lưu PDF</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Left A4 Live Preview, Right Control Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_350px] gap-6 items-start">
        {/* LEFT: Live A4 Preview & Print Root */}
        <div
          ref={previewContainerRef}
          className="stroke-print-root bg-[#FAF6EE]/90 border-2 border-black rounded-xl p-3 sm:p-4 shadow-[2px_2px_0px_rgba(0,0,0,0.85)] min-h-[500px]"
        >
          <div className="print-hidden flex items-center justify-between px-1 pb-3 mb-3 border-b-2 border-black/10">
            <div className="flex items-center gap-2 text-xs font-black text-black">
              <FileText className="w-4 h-4" />
              <span>Xem trước bản in (Khổ giấy A4 · 210 × 297 mm)</span>
            </div>
            <span className="text-[11px] font-bold text-zinc-500">
              {uniqueChars.length} chữ · {settings.columnsPerRow} ô/hàng
            </span>
          </div>

          {uniqueChars.length === 0 ? (
            <div className="print-hidden bg-white border-2 border-dashed border-black/30 rounded-lg py-20 px-6 text-center space-y-3">
              <div className="text-4xl font-hanzi text-zinc-300">汉 字</div>
              <p className="text-sm font-black text-zinc-700">
                Chưa có chữ Hán nào để tạo bản in
              </p>
              <p className="text-xs text-zinc-500 font-medium">
                {isYct
                  ? 'Nhập chữ Hán vào ô bên phải hoặc bấm "Chọn chữ theo cấp YCT" để bắt đầu.'
                  : 'Nhập chữ Hán vào ô bên phải hoặc bấm "Chọn chữ theo cấp HSK" để bắt đầu.'}
              </p>
            </div>
          ) : (
            <div className="stroke-pages-stack flex flex-col items-center gap-6">
              {pages.map((pageBlocks, pageIdx) => (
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
                      <div
                        className="relative z-10 text-center"
                        style={{ marginBottom: '3.5mm' }}
                      >
                        <h2
                          className="font-black text-zinc-900 leading-tight"
                          style={{ fontSize: '17px' }}
                        >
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

                    {/* Character Blocks */}
                    <div className="relative z-10 flex flex-col" style={{ gap: '3.5mm' }}>
                      {pageBlocks.map((block) => {
                        const showInfoBar =
                          settings.showPinyin || settings.showMeaning || settings.showHanViet;
                        const strokeCount = block.strokeData?.strokes.length || 0;

                        return (
                          <div key={block.char} className="w-full">
                            {/* Character Info Bar: Hán Việt · Pinyin · Meaning */}
                            {showInfoBar && (
                              <div
                                className="flex items-baseline gap-x-2.5 leading-snug overflow-hidden"
                                style={{
                                  marginBottom: '1mm',
                                  minHeight: '4.2mm',
                                  fontSize: '10.5px',
                                }}
                              >
                                {settings.showHanViet && block.meta.hanViet && (
                                  <span className="font-black uppercase text-zinc-900 tracking-wide shrink-0">
                                    {block.meta.hanViet}
                                  </span>
                                )}
                                {settings.showPinyin && block.meta.pinyin && (
                                  <span className="font-semibold text-zinc-800 shrink-0">
                                    {block.meta.pinyin}
                                  </span>
                                )}
                                {settings.showMeaning && block.meta.meaning && (
                                  <span className="text-zinc-600 font-normal truncate min-w-0">
                                    {block.meta.meaning}
                                  </span>
                                )}
                                {strokeCount > 0 && (
                                  <span className="ml-auto text-[10px] text-zinc-400 font-medium shrink-0 pl-2">
                                    {strokeCount} nét
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Grid Block */}
                            {block.isBigCharMode ? (
                              <div
                                className="w-full"
                                style={{
                                  borderTop: `1px solid ${colorTheme.border}`,
                                  borderLeft: `1px solid ${colorTheme.border}`,
                                }}
                              >
                                {/* Top 2-row big char section */}
                                <div className="flex w-full">
                                  {/* Left 2x2 Big Showcase Box */}
                                  <div
                                    className="relative shrink-0"
                                    style={{
                                      width: `${block.cellSizeMm * 2}mm`,
                                      height: `${block.cellSizeMm * 2}mm`,
                                      borderRight: `1px solid ${colorTheme.border}`,
                                      borderBottom: `1px solid ${colorTheme.border}`,
                                    }}
                                  >
                                    <GridGuideSvg
                                      type={settings.gridType}
                                      guideColor={colorTheme.guide}
                                    />
                                    <HanziCellGlyph
                                      char={block.char}
                                      cell={{ kind: 'model' }}
                                      strokeData={block.strokeData}
                                      settings={settings}
                                    />
                                  </div>

                                  {/* Right 2 side rows */}
                                  <div className="flex-1 flex flex-col">
                                    {block.bigCharSideRows.map((row, rIdx) => (
                                      <div key={rIdx} className="flex w-full">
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
                                            <HanziCellGlyph
                                              char={block.char}
                                              cell={cell}
                                              strokeData={block.strokeData}
                                              settings={settings}
                                            />
                                          </div>
                                        ))}
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                {/* Extra full-width rows below big char */}
                                {block.bigCharExtraRows.map((row, rIdx) => (
                                  <div key={rIdx} className="flex w-full">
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
                                        <HanziCellGlyph
                                          char={block.char}
                                          cell={cell}
                                          strokeData={block.strokeData}
                                          settings={settings}
                                        />
                                      </div>
                                    ))}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              /* Standard Stroke Order Grid */
                              <div
                                className="w-full"
                                style={{
                                  borderTop: `1px solid ${colorTheme.border}`,
                                  borderLeft: `1px solid ${colorTheme.border}`,
                                }}
                              >
                                {block.rows.map((row, rIdx) => (
                                  <div key={rIdx} className="flex w-full">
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
                                        <HanziCellGlyph
                                          char={block.char}
                                          cell={cell}
                                          strokeData={block.strokeData}
                                          settings={settings}
                                        />
                                      </div>
                                    ))}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* A4 Page Footer */}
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
                          ? 'Ranxiu YCT · Luyện viết chữ Hán theo thứ tự nét cho thiếu nhi'
                          : 'Ranxiu · Luyện viết chữ Hán theo thứ tự nét'}
                      </span>
                      <span>
                        Trang {pageIdx + 1} / {pages.length}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT: Sticky Settings Sidebar (Hidden in Print) */}
        <aside className="print-hidden space-y-4 lg:sticky lg:top-20">
          {/* 1. Mẫu in cùng loại */}
          <section className="bg-white border-2 border-black rounded-lg p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.85)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-black">Mẫu in cùng loại</h3>
              <span className="text-[11px] text-zinc-500 font-semibold">
                Đổi mẫu không mất nội dung
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setSettings((prev) => ({ ...prev, templateMode: 'stroke-order' }))
                }
                className={`p-2.5 rounded-xl border-2 text-left transition-all flex flex-col gap-1.5 ${
                  settings.templateMode === 'stroke-order'
                    ? 'bg-black text-white border-black shadow-[1.5px_1.5px_0px_#10b981]'
                    : 'bg-[#FAF6EE] text-black border-black/40 hover:border-black'
                }`}
              >
                <div className="flex items-center gap-1 text-xs font-hanzi">
                  <span className="px-1 bg-white text-black rounded border border-black/20">你</span>
                  <span className="px-1 bg-white text-red-600 rounded border border-black/20">亻</span>
                  <span className="px-1 bg-white text-zinc-400 rounded border border-black/20">你</span>
                </div>
                <span className="text-xs font-black leading-tight">
                  Luyện viết theo thứ tự nét
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setSettings((prev) => ({ ...prev, templateMode: 'big-char' }))
                }
                className={`p-2.5 rounded-xl border-2 text-left transition-all flex flex-col gap-1.5 ${
                  settings.templateMode === 'big-char'
                    ? 'bg-black text-white border-black shadow-[1.5px_1.5px_0px_#10b981]'
                    : 'bg-[#FAF6EE] text-black border-black/40 hover:border-black'
                }`}
              >
                <div className="flex items-center gap-1 text-xs font-hanzi">
                  <span className="px-1.5 py-0.5 text-base leading-none bg-white text-black rounded border border-black/20">
                    永
                  </span>
                  <div className="flex flex-col gap-0.5 text-[9px] leading-none">
                    <span className="px-0.5 bg-white text-zinc-400 rounded">永永</span>
                    <span className="px-0.5 bg-white text-zinc-400 rounded">永永</span>
                  </div>
                </div>
                <span className="text-xs font-black leading-tight">Ô chữ lớn</span>
              </button>
            </div>
          </section>

          {/* 2. Chữ Hán cần luyện */}
          <section className="bg-white border-2 border-black rounded-lg p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.85)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-black">Chữ Hán cần luyện</h3>
              <span className="text-[11px] font-bold text-emerald-800 bg-[#DCFCE7] px-2 py-0.5 rounded-lg border border-black/30">
                {uniqueChars.length} chữ
              </span>
            </div>

            <textarea
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              rows={3}
              placeholder="Nhập hoặc dán chữ Hán (giản thể), ví dụ: 你好世界 …"
              className="w-full rounded-xl border-2 border-black bg-[#FAF6EE] px-3 py-2 font-hanzi text-lg text-black placeholder:font-sans placeholder:text-xs placeholder:text-zinc-400 focus:outline-none focus:bg-white transition-colors resize-y"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openHskPicker}
                className={`cute-btn flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-black text-xs font-black ${
                  isYct
                    ? 'bg-[#FEF08A] hover:bg-amber-300'
                    : 'bg-[#DCFCE7] hover:bg-emerald-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{isYct ? 'Chọn chữ theo cấp YCT' : 'Chọn chữ theo cấp HSK'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRawInput('');
                  setCustomMetaOverrides({});
                }}
                disabled={!rawInput}
                className="px-2.5 py-2 rounded-xl border-2 border-black/25 hover:border-red-500 hover:bg-red-50 text-red-600 disabled:opacity-40 text-xs font-bold inline-flex items-center gap-1 transition-colors"
                title="Xóa tất cả chữ Hán"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa tất cả</span>
              </button>
            </div>

            {/* Expandable Pinyin / Hán Việt / Nghĩa Editor */}
            {uniqueChars.length > 0 && (
              <div className="border-2 border-black/20 rounded-xl overflow-hidden bg-[#FAF6EE]/60">
                <button
                  type="button"
                  onClick={() => setIsMetaEditorOpen((o) => !o)}
                  className="w-full px-3 py-2 flex items-center justify-between text-xs font-black text-black hover:bg-[#FAF6EE] transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    {isMetaEditorOpen ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                    <span>{uniqueChars.length} chữ sẽ có trong bản in · sửa pinyin / nghĩa</span>
                  </span>
                </button>

                {isMetaEditorOpen && (
                  <div className="max-h-64 overflow-y-auto divide-y divide-black/10 border-t border-black/15 bg-white">
                    {uniqueChars.map((ch) => {
                      const meta = getCharMeta(ch);
                      return (
                        <div key={ch} className="p-2.5 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="w-8 h-8 rounded-lg bg-[#DCFCE7] border border-black font-hanzi text-xl flex items-center justify-center shrink-0">
                              {ch}
                            </span>
                            <input
                              type="text"
                              value={meta.pinyin}
                              onChange={(e) => updateCharMeta(ch, 'pinyin', e.target.value)}
                              placeholder="Pinyin…"
                              aria-label={`${ch} pinyin`}
                              className="w-24 px-2 py-1 text-xs font-mono font-bold rounded-lg border border-black/30 focus:border-black focus:outline-none"
                            />
                            <input
                              type="text"
                              value={meta.hanViet}
                              onChange={(e) => updateCharMeta(ch, 'hanViet', e.target.value)}
                              placeholder="Hán Việt…"
                              aria-label={`${ch} Hán Việt`}
                              className="flex-1 min-w-0 px-2 py-1 text-xs font-bold uppercase rounded-lg border border-black/30 focus:border-black focus:outline-none"
                            />
                          </div>
                          <input
                            type="text"
                            value={meta.meaning}
                            onChange={(e) => updateCharMeta(ch, 'meaning', e.target.value)}
                            placeholder="Nghĩa…"
                            aria-label={`${ch} Nghĩa`}
                            className="w-full px-2.5 py-1 text-xs font-medium rounded-lg border border-black/25 focus:border-black focus:outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* YCT Quick Kid-Friendly Presets */}
          {isYct && (
            <section className="bg-[#FFFDF7] border-2 border-black rounded-lg p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.85)] space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-black">🎈 Cỡ ô gợi ý cho bé YCT</h3>
                <span className="text-[10px] font-bold text-emerald-800 bg-[#DCFCE7] px-2 py-0.5 rounded-full border border-black/30">
                  1 chạm
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setSettings((prev) => ({
                      ...prev,
                      columnsPerRow: 8,
                      traceCountPerRow: 8,
                      traceRows: 1,
                      blankRows: 1,
                      gridType: 'mi',
                      gridColor: 'green',
                    }))
                  }
                  className={`px-3 py-2 rounded-xl border-2 text-left text-xs font-black transition-all flex items-center justify-between ${
                    settings.columnsPerRow === 8 && settings.gridType === 'mi'
                      ? 'bg-[#DCFCE7] border-black text-black shadow-[1px_1px_0px_rgba(0,0,0,0.85)]'
                      : 'bg-white border-black/25 text-zinc-800 hover:border-black'
                  }`}
                >
                  <span>🐣 Bé mới tập viết (Ô to)</span>
                  <span className="text-[10px] font-bold text-zinc-500">8 ô · Mễ tự</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSettings((prev) => ({
                      ...prev,
                      columnsPerRow: 10,
                      traceCountPerRow: 10,
                      traceRows: 1,
                      blankRows: 1,
                      gridType: 'mi',
                      gridColor: 'green',
                    }))
                  }
                  className={`px-3 py-2 rounded-xl border-2 text-left text-xs font-black transition-all flex items-center justify-between ${
                    settings.columnsPerRow === 10 && settings.gridType === 'mi'
                      ? 'bg-[#FEF08A] border-black text-black shadow-[1px_1px_0px_rgba(0,0,0,0.85)]'
                      : 'bg-white border-black/25 text-zinc-800 hover:border-black'
                  }`}
                >
                  <span>✏️ Chuẩn tiểu học YCT</span>
                  <span className="text-[10px] font-bold text-zinc-500">10 ô · Mễ tự</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSettings((prev) => ({
                      ...prev,
                      columnsPerRow: 12,
                      traceCountPerRow: 12,
                      traceRows: 1,
                      blankRows: 0,
                      gridType: 'tian',
                      gridColor: 'gray',
                    }))
                  }
                  className={`px-3 py-2 rounded-xl border-2 text-left text-xs font-black transition-all flex items-center justify-between ${
                    settings.columnsPerRow === 12 && settings.blankRows === 0
                      ? 'bg-[#FCE7F3] border-black text-black shadow-[1px_1px_0px_rgba(0,0,0,0.85)]'
                      : 'bg-white border-black/25 text-zinc-800 hover:border-black'
                  }`}
                >
                  <span>📄 Tiết kiệm giấy (6 chữ/trang)</span>
                  <span className="text-[10px] font-bold text-zinc-500">12 ô · Điền tự</span>
                </button>
              </div>
            </section>
          )}

          {/* 3. Trang */}
          <section className="bg-white border-2 border-black rounded-lg p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.85)] space-y-3">
            <h3 className="text-sm font-black text-black">Trang</h3>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-700 block">Tiêu đề</label>
              <input
                type="text"
                value={settings.title}
                onChange={(e) => setSettings((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Luyện viết theo thứ tự nét"
                className="w-full px-3 py-2 rounded-xl border-2 border-black/30 focus:border-black bg-[#FAF6EE] focus:bg-white text-xs font-bold text-black focus:outline-none"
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
                className={`w-11 h-6 rounded-full border-2 border-black transition-colors relative ${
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

          {/* 4. Loại ô */}
          <section className="bg-white border-2 border-black rounded-lg p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.85)] space-y-3">
            <h3 className="text-sm font-black text-black">Loại ô</h3>
            <div className="grid grid-cols-5 gap-1.5">
              {GRID_OPTIONS.map((opt) => {
                const active = settings.gridType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSettings((prev) => ({ ...prev, gridType: opt.id }))}
                    className={`p-1.5 rounded-xl border-2 flex flex-col items-center gap-1 transition-all ${
                      active
                        ? 'bg-[#DCFCE7] border-black shadow-[1px_1px_0px_rgba(0,0,0,0.85)]'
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
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-transform ${
                        active ? 'border-black scale-110 shadow-[1.5px_1.5px_0px_#000]' : 'border-black/30'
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

          {/* 5. Bố cục */}
          <section className="bg-white border-2 border-black rounded-lg p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.85)] space-y-3">
            <h3 className="text-sm font-black text-black">Bố cục</h3>

            {/* Số ô mỗi hàng */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-800">Số ô mỗi hàng</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateColumnsPerRow(-1)}
                  disabled={settings.columnsPerRow <= 6}
                  className="w-7 h-7 rounded-lg border-2 border-black bg-[#FAF6EE] hover:bg-white disabled:opacity-35 flex items-center justify-center"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center text-xs font-black font-mono">
                  {settings.columnsPerRow}
                </span>
                <button
                  type="button"
                  onClick={() => updateColumnsPerRow(1)}
                  disabled={settings.columnsPerRow >= 16}
                  className="w-7 h-7 rounded-lg border-2 border-black bg-[#FAF6EE] hover:bg-white disabled:opacity-35 flex items-center justify-center"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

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
                  className="w-7 h-7 rounded-lg border-2 border-black bg-[#FAF6EE] hover:bg-white disabled:opacity-35 flex items-center justify-center"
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
                      traceRows: Math.min(8, prev.traceRows + 1),
                    }))
                  }
                  disabled={settings.traceRows >= 8}
                  className="w-7 h-7 rounded-lg border-2 border-black bg-[#FAF6EE] hover:bg-white disabled:opacity-35 flex items-center justify-center"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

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
                  className="w-7 h-7 rounded-lg border-2 border-black bg-[#FAF6EE] hover:bg-white disabled:opacity-35 flex items-center justify-center"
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
                      blankRows: Math.min(8, prev.blankRows + 1),
                    }))
                  }
                  disabled={settings.blankRows >= 8}
                  className="w-7 h-7 rounded-lg border-2 border-black bg-[#FAF6EE] hover:bg-white disabled:opacity-35 flex items-center justify-center"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Số chữ mờ */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs font-bold text-zinc-800">
                <span>Số chữ mờ mỗi hàng tô</span>
                <span className="font-mono font-black text-black">
                  {settings.traceCountPerRow}/{settings.columnsPerRow}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={settings.columnsPerRow}
                step={1}
                value={settings.traceCountPerRow}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    traceCountPerRow: Number(e.target.value),
                  }))
                }
                className="w-full accent-black cursor-pointer"
              />
            </div>
          </section>

          {/* 6. Chữ */}
          <section className="bg-white border-2 border-black rounded-lg p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.85)] space-y-3">
            <h3 className="text-sm font-black text-black">Chữ</h3>

            {/* Script Style Toggle: Khải thư vs Hành thư */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSettings((prev) => ({ ...prev, scriptStyle: 'khai' }))}
                className={`py-2 px-3 rounded-xl border-2 text-xs font-black transition-all ${
                  settings.scriptStyle === 'khai'
                    ? 'bg-[#DCFCE7] text-black border-black shadow-[1px_1px_0px_rgba(0,0,0,0.85)]'
                    : 'bg-[#FAF6EE] text-zinc-700 border-black/25 hover:border-black'
                }`}
              >
                Khải thư
              </button>
              <button
                type="button"
                onClick={() => setSettings((prev) => ({ ...prev, scriptStyle: 'hanh' }))}
                className={`py-2 px-3 rounded-xl border-2 text-xs font-black transition-all ${
                  settings.scriptStyle === 'hanh'
                    ? 'bg-[#FCE7F3] text-black border-black shadow-[1px_1px_0px_rgba(0,0,0,0.85)]'
                    : 'bg-[#FAF6EE] text-zinc-700 border-black/25 hover:border-black'
                }`}
              >
                Hành thư
              </button>
            </div>

            {/* Sub-font radios under Khải thư */}
            {settings.scriptStyle === 'khai' && (
              <div className="space-y-1.5 bg-[#FAF6EE] p-2.5 rounded-xl border border-black/20">
                <label className="flex items-center gap-2 text-xs font-bold text-black cursor-pointer">
                  <input
                    type="radio"
                    name="khaiFont"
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
                    name="khaiFont"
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

            {/* Kiểu chữ tô */}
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
                      className={`py-1.5 px-2.5 rounded-xl border-2 text-xs font-black transition-all ${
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

            {/* Độ đậm */}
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

            {/* Cỡ chữ */}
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

          {/* 7. Hiển thị & Khôi phục mặc định */}
          <section className="bg-white border-2 border-black rounded-lg p-4 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.85)] space-y-3">
            <h3 className="text-sm font-black text-black">Hiển thị</h3>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-800">Pinyin</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.showPinyin}
                onClick={() =>
                  setSettings((prev) => ({ ...prev, showPinyin: !prev.showPinyin }))
                }
                className={`w-11 h-6 rounded-full border-2 border-black transition-colors relative ${
                  settings.showPinyin ? 'bg-black' : 'bg-zinc-200'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white border border-black transition-transform absolute top-0.5 ${
                    settings.showPinyin ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-800">Hán Việt</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.showHanViet}
                onClick={() =>
                  setSettings((prev) => ({ ...prev, showHanViet: !prev.showHanViet }))
                }
                className={`w-11 h-6 rounded-full border-2 border-black transition-colors relative ${
                  settings.showHanViet ? 'bg-black' : 'bg-zinc-200'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white border border-black transition-transform absolute top-0.5 ${
                    settings.showHanViet ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-800">Nghĩa</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.showMeaning}
                onClick={() =>
                  setSettings((prev) => ({ ...prev, showMeaning: !prev.showMeaning }))
                }
                className={`w-11 h-6 rounded-full border-2 border-black transition-colors relative ${
                  settings.showMeaning ? 'bg-black' : 'bg-zinc-200'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white border border-black transition-transform absolute top-0.5 ${
                    settings.showMeaning ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <div className="pt-2 border-t border-black/10">
              <button
                type="button"
                onClick={handleResetDefaults}
                className="w-full py-2 px-3 rounded-xl border-2 border-black/30 hover:border-black bg-[#FAF6EE] hover:bg-white text-xs font-black text-black flex items-center justify-center gap-1.5 transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Khôi phục mặc định</span>
              </button>
            </div>
          </section>

          {/* Print Hint */}
          <div className="bg-[#DCFCE7]/80 border-2 border-black rounded-lg p-3 text-xs font-bold text-zinc-800 flex items-start gap-2">
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-emerald-900" />
            <span>
              Mẹo: Bấm <strong>In / Lưu PDF</strong> rồi chọn{' '}
              <strong>“Lưu dưới dạng PDF”</strong> trong hộp thoại in của trình duyệt để tải file A4 sắc nét.
            </span>
          </div>
        </aside>
      </div>

      {/* HSK Character Picker Modal */}
      {isHskModalOpen && (
        <div
          className="print-hidden fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setIsHskModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Chọn chữ Hán để tạo file luyện viết"
            className="bg-white border-2 border-black rounded-xl shadow-[3px_3px_0px_rgba(0,0,0,0.85)] w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b-2 border-black bg-[#FAF6EE] flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-black text-black">
                  Chọn chữ Hán để tạo file luyện viết
                </h3>
                <p className="text-xs text-zinc-600 font-semibold">
                  {isYct
                    ? 'Chọn theo từng bài học hoặc từng chữ từ giáo trình YCT 1–6 của Ranxiu'
                    : 'Chọn theo từng bài học hoặc từng chữ từ giáo trình HSK của Ranxiu'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsHskModalOpen(false)}
                className="p-2 rounded-xl border-2 border-black bg-white hover:bg-[#FCE7F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Level Tabs */}
            <div className="px-4 py-3 border-b-2 border-black/10 flex items-center gap-1.5 overflow-x-auto bg-white">
              {pickerLevels.map(({ level, totalChars }) => {
                const active = activePickerLevelData?.level.id === level.id;
                return (
                  <button
                    key={level.id}
                    type="button"
                    onClick={() => setPickerLevelId(level.id)}
                    className={`px-3 py-1.5 rounded-xl border-2 text-xs font-black whitespace-nowrap transition-all ${
                      active
                        ? 'bg-[#DCFCE7] border-black text-black shadow-[1px_1px_0px_rgba(0,0,0,0.85)]'
                        : 'bg-[#FAF6EE] border-black/20 text-zinc-700 hover:border-black'
                    }`}
                  >
                    {level.title} ({totalChars})
                  </button>
                );
              })}
            </div>

            {/* Lesson List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {!activePickerLevelData || activePickerLevelData.lessonGroups.length === 0 ? (
                <div className="text-center py-12 text-xs font-bold text-zinc-500">
                  Cấp độ này hiện chưa có bài học từ vựng. Bạn có thể tạo bài mới hoặc nhập chữ trực tiếp.
                </div>
              ) : (
                activePickerLevelData.lessonGroups.map(({ id, title, chars }) => {
                  const allSelected = chars.every((ch) => pickerSelectedChars.includes(ch));
                  return (
                    <div
                      key={id}
                      className="border-2 border-black/20 rounded-lg p-3.5 bg-[#FAF6EE]/40 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-black text-xs sm:text-sm text-black">
                          {title}{' '}
                          <span className="text-zinc-500 font-bold">({chars.length})</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => togglePickerLesson(chars)}
                          className={`px-2.5 py-1 rounded-lg border-2 text-[11px] font-black transition-all ${
                            allSelected
                              ? 'bg-black text-white border-black'
                              : 'bg-white text-black border-black/40 hover:border-black'
                          }`}
                        >
                          {allSelected ? 'Bỏ chọn bài' : 'Chọn cả bài'}
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {chars.map((ch) => {
                          const selected = pickerSelectedChars.includes(ch);
                          return (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => togglePickerChar(ch)}
                              className={`w-10 h-10 rounded-xl border-2 font-hanzi text-xl flex items-center justify-center transition-all ${
                                selected
                                  ? 'bg-[#DCFCE7] border-black text-black shadow-[1px_1px_0px_rgba(0,0,0,0.85)]'
                                  : 'bg-white border-black/20 text-zinc-700 hover:border-black'
                              }`}
                            >
                              {ch}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t-2 border-black bg-[#FAF6EE] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-black text-black">
                <span>Đã chọn: {pickerSelectedChars.length} chữ</span>
                {activePickerLevelData && activePickerLevelData.totalChars > 0 && (
                  <button
                    type="button"
                    onClick={handleSelectAllInLevel}
                    className="px-2.5 py-1 rounded-lg bg-white border border-black text-[11px] font-bold hover:bg-[#DCFCE7]"
                  >
                    Chọn tất cả cấp này
                  </button>
                )}
                {pickerSelectedChars.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPickerSelectedChars([])}
                    className="px-2.5 py-1 rounded-lg bg-white border border-black/30 text-[11px] font-bold text-red-600 hover:bg-red-50"
                  >
                    Bỏ chọn hết
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={pickerSelectedChars.length === 0}
                onClick={applyPickerSelection}
                className="cute-btn px-4 py-2 rounded-xl bg-black hover:bg-zinc-800 disabled:opacity-40 text-white text-xs font-black"
              >
                Tạo file ({pickerSelectedChars.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
