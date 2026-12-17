import { Lesson } from '../types';

export interface HanziStrokeData {
  strokes: string[];
  medians: number[][][];
}

export interface CharMeta {
  pinyin: string;
  hanViet: string;
  meaning: string;
}

const strokeDataCache = new Map<string, HanziStrokeData | null>();
const inflightRequests = new Map<string, Promise<HanziStrokeData | null>>();

/**
 * Fetch stroke vector paths from hanzi-writer-data CDN with in-memory caching.
 */
export async function loadHanziStrokeData(char: string): Promise<HanziStrokeData | null> {
  if (!char) return null;
  if (strokeDataCache.has(char)) {
    return strokeDataCache.get(char) ?? null;
  }
  const existing = inflightRequests.get(char);
  if (existing) return existing;

  const promise = fetch(
    `https://cdn.jsdelivr.net/npm/hanzi-writer-data@latest/${encodeURIComponent(char)}.json`
  )
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json && Array.isArray(json.strokes)) {
        const data: HanziStrokeData = {
          strokes: json.strokes,
          medians: Array.isArray(json.medians) ? json.medians : [],
        };
        strokeDataCache.set(char, data);
        return data;
      }
      strokeDataCache.set(char, null);
      return null;
    })
    .catch(() => {
      strokeDataCache.set(char, null);
      return null;
    })
    .finally(() => {
      inflightRequests.delete(char);
    });

  inflightRequests.set(char, promise);
  return promise;
}

export function getCachedStrokeData(char: string): HanziStrokeData | null | undefined {
  return strokeDataCache.get(char);
}

/**
 * Extract unique CJK unified ideographs preserving first-seen order.
 */
export function extractUniqueHanzi(input: string): string[] {
  const matches = input.match(/[\u4e00-\u9fff]/g);
  if (!matches) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const ch of matches) {
    if (!seen.has(ch)) {
      seen.add(ch);
      result.push(ch);
    }
  }
  return result;
}

/**
 * Built-in fallback dictionary for common Hanzi (including default sample characters
 * and high-frequency HSK 1-3 characters) when not matched as single-char cards in lessons.
 */
const COMMON_HANZI_DICT: Record<string, CharMeta> = {
  永: { pinyin: 'yǒng', hanViet: 'vĩnh', meaning: 'Mãi mãi, vĩnh viễn' },
  远: { pinyin: 'yuǎn', hanViet: 'viễn', meaning: 'Xa, xa xôi' },
  学: { pinyin: 'xué', hanViet: 'học', meaning: 'Học, học tập' },
  习: { pinyin: 'xí', hanViet: 'tập', meaning: 'Ôn tập, luyện tập' },
  汉: { pinyin: 'hàn', hanViet: 'hán', meaning: 'Hán (tiếng Hán, dân tộc Hán)' },
  字: { pinyin: 'zì', hanViet: 'tự', meaning: 'Chữ, văn tự' },
  你: { pinyin: 'nǐ', hanViet: 'nễ', meaning: 'Bạn, cậu (ngôi thứ hai)' },
  您: { pinyin: 'nín', hanViet: 'nẫm', meaning: 'Ngài, ông, bà, thầy/cô (kính xưng)' },
  好: { pinyin: 'hǎo', hanViet: 'hảo', meaning: 'Tốt, khỏe, thích hợp' },
  中: { pinyin: 'zhōng', hanViet: 'trung', meaning: 'Ở giữa, bên trong, trung tâm' },
  国: { pinyin: 'guó', hanViet: 'quốc', meaning: 'Đất nước, quốc gia' },
  世: { pinyin: 'shì', hanViet: 'thế', meaning: 'Đời, thế giới, thế hệ' },
  界: { pinyin: 'jiè', hanViet: 'giới', meaning: 'Giới hạn, ranh giới, thế giới' },
  我: { pinyin: 'wǒ', hanViet: 'ngã', meaning: 'Tôi, tớ, mình' },
  们: { pinyin: 'men', hanViet: 'môn', meaning: 'Các, chúng (hậu tố chỉ số nhiều)' },
  他: { pinyin: 'tā', hanViet: 'tha', meaning: 'Anh ấy, ông ấy' },
  她: { pinyin: 'tā', hanViet: 'tha', meaning: 'Cô ấy, chị ấy, bà ấy' },
  人: { pinyin: 'rén', hanViet: 'nhân', meaning: 'Người, con người' },
  大: { pinyin: 'dà', hanViet: 'đại', meaning: 'To, lớn' },
  小: { pinyin: 'xiǎo', hanViet: 'tiểu', meaning: 'Nhỏ, bé' },
  家: { pinyin: 'jiā', hanViet: 'gia', meaning: 'Nhà, gia đình' },
  老: { pinyin: 'lǎo', hanViet: 'lão', meaning: 'Già, cũ, thầy (trong 老师)' },
  师: { pinyin: 'shī', hanViet: 'sư', meaning: 'Thầy, sư phụ' },
  生: { pinyin: 'shēng', hanViet: 'sinh', meaning: 'Sinh ra, sống, học sinh' },
  谢: { pinyin: 'xiè', hanViet: 'tạ', meaning: 'Cảm ơn, tạ ơn' },
  再: { pinyin: 'zài', hanViet: 'tái', meaning: 'Lại, lần nữa' },
  见: { pinyin: 'jiàn', hanViet: 'kiến', meaning: 'Gặp, thấy' },
  请: { pinyin: 'qǐng', hanViet: 'thỉnh', meaning: 'Mời, xin' },
  问: { pinyin: 'wèn', hanViet: 'vấn', meaning: 'Hỏi' },
  叫: { pinyin: 'jiào', hanViet: 'khiếu', meaning: 'Gọi, tên là' },
  什: { pinyin: 'shén', hanViet: 'thập', meaning: 'Cái gì (trong 什么)' },
  么: { pinyin: 'me', hanViet: 'ma', meaning: 'Trợ từ (trong 什么, 怎么)' },
  名: { pinyin: 'míng', hanViet: 'danh', meaning: 'Tên, danh tiếng' },
  是: { pinyin: 'shì', hanViet: 'thị', meaning: 'Là, đúng' },
  不: { pinyin: 'bù', hanViet: 'bất', meaning: 'Không, chẳng' },
  的: { pinyin: 'de', hanViet: 'đích', meaning: 'Của (trợ từ kết cấu)' },
  吗: { pinyin: 'ma', hanViet: 'ma', meaning: 'Không, à (trợ từ nghi vấn)' },
  呢: { pinyin: 'ne', hanViet: 'ni', meaning: 'Thế, nhé, còn... thì sao' },
  很: { pinyin: 'hěn', hanViet: 'ngận', meaning: 'Rất' },
  爱: { pinyin: 'ài', hanViet: 'ái', meaning: 'Yêu, thích' },
  吃: { pinyin: 'chī', hanViet: 'ngật', meaning: 'Ăn' },
  喝: { pinyin: 'hē', hanViet: 'hát', meaning: 'Uống' },
  水: { pinyin: 'shuǐ', hanViet: 'thủy', meaning: 'Nước' },
  茶: { pinyin: 'chá', hanViet: 'trà', meaning: 'Trà, chè' },
  书: { pinyin: 'shū', hanViet: 'thư', meaning: 'Sách' },
  写: { pinyin: 'xiě', hanViet: 'tả', meaning: 'Viết' },
  读: { pinyin: 'dú', hanViet: 'độc', meaning: 'Đọc' },
  说: { pinyin: 'shuō', hanViet: 'thuyết', meaning: 'Nói' },
  听: { pinyin: 'tīng', hanViet: 'thính', meaning: 'Nghe' },
  看: { pinyin: 'kàn', hanViet: 'khán', meaning: 'Nhìn, xem, đọc' },
  天: { pinyin: 'tiān', hanViet: 'thiên', meaning: 'Trời, ngày' },
  年: { pinyin: 'nián', hanViet: 'niên', meaning: 'Năm' },
  月: { pinyin: 'yuè', hanViet: 'nguyệt', meaning: 'Tháng, mặt trăng' },
  日: { pinyin: 'rì', hanViet: 'nhật', meaning: 'Ngày, mặt trời' },
  一: { pinyin: 'yī', hanViet: 'nhất', meaning: 'Một (số 1)' },
  二: { pinyin: 'èr', hanViet: 'nhị', meaning: 'Hai (số 2)' },
  三: { pinyin: 'sān', hanViet: 'tam', meaning: 'Ba (số 3)' },
  四: { pinyin: 'sì', hanViet: 'tứ', meaning: 'Bốn (số 4)' },
  五: { pinyin: 'wǔ', hanViet: 'ngũ', meaning: 'Năm (số 5)' },
  六: { pinyin: 'liù', hanViet: 'lục', meaning: 'Sáu (số 6)' },
  七: { pinyin: 'qī', hanViet: 'thất', meaning: 'Bảy (số 7)' },
  八: { pinyin: 'bā', hanViet: 'bát', meaning: 'Tám (số 8)' },
  九: { pinyin: 'jiǔ', hanViet: 'cửu', meaning: 'Chín (số 9)' },
  十: { pinyin: 'shí', hanViet: 'thập', meaning: 'Mười (số 10)' },
  心: { pinyin: 'xīn', hanViet: 'tâm', meaning: 'Tim, lòng, tâm trí' },
  手: { pinyin: 'shǒu', hanViet: 'thủ', meaning: 'Tay' },
  口: { pinyin: 'kǒu', hanViet: 'khẩu', meaning: 'Miệng, nhân khẩu' },
  山: { pinyin: 'shān', hanViet: 'sơn', meaning: 'Núi' },
  木: { pinyin: 'mù', hanViet: 'mộc', meaning: 'Gỗ, cây' },
  火: { pinyin: 'huǒ', hanViet: 'hỏa', meaning: 'Lửa' },
  土: { pinyin: 'tǔ', hanViet: 'thổ', meaning: 'Đất' },
  上: { pinyin: 'shàng', hanViet: 'thượng', meaning: 'Trên, lên' },
  下: { pinyin: 'xià', hanViet: 'hạ', meaning: 'Dưới, xuống' },
  来: { pinyin: 'lái', hanViet: 'lai', meaning: 'Đến, tới' },
  去: { pinyin: 'qù', hanViet: 'khứ', meaning: 'Đi' },
  有: { pinyin: 'yǒu', hanViet: 'hữu', meaning: 'Có' },
  没: { pinyin: 'méi', hanViet: 'một', meaning: 'Không có, chưa' },
  在: { pinyin: 'zài', hanViet: 'tại', meaning: 'Ở, đang' },
  这: { pinyin: 'zhè', hanViet: 'giá', meaning: 'Này, đây' },
  那: { pinyin: 'nà', hanViet: 'na', meaning: 'Kia, đó' },
  哪: { pinyin: 'nǎ', hanViet: 'na', meaning: 'Nào, đâu' },
  谁: { pinyin: 'shéi', hanViet: 'thùy', meaning: 'Ai' },
  几: { pinyin: 'jǐ', hanViet: 'kỷ', meaning: 'Mấy, vài' },
  多: { pinyin: 'duō', hanViet: 'đa', meaning: 'Nhiều' },
  少: { pinyin: 'shǎo', hanViet: 'thiểu', meaning: 'Ít' },
  今: { pinyin: 'jīn', hanViet: 'kim', meaning: 'Nay, hiện tại' },
  明: { pinyin: 'míng', hanViet: 'minh', meaning: 'Sáng, rõ, mai' },
  昨: { pinyin: 'zuó', hanViet: 'tạc', meaning: 'Hôm qua' },
  点: { pinyin: 'diǎn', hanViet: 'điểm', meaning: 'Giờ, điểm, chút' },
  分: { pinyin: 'fēn', hanViet: 'phân', meaning: 'Phút, chia, điểm' },
  语: { pinyin: 'yǔ', hanViet: 'ngữ', meaning: 'Ngôn ngữ, tiếng nói' },
  文: { pinyin: 'wén', hanViet: 'văn', meaning: 'Văn, chữ viết' },
  朋: { pinyin: 'péng', hanViet: 'bằng', meaning: 'Bạn bè (trong 朋友)' },
  友: { pinyin: 'yǒu', hanViet: 'hữu', meaning: 'Bạn, hữu nghị' },
  高: { pinyin: 'gāo', hanViet: 'cao', meaning: 'Cao' },
  兴: { pinyin: 'xìng', hanViet: 'hứng', meaning: 'Hứng thú, vui vẻ' },
  认: { pinyin: 'rèn', hanViet: 'nhận', meaning: 'Nhận biết, quen biết' },
  识: { pinyin: 'shí', hanViet: 'thức', meaning: 'Biết, nhận thức' },
  喜: { pinyin: 'xǐ', hanViet: 'hỷ', meaning: 'Vui, thích' },
  欢: { pinyin: 'huān', hanViet: 'hoan', meaning: 'Vui vẻ, hoan nghênh' },
  想: { pinyin: 'xiǎng', hanViet: 'tưởng', meaning: 'Muốn, nhớ, nghĩ' },
  要: { pinyin: 'yào', hanViet: 'yếu', meaning: 'Muốn, cần, phải' },
  会: { pinyin: 'huì', hanViet: 'hội', meaning: 'Biết, sẽ, cuộc họp' },
  能: { pinyin: 'néng', hanViet: 'năng', meaning: 'Có thể, năng lực' },
  做: { pinyin: 'zuò', hanViet: 'tác', meaning: 'Làm' },
  工: { pinyin: 'gōng', hanViet: 'công', meaning: 'Công việc, thợ' },
  作: { pinyin: 'zuò', hanViet: 'tác', meaning: 'Làm, tác phẩm' },
  买: { pinyin: 'mǎi', hanViet: 'mãi', meaning: 'Mua' },
  卖: { pinyin: 'mài', hanViet: 'mại', meaning: 'Bán' },
  钱: { pinyin: 'qián', hanViet: 'tiền', meaning: 'Tiền' },
};

/**
 * Build a fast character metadata lookup map from all loaded Ranxiu lessons + fallback dictionary.
 * Exact single-character flashcards take priority; multi-character flashcards can also contribute
 * syllable-aligned pinyin and Hán-Việt when a character isn't already known.
 */
export function buildCharMetadataIndex(lessons: Lesson[]): Record<string, CharMeta> {
  const index: Record<string, CharMeta> = { ...COMMON_HANZI_DICT };

  // First pass: exact single-character flashcards from curriculum (highest precision for HSK lessons)
  for (const lesson of lessons) {
    for (const card of lesson.flashcards || []) {
      const clean = card.hanzi.replace(/\([^)]*\)/g, '').trim();
      const chars = clean.match(/[\u4e00-\u9fff]/g) || [];
      if (chars.length === 1) {
        const ch = chars[0];
        index[ch] = {
          pinyin: card.pinyin.trim(),
          hanViet: (card.hanViet || index[ch]?.hanViet || '').trim(),
          meaning: card.meaning.trim(),
        };
      }
    }
  }

  // Second pass: derive pinyin / Hán-Việt / context meaning from multi-character cards if char still missing
  for (const lesson of lessons) {
    for (const card of lesson.flashcards || []) {
      const clean = card.hanzi.replace(/\([^)]*\)/g, '').trim();
      const chars = clean.match(/[\u4e00-\u9fff]/g) || [];
      if (chars.length <= 1) continue;

      const pinyinTokens = card.pinyin
        .replace(/[.,!?，。！？()（）]/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean);
      const hvTokens = (card.hanViet || '')
        .replace(/[.,!?，。！？()（）]/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean);

      chars.forEach((ch, idx) => {
        if (!index[ch]) {
          const guessedPinyin =
            pinyinTokens.length === chars.length ? pinyinTokens[idx] : '';
          const guessedHv =
            hvTokens.length === chars.length ? hvTokens[idx].toLowerCase() : '';
          index[ch] = {
            pinyin: guessedPinyin,
            hanViet: guessedHv,
            meaning: `Trong “${clean}”: ${card.meaning}`,
          };
        }
      });
    }
  }

  return index;
}
