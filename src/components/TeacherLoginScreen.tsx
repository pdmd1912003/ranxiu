import React, { useState, useEffect } from 'react';
import { RanxiuLogo } from './RanxiuLogo';
import {
  Lock,
  Eye,
  EyeOff,
  BookOpen,
  User,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  Baby,
  Check,
  Headphones,
  Layers,
} from 'lucide-react';
import {
  loginTeacher,
  getSavedTeacherName,
  getCloudTeacherAuth,
  PortalType,
} from '../utils/auth';
import { TeacherSession } from '../types';

interface TeacherLoginScreenProps {
  onLoginSuccess: (session: TeacherSession, portal: PortalType) => void;
  defaultPortal?: PortalType | null;
}

export const TeacherLoginScreen: React.FC<TeacherLoginScreenProps> = ({
  onLoginSuccess,
  defaultPortal = null,
}) => {
  const [selectedPortal, setSelectedPortal] = useState<PortalType | null>(defaultPortal);
  const [username, setUsername] = useState(getSavedTeacherName());
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    getCloudTeacherAuth().then((cfg) => {
      if (cfg && cfg.username) {
        setUsername(cfg.username);
      }
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPortal) {
      setErrorMsg('Vui lòng chọn cổng giảng dạy trước khi đăng nhập.');
      return;
    }
    if (!username.trim()) {
      setErrorMsg('Vui lòng nhập tên đăng nhập giáo viên.');
      return;
    }
    if (!password.trim()) {
      setErrorMsg('Vui lòng nhập mật mã truy cập.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await loginTeacher(username, password, rememberMe, selectedPortal);
      if (res.success && res.session) {
        onLoginSuccess(res.session, selectedPortal);
      } else {
        setErrorMsg(res.message);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Có lỗi xảy ra khi xác thực.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col justify-center items-center px-4 py-10 sm:py-14">
      <div className="w-full max-w-3xl">
        {/* Centered Brand Header */}
        <header className="flex flex-col items-center text-center mb-8 sm:mb-10">
          <RanxiuLogo size="lg" />
          <p className="mt-2.5 text-sm text-zinc-700 font-medium">
            Không gian giảng dạy tiếng Trung chuẩn HSK &amp; YCT
          </p>

          {/* Clean Step Progress Indicator */}
          <div className="mt-5 inline-flex items-center gap-2 text-xs text-zinc-700 font-semibold">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border transition-colors ${
                selectedPortal === null
                  ? 'bg-[#DCF2E6] border-[#9BD2B4] text-[#0B4326] font-bold'
                  : 'bg-white/80 border-stone-300/80 text-zinc-700'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full inline-flex items-center justify-center text-[10px] font-bold tabular-nums ${
                  selectedPortal === null
                    ? 'bg-[#146C40] text-white'
                    : 'bg-[#DCF2E6] text-[#146C40]'
                }`}
              >
                {selectedPortal === null ? '1' : <Check className="w-2.5 h-2.5" aria-hidden="true" />}
              </span>
              <span>Chọn giáo trình</span>
            </span>
            <span className="w-4 h-px bg-stone-400" aria-hidden="true" />
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border transition-colors ${
                selectedPortal !== null
                  ? selectedPortal === 'yct'
                    ? 'bg-[#FCECC8] border-[#E6BE72] text-[#783204] font-bold'
                    : 'bg-[#DCF2E6] border-[#9BD2B4] text-[#0B4326] font-bold'
                  : 'bg-white/70 border-stone-300/80 text-zinc-600'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full inline-flex items-center justify-center text-[10px] font-bold tabular-nums ${
                  selectedPortal !== null
                    ? selectedPortal === 'yct'
                      ? 'bg-[#A84805] text-white'
                      : 'bg-[#146C40] text-white'
                    : 'bg-stone-300 text-zinc-700'
                }`}
              >
                2
              </span>
              <span>Đăng nhập</span>
            </span>
          </div>
        </header>

        {/* STEP 1: PORTAL SELECTION */}
        {selectedPortal === null ? (
          <section className="space-y-6">
            <div className="text-center max-w-xl mx-auto space-y-1.5">
              <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-[-0.02em] text-zinc-950">
                Chọn cổng giảng dạy
              </h1>
              <p className="text-sm text-zinc-700 font-medium leading-relaxed">
                HSK và YCT là hai không gian độc lập với giáo án và dữ liệu riêng biệt.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {/* Card 1: HSK Portal */}
              <button
                type="button"
                onClick={() => {
                  setSelectedPortal('hsk');
                  setErrorMsg(null);
                }}
                className="group text-left bg-white rounded-2xl border border-stone-300/95 p-6 sm:p-7 shadow-[0_6px_20px_-8px_rgba(17,19,21,0.1),0_1px_3px_rgba(17,19,21,0.06)] hover:border-[#146C40] hover:shadow-[0_14px_30px_-12px_rgba(20,108,64,0.2)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 flex flex-col justify-between cursor-pointer"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#DCF2E6] text-[#146C40] border border-[#9BD2B4] flex items-center justify-center shrink-0">
                      <GraduationCap className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
                    </div>
                    <span className="text-xs font-semibold text-[#0B4326] bg-[#DCF2E6] border border-[#9BD2B4]/80 px-2.5 py-1 rounded-full whitespace-nowrap">
                      Người lớn &amp; học viên
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-baseline gap-2">
                      <h2 className="text-lg font-bold tracking-[-0.015em] text-zinc-950">
                        Giáo Trình HSK
                      </h2>
                      <span className="font-hanzi text-base text-zinc-600">标准教程</span>
                    </div>
                    <p className="text-sm text-zinc-700 leading-relaxed">
                      Lộ trình chuẩn New HSK 1–6 kèm bảng Pinyin, từ vựng theo bài khóa, ngữ pháp, tập viết chữ Hán và in phiếu A4.
                    </p>
                  </div>

                  <ul className="flex flex-wrap gap-1.5 pt-1">
                    {['Pinyin', 'HSK 1 – 6', 'Bài khóa & Ngữ pháp'].map((tag) => (
                      <li
                        key={tag}
                        className="text-xs font-semibold text-zinc-800 bg-[#EFECE4] border border-stone-300/70 px-2.5 py-1 rounded-md whitespace-nowrap"
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-stone-200 flex items-center justify-between text-sm font-bold text-[#146C40]">
                  <span>Mở cổng HSK</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </button>

              {/* Card 2: YCT Portal */}
              <button
                type="button"
                onClick={() => {
                  setSelectedPortal('yct');
                  setErrorMsg(null);
                }}
                className="group text-left bg-white rounded-2xl border border-stone-300/95 p-6 sm:p-7 shadow-[0_6px_20px_-8px_rgba(17,19,21,0.1),0_1px_3px_rgba(17,19,21,0.06)] hover:border-[#A84805] hover:shadow-[0_14px_30px_-12px_rgba(168,72,5,0.18)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 flex flex-col justify-between cursor-pointer"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#FCECC8] text-[#A84805] border border-[#E6BE72] flex items-center justify-center shrink-0">
                      <Baby className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
                    </div>
                    <span className="text-xs font-semibold text-[#783204] bg-[#FCECC8] border border-[#E6BE72]/80 px-2.5 py-1 rounded-full whitespace-nowrap">
                      Thiếu nhi YCT
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-baseline gap-2">
                      <h2 className="text-lg font-bold tracking-[-0.015em] text-zinc-950">
                        Tiếng Trung Trẻ Em YCT
                      </h2>
                      <span className="font-hanzi text-base text-zinc-600">少儿汉语</span>
                    </div>
                    <p className="text-sm text-zinc-700 leading-relaxed">
                      Giáo án tương tác YCT 1–6 dành cho thiếu nhi với flashcard hình ảnh, truyện tranh, bài hát và nút bật/tắt Pinyin &amp; nghĩa.
                    </p>
                  </div>

                  <ul className="flex flex-wrap gap-1.5 pt-1">
                    {['YCT 1 – 6', 'Flashcard hình ảnh', 'Bật/tắt Pinyin'].map((tag) => (
                      <li
                        key={tag}
                        className="text-xs font-semibold text-zinc-800 bg-[#EFECE4] border border-stone-300/70 px-2.5 py-1 rounded-md whitespace-nowrap"
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-stone-200 flex items-center justify-between text-sm font-bold text-[#A84805]">
                  <span>Mở cổng YCT</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </button>
            </div>
          </section>
        ) : (
          /* STEP 2: LOGIN FORM */
          <section className="max-w-md mx-auto bg-white rounded-2xl border border-stone-300/95 shadow-[0_12px_32px_-12px_rgba(17,19,21,0.12),0_1px_3px_rgba(17,19,21,0.06)] p-6 sm:p-8 space-y-6">
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedPortal(null);
                  setErrorMsg(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700 hover:text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Chọn lại cổng</span>
              </button>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${
                  selectedPortal === 'yct'
                    ? 'bg-[#FCECC8] text-[#783204] border border-[#E6BE72]'
                    : 'bg-[#DCF2E6] text-[#0B4326] border border-[#9BD2B4]'
                }`}
              >
                {selectedPortal === 'yct' ? (
                  <Baby className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{selectedPortal === 'yct' ? 'Cổng YCT (1–6)' : 'Cổng HSK (1–6)'}</span>
              </span>
            </div>

            <div className="space-y-1">
              <h1 className="text-xl font-extrabold tracking-[-0.02em] text-zinc-950">
                {selectedPortal === 'yct'
                  ? 'Đăng nhập giáo viên YCT'
                  : 'Đăng nhập giáo viên HSK'}
              </h1>
              <p className="text-sm text-zinc-700 leading-relaxed">
                {selectedPortal === 'yct'
                  ? 'Truy cập không gian giảng dạy thiếu nhi YCT 1–6.'
                  : 'Truy cập giáo trình chuẩn HSK 1–6 và kho bài giảng.'}
              </p>
            </div>

            {/* Error Banner */}
            {errorMsg && (
              <div
                role="alert"
                aria-live="polite"
                className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="teacher-username"
                  className="block text-xs font-bold text-zinc-800"
                >
                  Tên đăng nhập giáo viên
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="teacher-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    spellCheck={false}
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="VD: Cô Nhiên Tú…"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#F8F8F5] border border-stone-300 text-sm font-semibold text-zinc-950 placeholder:text-zinc-500 placeholder:font-normal focus:bg-white focus:border-[#146C40] focus:outline-none focus:ring-2 focus:ring-[#146C40]/20 transition-[background-color,border-color,box-shadow]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="teacher-password"
                  className="block text-xs font-bold text-zinc-800"
                >
                  Mật mã truy cập
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="teacher-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Nhập mật mã giáo viên…"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#F8F8F5] border border-stone-300 text-sm font-semibold text-zinc-950 placeholder:text-zinc-500 placeholder:font-normal focus:bg-white focus:border-[#146C40] focus:outline-none focus:ring-2 focus:ring-[#146C40]/20 transition-[background-color,border-color,box-shadow]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-900 p-1.5 rounded-lg transition-colors cursor-pointer"
                    aria-label={showPassword ? 'Ẩn mật mã' : 'Hiện mật mã'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <label
                htmlFor="remember-me"
                className="flex items-center gap-2.5 pt-0.5 cursor-pointer select-none"
              >
                <input
                  id="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className={`w-4 h-4 rounded border-stone-400 cursor-pointer ${
                    selectedPortal === 'yct' ? 'accent-[#A84805]' : 'accent-[#146C40]'
                  }`}
                />
                <span className="text-xs font-medium text-zinc-700">
                  Ghi nhớ đăng nhập cổng {selectedPortal.toUpperCase()} trên thiết bị này
                </span>
              </label>

              <button
                type="submit"
                disabled={isLoading}
                className={`w-full py-2.5 px-4 rounded-xl text-sm font-bold text-white shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                  selectedPortal === 'yct'
                    ? 'bg-[#A84805] hover:bg-[#853804]'
                    : 'bg-[#146C40] hover:bg-[#0E5431]'
                }`}
              >
                <span>
                  {isLoading
                    ? 'Đang xác thực…'
                    : selectedPortal === 'yct'
                    ? 'Vào lớp học YCT'
                    : 'Vào lớp học HSK'}
                </span>
                {!isLoading && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
              </button>
            </form>

            {/* Clean Capability Footer */}
            <div className="pt-4 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-medium text-zinc-700">
              <div className="flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-zinc-500 shrink-0" aria-hidden="true" />
                <span>
                  {selectedPortal === 'yct' ? 'Giáo trình YCT 1 – 6' : 'Giáo trình New HSK 1 – 6'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {selectedPortal === 'yct' ? (
                  <Layers className="w-3.5 h-3.5 text-zinc-500 shrink-0" aria-hidden="true" />
                ) : (
                  <Headphones className="w-3.5 h-3.5 text-zinc-500 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {selectedPortal === 'yct'
                    ? 'Flashcard hình ảnh & bật/tắt Pinyin'
                    : 'Audio & giáo án đồng bộ đám mây'}
                </span>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
