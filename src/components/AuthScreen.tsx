import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Cloud, Loader2, Lock, Mail, Sparkles } from 'lucide-react';
import {
  loginWithEmail,
  loginWithGoogle,
  registerWithEmail,
  resetPasswordEmail,
} from '../services/firebase';

interface AuthScreenProps {
  onGuestMode?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onGuestMode }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
      return 'Email hoặc mật khẩu chưa đúng.';
    }
    if (code.includes('email-already-in-use')) {
      return 'Email này đã được đăng ký. Bạn hãy chuyển sang Đăng nhập nhé.';
    }
    if (code.includes('weak-password')) {
      return 'Mật khẩu cần ít nhất 6 ký tự.';
    }
    if (code.includes('invalid-email')) {
      return 'Định dạng email không hợp lệ.';
    }
    if (code.includes('operation-not-allowed')) {
      return 'Phương thức đăng nhập này chưa được bật trên Firebase Console (Authentication → Sign-in method).';
    }
    if (code.includes('unauthorized-domain')) {
      return `Tên miền "${window.location.hostname}" chưa được thêm vào Authorized domains trên Firebase Console.`;
    }
    if (code.includes('popup-blocked')) {
      return 'Trình duyệt đang chặn cửa sổ đăng nhập Google. Hãy cho phép popup hoặc dùng Email.';
    }
    if (code.includes('popup-closed-by-user')) {
      return 'Bạn đã đóng cửa sổ đăng nhập Google.';
    }
    return `Không thể đăng nhập (${code || 'lỗi kết nối'}). Vui lòng thử lại.`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email.trim(), password);
      } else {
        await registerWithEmail(email.trim(), password);
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!email.trim()) {
      setError('Hãy nhập email trước để nhận liên kết đặt lại mật khẩu.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await resetPasswordEmail(email.trim());
      setInfo('Đã gửi email hướng dẫn đặt lại mật khẩu. Hãy kiểm tra hộp thư của bạn.');
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-safe pb-safe flex min-h-screen items-center justify-center px-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 130, damping: 18 }}
        className="liquid-glass w-full max-w-md rounded-[34px] p-6 sm:p-8"
      >
        {/* Brand */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-[22px] bg-gradient-to-br from-teal-500 via-sky-500 to-indigo-500 text-white shadow-lg shadow-sky-500/25">
            <Sparkles className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Calora</h1>
          <p className="mt-1 flex items-center justify-center gap-1.5 text-xs font-medium text-slate-500">
            <Cloud className="h-3.5 w-3.5 text-teal-600" />
            Đồng bộ dữ liệu dinh dưỡng trên mọi thiết bị
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-slate-900/5 p-1">
          {(
            [
              { id: 'login', label: 'Đăng nhập' },
              { id: 'register', label: 'Tạo tài khoản' },
            ] as const
          ).map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMode(item.id);
                  setError(null);
                  setInfo(null);
                }}
                className={`relative rounded-xl py-2 text-xs font-bold transition ${
                  active ? 'text-slate-900' : 'text-slate-500'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="authModePill"
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    className="absolute inset-0 rounded-xl bg-white shadow-xs"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ban@example.com"
                className="w-full rounded-2xl border border-slate-200/80 bg-white/85 py-3 pr-4 pl-10 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-600">Mật khẩu</label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-[11px] font-semibold text-teal-700 hover:underline"
                >
                  Quên mật khẩu?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                className="w-full rounded-2xl border border-slate-200/80 bg-white/85 py-3 pr-4 pl-10 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              />
            </div>
          </div>

          {error && <p className="rounded-2xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-600">{error}</p>}
          {info && <p className="rounded-2xl bg-teal-50 px-3.5 py-2.5 text-xs font-medium text-teal-700">{info}</p>}

          <motion.button
            whileTap={{ scale: 0.97 }}
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3.5 text-sm font-bold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                {mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản mới'}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </motion.button>
        </form>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200/80" />
          <span className="text-[11px] font-semibold text-slate-400">hoặc</span>
          <div className="h-px flex-1 bg-slate-200/80" />
        </div>

        {/* Google Sign-In */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-white bg-white/90 py-3 text-sm font-bold text-slate-800 shadow-sm transition hover:bg-white disabled:opacity-50"
        >
          <svg className="h-4.5 w-4.5" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          Tiếp tục với Google
        </motion.button>

        {onGuestMode && (
          <button
            type="button"
            onClick={onGuestMode}
            className="mt-4 w-full text-center text-xs font-semibold text-slate-400 transition hover:text-slate-600"
          >
            Dùng thử trên máy này (không đồng bộ)
          </button>
        )}
      </motion.div>
    </div>
  );
};
