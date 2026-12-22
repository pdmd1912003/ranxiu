import React, { useEffect, useRef, useMemo, useCallback, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import { ExternalLink } from 'lucide-react';

interface SequentialHanziWriterProps {
  hanzi: string;
  pinyin?: string;
  hanViet?: string;
  showPinyin?: boolean;
  isActive: boolean;
  startDelayMs?: number;
  replayTick?: number;
  isLarge?: boolean;
  onInspectChar?: (char: string) => void;
}

export const SequentialHanziWriter: React.FC<SequentialHanziWriterProps> = ({
  hanzi,
  pinyin,
  hanViet,
  showPinyin = true,
  isActive,
  startDelayMs = 260,
  replayTick = 0,
  isLarge = false,
  onInspectChar,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const containerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const writersRef = useRef<HanziWriter[]>([]);
  const runIdRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sleepResolveRef = useRef<((ok: boolean) => void) | null>(null);
  const prevReplayTickRef = useRef(replayTick);

  const cleanHanzi = useMemo(
    () => hanzi.replace(/\([^)]*\)/g, '').replace(/（[^）]*）/g, '').trim(),
    [hanzi]
  );

  const cjkChars = useMemo(() => {
    if (!cleanHanzi) return [];
    const matched = cleanHanzi.match(/[\u4e00-\u9fff]/g);
    return matched ? matched : [];
  }, [cleanHanzi]);

  // Căn từng âm tiết Pinyin / Hán Việt khớp với từng ô chữ Hán khi số lượng trùng khớp
  const alignedPinyin = useMemo(() => {
    if (!pinyin || cjkChars.length === 0) return null;
    const parts = pinyin
      .replace(/[.,!?，。！？]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    return parts.length === cjkChars.length ? parts : null;
  }, [pinyin, cjkChars.length]);

  const alignedHanViet = useMemo(() => {
    if (!hanViet || cjkChars.length === 0) return null;
    const parts = hanViet
      .replace(/[,/]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    return parts.length === cjkChars.length ? parts : null;
  }, [hanViet, cjkChars.length]);

  const boxSize = useMemo(() => {
    const count = cjkChars.length;
    const scale = isLarge ? 1.15 : 1;
    let base = 140;
    if (count === 2) base = 128;
    else if (count === 3) base = 108;
    else if (count === 4) base = 90;
    else if (count >= 5) base = 76;
    const size = Math.round(base * scale);
    return { w: size, h: size };
  }, [cjkChars.length, isLarge]);

  const cancelPendingSleep = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (sleepResolveRef.current) {
      sleepResolveRef.current(false);
      sleepResolveRef.current = null;
    }
  }, []);

  const waitFor = useCallback(
    (ms: number, runId: number): Promise<boolean> =>
      new Promise((resolve) => {
        if (runIdRef.current !== runId) {
          resolve(false);
          return;
        }
        cancelPendingSleep();
        sleepResolveRef.current = resolve;
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          sleepResolveRef.current = null;
          resolve(runIdRef.current === runId);
        }, ms);
      }),
    [cancelPendingSleep]
  );

  const runSequential = useCallback(
    async (writers: HanziWriter[], initialDelay: number) => {
      const runId = ++runIdRef.current;
      cancelPendingSleep();

      if (writers.length === 0) {
        setIsLoading(false);
        return;
      }

      await Promise.allSettled(writers.map((w) => w.getCharacterData()));
      if (runIdRef.current !== runId) return;
      setIsLoading(false);

      if (initialDelay > 0) {
        const ok = await waitFor(initialDelay, runId);
        if (!ok) return;
      }

      while (runIdRef.current === runId) {
        await Promise.allSettled(
          writers.map((w) => w.hideCharacter({ duration: 0 }))
        );
        if (runIdRef.current !== runId) return;

        for (let i = 0; i < writers.length; i++) {
          if (runIdRef.current !== runId) return;
          try {
            const res = await writers[i].animateCharacter();
            if (runIdRef.current !== runId) return;
            if (res && typeof res === 'object' && 'canceled' in res && res.canceled) {
              return;
            }
          } catch {
            // Bỏ qua nếu chữ không có dữ liệu nét viết để tiếp tục chữ kế tiếp
          }

          if (i < writers.length - 1) {
            const ok = await waitFor(280, runId);
            if (!ok) return;
          }
        }

        const shouldLoop = await waitFor(1600, runId);
        if (!shouldLoop) return;
      }
    },
    [cancelPendingSleep, waitFor]
  );

  // Khởi tạo sẵn các HanziWriter (chỉ hiện khung nét mờ, chưa chạy cho đến khi isActive = true)
  useEffect(() => {
    runIdRef.current += 1;
    cancelPendingSleep();
    writersRef.current = [];

    if (cjkChars.length === 0) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const writers: HanziWriter[] = [];

    cjkChars.forEach((char, idx) => {
      const container = containerRefs.current[idx];
      if (!container) return;
      container.innerHTML = '';

      try {
        const writer = HanziWriter.create(container, char, {
          width: boxSize.w,
          height: boxSize.h,
          padding: Math.max(8, Math.floor(boxSize.w * 0.08)),
          strokeColor: '#1a1a1a',
          outlineColor: '#e4e4e7',
          showOutline: true,
          showCharacter: false,
          strokeAnimationSpeed: 1,
          delayBetweenStrokes: 260,
          delayBetweenLoops: 1600,
          drawingColor: '#10b981',
          highlightColor: '#10b981',
          charDataLoader: (charToLoad, onComplete, onError) => {
            fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data@latest/${encodeURIComponent(charToLoad)}.json`)
              .then((r) => {
                if (!r.ok) throw new Error('Not found');
                return r.json();
              })
              .then((data) => onComplete(data))
              .catch(() => {
                if (onError) onError();
              });
          },
        });
        writers.push(writer);
      } catch (err) {
        console.warn('HanziWriter init error for char:', char, err);
      }
    });

    writersRef.current = writers;

    Promise.allSettled(writers.map((w) => w.getCharacterData())).then(() => {
      setIsLoading(false);
    });

    return () => {
      runIdRef.current += 1;
      cancelPendingSleep();
      writers.forEach((w) => {
        try {
          w.pauseAnimation();
        } catch {
          //
        }
      });
      writersRef.current = [];
    };
  }, [cjkChars, boxSize, cancelPendingSleep]);

  // Chạy tuần tự khi mặt sau đang mở (isActive) hoặc khi bấm phát lại (replayTick)
  useEffect(() => {
    const isManualReplay = replayTick !== prevReplayTickRef.current;
    prevReplayTickRef.current = replayTick;

    if (!isActive) {
      runIdRef.current += 1;
      cancelPendingSleep();
      writersRef.current.forEach((w) => {
        try {
          w.hideCharacter({ duration: 0 });
        } catch {
          //
        }
      });
      return;
    }

    runSequential(writersRef.current, isManualReplay ? 0 : startDelayMs);
  }, [isActive, replayTick, cjkChars, boxSize, startDelayMs, runSequential, cancelPendingSleep]);

  if (cjkChars.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-2">
        <div className="font-hanzi text-5xl text-black">{cleanHanzi || hanzi}</div>
        {showPinyin && pinyin && (
          <span className="font-mono text-sm font-black px-3 py-0.5 rounded-lg bg-[#DCFCE7] border border-black/40 text-emerald-950">
            {pinyin}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2.5 w-full">
      {/* Pinyin tổng phía trên nếu không khớp 1-1 số âm tiết với số chữ Hán */}
      {showPinyin && pinyin && !alignedPinyin && (
        <span className="font-mono text-sm sm:text-base font-black px-3 py-0.5 rounded-lg bg-[#DCFCE7] border border-black/40 text-emerald-950">
          {pinyin}
        </span>
      )}

      {/* Các ô Mễ tự chạy tuần tự từng chữ */}
      <div className="relative flex flex-wrap items-start justify-center gap-3 sm:gap-4">
        {isLoading && isActive && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/75 z-10 rounded-lg">
            <div className="w-6 h-6 border-3 border-zinc-200 border-t-black rounded-full animate-spin" />
          </div>
        )}

        {cjkChars.map((char, idx) => (
          <div key={`${char}-${idx}`} className="flex flex-col items-center gap-1.5">
            {/* Pinyin của từng chữ */}
            {showPinyin && alignedPinyin && (
              <span className="font-mono text-sm sm:text-base font-extrabold text-emerald-950 bg-[#DCFCE7]/85 px-2.5 py-0.5 rounded-md border border-black/30 leading-tight">
                {alignedPinyin[idx]}
              </span>
            )}

            {/* Ô Mễ tự (Tianzige) */}
            <div
              className="relative border-2 border-black rounded-lg overflow-hidden bg-[#FAF6EE]/60 shadow-[1.5px_1.5px_0px_rgba(0,0,0,0.85)]"
              style={{ width: boxSize.w, height: boxSize.h }}
            >
              {/* Lưới ô mễ tự */}
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                style={{ opacity: 0.16 }}
              >
                <line
                  x1="0"
                  y1={boxSize.h / 2}
                  x2={boxSize.w}
                  y2={boxSize.h / 2}
                  stroke="#000000"
                  strokeWidth="1.2"
                  strokeDasharray="4,4"
                />
                <line
                  x1={boxSize.w / 2}
                  y1="0"
                  x2={boxSize.w / 2}
                  y2={boxSize.h}
                  stroke="#000000"
                  strokeWidth="1.2"
                  strokeDasharray="4,4"
                />
                <line
                  x1="0"
                  y1="0"
                  x2={boxSize.w}
                  y2={boxSize.h}
                  stroke="#000000"
                  strokeWidth="0.8"
                  strokeDasharray="3,6"
                />
                <line
                  x1={boxSize.w}
                  y1="0"
                  x2="0"
                  y2={boxSize.h}
                  stroke="#000000"
                  strokeWidth="0.8"
                  strokeDasharray="3,6"
                />
              </svg>

              {/* Nút mở xem chi tiết nét viết 1 chữ */}
              {onInspectChar && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onInspectChar(char);
                  }}
                  title={`Xem chi tiết nét viết chữ "${char}"`}
                  className="absolute top-1 right-1 z-10 p-1 rounded-md bg-white/85 hover:bg-[#DCFCE7] border border-black/25 text-zinc-600 hover:text-black transition-colors"
                >
                  <ExternalLink className="w-3 h-3" />
                </button>
              )}

              {/* Container của HanziWriter */}
              <div
                ref={(el) => {
                  containerRefs.current[idx] = el;
                }}
              />
            </div>

            {/* Âm Hán Việt từng chữ */}
            {alignedHanViet && (
              <span className="text-[11px] font-black uppercase tracking-wider text-zinc-500 leading-tight">
                {alignedHanViet[idx]}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Hán Việt tổng phía dưới nếu không khớp 1-1 số âm tiết */}
      {hanViet && !alignedHanViet && (
        <span className="text-xs font-bold text-black px-2.5 py-0.5 rounded-lg bg-[#FCE7F3] border border-black/30">
          Hán Việt: {hanViet}
        </span>
      )}
    </div>
  );
};
