import { Lesson } from '../types';
import { YctLesson } from '../yct/yctTypes';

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
  // YCT 1–6 core kid-friendly characters
  爸: { pinyin: 'bà', hanViet: 'bá', meaning: 'Bố, ba' },
  妈: { pinyin: 'mā', hanViet: 'mẫu', meaning: 'Mẹ, má' },
  哥: { pinyin: 'gē', hanViet: 'ca', meaning: 'Anh trai' },
  姐: { pinyin: 'jiě', hanViet: 'tỷ', meaning: 'Chị gái' },
  弟: { pinyin: 'dì', hanViet: 'đệ', meaning: 'Em trai' },
  妹: { pinyin: 'mèi', hanViet: 'muội', meaning: 'Em gái' },
  爷: { pinyin: 'yé', hanViet: 'gia', meaning: 'Ông nội' },
  奶: { pinyin: 'nǎi', hanViet: 'nãi', meaning: 'Bà nội, sữa' },
  星: { pinyin: 'xīng', hanViet: 'tinh', meaning: 'Ngôi sao, tuần (星期)' },
  期: { pinyin: 'qī', hanViet: 'kỳ', meaning: 'Kỳ, tuần (星期)' },
  岁: { pinyin: 'suì', hanViet: 'tuế', meaning: 'Tuổi' },
  号: { pinyin: 'hào', hanViet: 'hiệu', meaning: 'Ngày, số hiệu' },
  个: { pinyin: 'gè', hanViet: 'cá', meaning: 'Cái, chiếc, người (lượng từ)' },
  只: { pinyin: 'zhī', hanViet: 'chích', meaning: 'Con (lượng từ cho động vật)' },
  条: { pinyin: 'tiáo', hanViet: 'điều', meaning: 'Con, sợi, cái (lượng từ)' },
  本: { pinyin: 'běn', hanViet: 'bản', meaning: 'Quyển, cuốn (lượng từ)' },
  和: { pinyin: 'hé', hanViet: 'hòa', meaning: 'Và, cùng với' },
  也: { pinyin: 'yě', hanViet: 'dã', meaning: 'Cũng' },
  都: { pinyin: 'dōu', hanViet: 'đô', meaning: 'Đều, tất cả' },
  了: { pinyin: 'le', hanViet: 'liễu', meaning: 'Rồi (trợ từ)' },
  呀: { pinyin: 'ya', hanViet: 'nha', meaning: 'À, nhé (trợ từ ngữ khí)' },
  真: { pinyin: 'zhēn', hanViet: 'chân', meaning: 'Thật, thật là' },
  漂: { pinyin: 'piào', hanViet: 'phiêu', meaning: 'Đẹp (trong 漂亮)' },
  亮: { pinyin: 'liàng', hanViet: 'lượng', meaning: 'Sáng, đẹp (trong 漂亮)' },
  长: { pinyin: 'cháng', hanViet: 'trường', meaning: 'Dài' },
  猫: { pinyin: 'māo', hanViet: 'miêu', meaning: 'Con mèo' },
  狗: { pinyin: 'gǒu', hanViet: 'cẩu', meaning: 'Con chó' },
  鸟: { pinyin: 'niǎo', hanViet: 'điểu', meaning: 'Con chim' },
  鱼: { pinyin: 'yú', hanViet: 'ngư', meaning: 'Con cá' },
  兔: { pinyin: 'tù', hanViet: 'thố', meaning: 'Con thỏ' },
  牛: { pinyin: 'niú', hanViet: 'ngưu', meaning: 'Con bò, con trâu' },
  羊: { pinyin: 'yáng', hanViet: 'dương', meaning: 'Con cừu, con dê' },
  鼠: { pinyin: 'shǔ', hanViet: 'thử', meaning: 'Con chuột' },
  虎: { pinyin: 'hǔ', hanViet: 'hổ', meaning: 'Con hổ' },
  龙: { pinyin: 'lóng', hanViet: 'long', meaning: 'Con rồng' },
  蛇: { pinyin: 'shé', hanViet: 'xà', meaning: 'Con rắn' },
  马: { pinyin: 'mǎ', hanViet: 'mã', meaning: 'Con ngựa' },
  猴: { pinyin: 'hóu', hanViet: 'hầu', meaning: 'Con khỉ' },
  鸡: { pinyin: 'jī', hanViet: 'kê', meaning: 'Con gà' },
  猪: { pinyin: 'zhū', hanViet: 'trư', meaning: 'Con lợn, heo' },
  熊: { pinyin: 'xióng', hanViet: 'hùng', meaning: 'Con gấu' },
  眼: { pinyin: 'yǎn', hanViet: 'nhãn', meaning: 'Mắt (trong 眼睛)' },
  睛: { pinyin: 'jīng', hanViet: 'tinh', meaning: 'Tròng mắt (trong 眼睛)' },
  头: { pinyin: 'tóu', hanViet: 'đầu', meaning: 'Đầu' },
  发: { pinyin: 'fa', hanViet: 'phát', meaning: 'Tóc (trong 头发)' },
  鼻: { pinyin: 'bí', hanViet: 'tỵ', meaning: 'Mũi (trong 鼻子)' },
  子: { pinyin: 'zi', hanViet: 'tử', meaning: 'Con, hậu tố danh từ' },
  耳: { pinyin: 'ěr', hanViet: 'nhĩ', meaning: 'Tai (trong 耳朵)' },
  朵: { pinyin: 'duo', hanViet: 'đóa', meaning: 'Đóa hoa, tai (trong 耳朵)' },
  嘴: { pinyin: 'zuǐ', hanViet: 'chủy', meaning: 'Miệng' },
  腿: { pinyin: 'tuǐ', hanViet: 'thối', meaning: 'Chân, đùi' },
  脚: { pinyin: 'jiǎo', hanViet: 'cước', meaning: 'Bàn chân' },
  尾: { pinyin: 'wěi', hanViet: 'vĩ', meaning: 'Đuôi (trong 尾巴)' },
  巴: { pinyin: 'ba', hanViet: 'ba', meaning: 'Đuôi (trong 尾巴)' },
  肩: { pinyin: 'jiān', hanViet: 'kiên', meaning: 'Vai (trong 肩膀)' },
  膀: { pinyin: 'bǎng', hanViet: 'bảng', meaning: 'Vai, cánh (trong 肩膀)' },
  膝: { pinyin: 'xī', hanViet: 'tất', meaning: 'Đầu gối (trong 膝盖)' },
  盖: { pinyin: 'gài', hanViet: 'cái', meaning: 'Che đậy, đầu gối (trong 膝盖)' },
  儿: { pinyin: 'ér', hanViet: 'nhi', meaning: 'Trẻ em, âm uốn lưỡi' },
  身: { pinyin: 'shēn', hanViet: 'thân', meaning: 'Thân thể, cơ thể' },
  体: { pinyin: 'tǐ', hanViet: 'thể', meaning: 'Thể chất, cơ thể' },
  百: { pinyin: 'bǎi', hanViet: 'bách', meaning: 'Trăm (100)' },
  找: { pinyin: 'zhǎo', hanViet: 'trảo', meaning: 'Tìm, tìm kiếm' },
  到: { pinyin: 'dào', hanViet: 'đáo', meaning: 'Đến, tới' },
  回: { pinyin: 'huí', hanViet: 'hồi', meaning: 'Về, quay lại' },
  画: { pinyin: 'huà', hanViet: 'họa', meaning: 'Vẽ, bức tranh' },
  跳: { pinyin: 'tiào', hanViet: 'khiêu', meaning: 'Nhảy' },
  舞: { pinyin: 'wǔ', hanViet: 'vũ', meaning: 'Múa, khiêu vũ' },
  睡: { pinyin: 'shuì', hanViet: 'thụy', meaning: 'Ngủ' },
  现: { pinyin: 'xiàn', hanViet: 'hiện', meaning: 'Hiện tại (trong 现在)' },
  早: { pinyin: 'zǎo', hanViet: 'tảo', meaning: 'Sớm, buổi sáng' },
  晚: { pinyin: 'wǎn', hanViet: 'vãn', meaning: 'Muộn, buổi tối' },
  太: { pinyin: 'tài', hanViet: 'thái', meaning: 'Quá, lắm' },
  极: { pinyin: 'jí', hanViet: 'cực', meaning: 'Cực kỳ, vô cùng' },
  商: { pinyin: 'shāng', hanViet: 'thương', meaning: 'Thương mại, cửa hàng' },
  店: { pinyin: 'diàn', hanViet: 'điếm', meaning: 'Cửa hàng, tiệm' },
  校: { pinyin: 'xiào', hanViet: 'hiệu', meaning: 'Trường học (trong 学校)' },
  医: { pinyin: 'yī', hanViet: 'y', meaning: 'Y học, bác sĩ' },
  院: { pinyin: 'yuàn', hanViet: 'viện', meaning: 'Viện, bệnh viện (医院)' },
  餐: { pinyin: 'cān', hanViet: 'xan', meaning: 'Bữa ăn, nhà hàng' },
  加: { pinyin: 'jiā', hanViet: 'gia', meaning: 'Thêm, cố lên (加油)' },
  油: { pinyin: 'yóu', hanViet: 'du', meaning: 'Dầu, cố lên (加油)' },
  饭: { pinyin: 'fàn', hanViet: 'phạn', meaning: 'Cơm, bữa ăn' },
  面: { pinyin: 'miàn', hanViet: 'miến', meaning: 'Mì, sợi mì, bề mặt' },
  米: { pinyin: 'mǐ', hanViet: 'mễ', meaning: 'Gạo, mét' },
  苹: { pinyin: 'píng', hanViet: 'bình', meaning: 'Táo (trong 苹果)' },
  果: { pinyin: 'guǒ', hanViet: 'quả', meaning: 'Quả, trái cây' },
  香: { pinyin: 'xiāng', hanViet: 'hương', meaning: 'Thơm (trong 香蕉)' },
  蕉: { pinyin: 'jiāo', hanViet: 'tiêu', meaning: 'Chuối (trong 香蕉)' },
  蛋: { pinyin: 'dàn', hanViet: 'đản', meaning: 'Trứng, bánh ngọt (蛋糕)' },
  糕: { pinyin: 'gāo', hanViet: 'cao', meaning: 'Bánh ngọt (trong 蛋糕)' },
  冰: { pinyin: 'bīng', hanViet: 'băng', meaning: 'Đá lạnh, kem' },
  竹: { pinyin: 'zhú', hanViet: 'trúc', meaning: 'Cây tre, trúc' },
  外: { pinyin: 'wài', hanViet: 'ngoại', meaning: 'Bên ngoài' },
  美: { pinyin: 'měi', hanViet: 'mỹ', meaning: 'Đẹp, nước Mỹ' },
  英: { pinyin: 'yīng', hanViet: 'anh', meaning: 'Nước Anh, anh hùng' },
  北: { pinyin: 'běi', hanViet: 'bắc', meaning: 'Phương Bắc (北京)' },
  京: { pinyin: 'jīng', hanViet: 'kinh', meaning: 'Kinh đô (北京)' },
  热: { pinyin: 'rè', hanViet: 'nhiệt', meaning: 'Nóng, náo nhiệt' },
  闹: { pinyin: 'nào', hanViet: 'náo', meaning: 'Ồn ào, nhộn nhịp (热闹)' },
  冷: { pinyin: 'lěng', hanViet: 'lãnh', meaning: 'Lạnh' },
  气: { pinyin: 'qì', hanViet: 'khí', meaning: 'Khí, thời tiết (天气)' },
  雨: { pinyin: 'yǔ', hanViet: 'vũ', meaning: 'Mưa' },
  红: { pinyin: 'hóng', hanViet: 'hồng', meaning: 'Màu đỏ' },
  黄: { pinyin: 'huáng', hanViet: 'hoàng', meaning: 'Màu vàng' },
  蓝: { pinyin: 'lán', hanViet: 'lam', meaning: 'Màu xanh dương' },
  绿: { pinyin: 'lǜ', hanViet: 'lục', meaning: 'Màu xanh lá' },
  白: { pinyin: 'bái', hanViet: 'bạch', meaning: 'Màu trắng' },
  色: { pinyin: 'sè', hanViet: 'sắc', meaning: 'Màu sắc' },
  颜: { pinyin: 'yán', hanViet: 'nhan', meaning: 'Màu sắc (trong 颜色)' },
  游: { pinyin: 'yóu', hanViet: 'du', meaning: 'Bơi, du lịch' },
  泳: { pinyin: 'yǒng', hanViet: 'vịnh', meaning: 'Bơi lội (trong 游泳)' },
  打: { pinyin: 'dǎ', hanViet: 'đả', meaning: 'Đánh, chơi (thể thao)' },
  篮: { pinyin: 'lán', hanViet: 'lam', meaning: 'Cái rổ, bóng rổ (篮球)' },
  球: { pinyin: 'qiú', hanViet: 'cầu', meaning: 'Quả bóng' },
  踢: { pinyin: 'tī', hanViet: 'thích', meaning: 'Đá (bóng)' },
  足: { pinyin: 'zú', hanViet: 'túc', meaning: 'Chân, bóng đá (足球)' },
  飞: { pinyin: 'fēi', hanViet: 'phi', meaning: 'Bay (trong 飞机)' },
  机: { pinyin: 'jī', hanViet: 'cơ', meaning: 'Máy móc (trong 飞机)' },
  快: { pinyin: 'kuài', hanViet: 'khoái', meaning: 'Nhanh, vui vẻ (快乐)' },
  乐: { pinyin: 'lè', hanViet: 'lạc', meaning: 'Vui vẻ (trong 快乐)' },
  努: { pinyin: 'nǔ', hanViet: 'nỗ', meaning: 'Cố gắng (trong 努力)' },
  力: { pinyin: 'lì', hanViet: 'lực', meaning: 'Sức lực (trong 努力)' },
  当: { pinyin: 'dāng', hanViet: 'đương', meaning: 'Làm, trở thành' },
  完: { pinyin: 'wán', hanViet: 'hoàn', meaning: 'Xong, hoàn thành' },
  恭: { pinyin: 'gōng', hanViet: 'cung', meaning: 'Chúc mừng (trong 恭喜)' },
  王: { pinyin: 'wáng', hanViet: 'vương', meaning: 'Vua, họ Vương' },
  李: { pinyin: 'lǐ', hanViet: 'lý', meaning: 'Họ Lý, quả mận' },
  张: { pinyin: 'zhāng', hanViet: 'trương', meaning: 'Họ Trương, tờ (lượng từ)' },
  刘: { pinyin: 'liú', hanViet: 'lưu', meaning: 'Họ Lưu' },
  强: { pinyin: 'qiáng', hanViet: 'cường', meaning: 'Mạnh mẽ' },
  海: { pinyin: 'hǎi', hanViet: 'hải', meaning: 'Biển' },
  静: { pinyin: 'jìng', hanViet: 'tĩnh', meaning: 'Yên tĩnh' },
  成: { pinyin: 'chéng', hanViet: 'thành', meaning: 'Thành công, trở thành' },
  豆: { pinyin: 'dòu', hanViet: 'đậu', meaning: 'Hạt đậu' },
  秘: { pinyin: 'mì', hanViet: 'bí', meaning: 'Bí mật (trong 秘密)' },
  密: { pinyin: 'mì', hanViet: 'mật', meaning: 'Bí mật, dày đặc' },
  寒: { pinyin: 'hán', hanViet: 'hàn', meaning: 'Lạnh, kỳ nghỉ đông (寒假)' },
  假: { pinyin: 'jià', hanViet: 'giả', meaning: 'Kỳ nghỉ (trong 寒假)' },
  旅: { pinyin: 'lǚ', hanViet: 'lữ', meaning: 'Du lịch (trong 旅游)' },
  标: { pinyin: 'biāo', hanViet: 'tiêu', meaning: 'Tiêu chuẩn (标准)' },
  准: { pinyin: 'zhǔn', hanViet: 'chuẩn', meaning: 'Chuẩn mực (标准)' },
  教: { pinyin: 'jiào', hanViet: 'giáo', meaning: 'Dạy học, giáo trình' },
  程: { pinyin: 'chéng', hanViet: 'trình', meaning: 'Hành trình, giáo trình' },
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

/**
 * Build a character metadata lookup map specifically for YCT lessons (vocabItems + keySentences)
 * merged with the rich built-in kid-friendly dictionary.
 */
export function buildYctCharMetadataIndex(yctLessons: YctLesson[]): Record<string, CharMeta> {
  const index: Record<string, CharMeta> = { ...COMMON_HANZI_DICT };

  // First pass: exact single-character YCT vocab items
  for (const lesson of yctLessons) {
    for (const item of lesson.vocabItems || []) {
      const clean = item.hanzi
        .replace(/[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭]/g, '')
        .replace(/\([^)]*\)/g, '')
        .replace(/（[^）]*）/g, '')
        .trim();
      const chars = clean.match(/[\u4e00-\u9fff]/g) || [];
      if (chars.length === 1) {
        const ch = chars[0];
        index[ch] = {
          pinyin: item.pinyin.trim(),
          hanViet: (index[ch]?.hanViet || '').trim(),
          meaning: item.meaning.trim(),
        };
      }
    }
  }

  // Second pass: derive pinyin & context meaning from multi-character YCT vocab items if missing
  for (const lesson of yctLessons) {
    for (const item of [...(lesson.vocabItems || []), ...(lesson.keySentences || [])]) {
      const clean = item.hanzi
        .replace(/[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭]/g, '')
        .replace(/\([^)]*\)/g, '')
        .replace(/（[^）]*）/g, '')
        .trim();
      const chars = clean.match(/[\u4e00-\u9fff]/g) || [];
      if (chars.length <= 1) continue;

      const pinyinTokens = item.pinyin
        .replace(/[.,!?，。！？()（）]/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean);

      chars.forEach((ch, idx) => {
        if (!index[ch]) {
          const guessedPinyin =
            pinyinTokens.length === chars.length ? pinyinTokens[idx] : '';
          index[ch] = {
            pinyin: guessedPinyin,
            hanViet: '',
            meaning: `Trong “${clean}”: ${item.meaning}`,
          };
        }
      });
    }
  }

  return index;
}
