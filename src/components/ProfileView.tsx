import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Cloud, Download, Flame, LogOut, RefreshCw, ShieldCheck, Upload, X } from 'lucide-react';
import { ActivityLevel, ApiSettings, DietPreset, GoalType, UserProfile } from '../types/nutrition';
import { ACTIVITY_INFO, calculateBMI, calculateBMR, calculateMacroTargets, calculateTDEE, DIET_PRESETS } from '../utils/nutrition';
import { testAdminConnections } from '../services/aiService';
import { storage } from '../utils/storage';
import { NumericStepperInput } from './NumericStepperInput';

interface ProfileViewProps {
  profile: UserProfile;
  apiSettings: ApiSettings;
  userEmail?: string | null;
  onLogout?: () => void;
  onUpdateProfile: (next: UserProfile) => void;
  onUpdateApiSettings: (next: ApiSettings) => void;
  onDataImported: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  apiSettings,
  userEmail,
  onLogout,
  onUpdateProfile,
  onUpdateApiSettings,
  onDataImported,
}) => {
  const [savedToast, setSavedToast] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Hidden Admin trigger (5 taps on version footer)
  const [tapCount, setTapCount] = useState(0);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminDraft, setAdminDraft] = useState<ApiSettings>(apiSettings);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    gemini1: { ok: boolean; msg: string };
    gemini2: { ok: boolean; msg: string };
    groq: { ok: boolean; msg: string };
  } | null>(null);

  const bmi = calculateBMI(profile.weightKg, profile.heightCm);
  const bmr = calculateBMR(profile);
  const tdee = calculateTDEE(profile);
  const macros = calculateMacroTargets(profile);

  const patch = <K extends keyof UserProfile>(key: K, val: UserProfile[K]) => {
    onUpdateProfile({ ...profile, [key]: val });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1500);
  };

  const handleExport = () => {
    const data = storage.exportAllData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calora-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && storage.importAllData(reader.result)) {
        onDataImported();
      }
    };
    reader.readAsText(file);
  };

  const handleVersionTap = () => {
    const next = tapCount + 1;
    if (next >= 5) {
      setTapCount(0);
      setAdminDraft(apiSettings);
      setTestResult(null);
      setAdminOpen(true);
    } else {
      setTapCount(next);
    }
  };

  const runAdminTest = async () => {
    setTesting(true);
    const res = await testAdminConnections(adminDraft);
    setTestResult(res);
    setTesting(false);
  };

  return (
    <div className="space-y-4">
      {/* Summary Header Card */}
      <div className="liquid-glass rounded-[28px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Hồ sơ & Kế hoạch dinh dưỡng</h2>
            <p className="text-xs text-slate-500">Mọi thay đổi được tự động lưu và cập nhật mục tiêu ngay lập tức</p>
          </div>
          {savedToast && (
            <span className="flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">
              <Check className="h-3.5 w-3.5" />
              Đã lưu
            </span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="liquid-glass-subtle rounded-2xl p-3">
            <p className="text-[11px] font-medium text-slate-500">BMR cơ bản</p>
            <p className="tabular-nums mt-0.5 text-lg font-extrabold text-slate-900">{bmr} kcal</p>
          </div>
          <div className="liquid-glass-subtle rounded-2xl p-3">
            <p className="text-[11px] font-medium text-slate-500">TDEE tiêu hao</p>
            <p className="tabular-nums mt-0.5 text-lg font-extrabold text-slate-900">{tdee} kcal</p>
          </div>
          <div className="liquid-glass-subtle rounded-2xl p-3">
            <p className="text-[11px] font-medium text-slate-500">Mục tiêu/ngày</p>
            <p className="tabular-nums mt-0.5 text-lg font-extrabold text-teal-700">{macros.calories} kcal</p>
          </div>
          <div className="liquid-glass-subtle rounded-2xl p-3">
            <p className="text-[11px] font-medium text-slate-500">Chỉ số BMI</p>
            <p className="tabular-nums mt-0.5 text-lg font-extrabold" style={{ color: bmi.color }}>
              {bmi.value} · {bmi.category}
            </p>
          </div>
        </div>
      </div>

      {/* Body & Goal Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="liquid-glass space-y-4 rounded-[28px] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Thông tin cơ thể</h3>
            {userEmail && onLogout && (
              <button
                onClick={onLogout}
                className="flex items-center gap-1 rounded-xl bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-600 transition hover:bg-rose-100"
              >
                <LogOut className="h-3 w-3" />
                Đăng xuất
              </button>
            )}
          </div>
          {userEmail && (
            <div className="flex items-center gap-2 rounded-2xl bg-teal-50/70 px-3.5 py-2 text-xs text-teal-800">
              <Cloud className="h-3.5 w-3.5 shrink-0 text-teal-600" />
              <span className="truncate font-medium">Đang đồng bộ: {userEmail}</span>
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Tên hiển thị</label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => patch('name', e.target.value)}
                className="w-full rounded-2xl border border-white bg-white/80 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Giới tính</label>
              <select
                value={profile.gender}
                onChange={(e) => patch('gender', e.target.value as 'female' | 'male')}
                className="w-full rounded-2xl border border-white bg-white/80 px-3 py-2.5 text-sm font-semibold outline-none"
              >
                <option value="female">Nữ</option>
                <option value="male">Nam</option>
              </select>
            </div>
            <NumericStepperInput label="Tuổi" value={profile.age} min={13} max={90} step={1} onChange={(v) => patch('age', v)} />
            <NumericStepperInput label="Chiều cao" unit="cm" value={profile.heightCm} min={120} max={220} step={1} onChange={(v) => patch('heightCm', v)} />
            <NumericStepperInput label="Cân nặng" unit="kg" value={profile.weightKg} min={30} max={200} step={0.5} onChange={(v) => patch('weightKg', v)} />
            <NumericStepperInput label="Mục tiêu" unit="kg" value={profile.targetWeightKg} min={30} max={200} step={0.5} onChange={(v) => patch('targetWeightKg', v)} />
            <NumericStepperInput label="Nước/ngày" unit="ml" value={profile.waterGoalMl} min={1000} max={5000} step={100} onChange={(v) => patch('waterGoalMl', v)} />
          </div>
        </div>

        <div className="liquid-glass space-y-4 rounded-[28px] p-5">
          <h3 className="text-sm font-bold text-slate-900">Mục tiêu & Lối sống</h3>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'lose', label: 'Giảm mỡ' },
                { id: 'maintain', label: 'Giữ dáng' },
                { id: 'gain', label: 'Tăng cơ' },
              ] as { id: GoalType; label: string }[]
            ).map((g) => (
              <button
                key={g.id}
                onClick={() => patch('goal', g.id)}
                className={`rounded-2xl py-2.5 text-xs font-bold transition ${
                  profile.goal === g.id ? 'bg-slate-900 text-white shadow-sm' : 'bg-white/75 text-slate-600'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          {profile.goal !== 'maintain' && (
            <div>
              <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
                <span>Tốc độ mục tiêu</span>
                <span className="tabular-nums font-bold text-teal-700">{profile.weeklyRateKg} kg / tuần</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={0.8}
                step={0.1}
                value={profile.weeklyRateKg}
                onChange={(e) => patch('weeklyRateKg', Number(e.target.value))}
                className="w-full accent-teal-600"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Mức độ vận động</label>
            <select
              value={profile.activityLevel}
              onChange={(e) => patch('activityLevel', e.target.value as ActivityLevel)}
              className="w-full rounded-2xl border border-white bg-white/80 px-3.5 py-2.5 text-sm font-semibold outline-none"
            >
              {(Object.keys(ACTIVITY_INFO) as ActivityLevel[]).map((k) => (
                <option key={k} value={k}>
                  {ACTIVITY_INFO[k].title} — {ACTIVITY_INFO[k].desc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">Chế độ phân bổ Macro</label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(DIET_PRESETS) as DietPreset[]).map((p) => (
                <button
                  key={p}
                  onClick={() => patch('dietPreset', p)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    profile.dietPreset === p ? 'bg-teal-600 text-white' : 'bg-white/75 text-slate-600'
                  }`}
                >
                  {DIET_PRESETS[p].name}
                </button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-2.5 border-t border-slate-200/50 pt-3">
            <label className="flex cursor-pointer items-center justify-between text-xs font-semibold text-slate-700">
              <span>Cộng lại calo tập luyện vào mục tiêu ngày</span>
              <input
                type="checkbox"
                checked={profile.eatBackExerciseCalories}
                onChange={(e) => patch('eatBackExerciseCalories', e.target.checked)}
                className="h-4 w-4 accent-teal-600"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between text-xs font-semibold text-slate-700">
              <span>Bật đồng hồ Nhịn ăn gián đoạn (IF)</span>
              <input
                type="checkbox"
                checked={profile.fastingEnabled}
                onChange={(e) => patch('fastingEnabled', e.target.checked)}
                className="h-4 w-4 accent-teal-600"
              />
            </label>
            {profile.fastingEnabled && (
              <div className="flex items-center gap-2 pt-1">
                <span className="text-xs text-slate-500">Chu kỳ nhịn:</span>
                {[14, 16, 18, 20].map((hrs) => (
                  <button
                    key={hrs}
                    onClick={() => patch('fastingTargetHours', hrs)}
                    className={`rounded-xl px-2.5 py-1 text-xs font-bold ${
                      profile.fastingTargetHours === hrs ? 'bg-indigo-600 text-white' : 'bg-white/80 text-slate-600'
                    }`}
                  >
                    {hrs}:{24 - hrs}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Backup Card */}
      <div className="liquid-glass flex flex-wrap items-center justify-between gap-3 rounded-[26px] p-5">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Sao lưu & Đồng bộ thủ công</h3>
          <p className="text-xs text-slate-500">Xuất dữ liệu ra tệp JSON để chuyển giữa điện thoại và máy tính</p>
        </div>
        <div className="flex gap-2">
          <input ref={fileRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={handleExport}
            className="flex items-center gap-1.5 rounded-2xl bg-white/85 px-4 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-white"
          >
            <Download className="h-3.5 w-3.5" />
            Xuất dữ liệu
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1.5 rounded-2xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xs"
          >
            <Upload className="h-3.5 w-3.5" />
            Khôi phục
          </motion.button>
        </div>
      </div>

      {/* Subtle Footer (Hidden 5-tap Admin Access) */}
      <div className="py-3 text-center">
        <button
          onClick={handleVersionTap}
          className="text-[11px] font-medium text-slate-400 select-none hover:text-slate-500"
        >
          Calora v1.0.0 · Thiết kế chuẩn Apple Liquid Glass
        </button>
      </div>

      {/* Hidden Admin Modal (Never shown unless version tapped 5 times) */}
      <AnimatePresence>
        {adminOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div onClick={() => setAdminOpen(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="liquid-glass relative z-10 w-full max-w-md space-y-4 rounded-[28px] p-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-teal-600" />
                  <h3 className="text-sm font-extrabold text-slate-900">Cấu hình Quản trị (Ẩn)</h3>
                </div>
                <button onClick={() => setAdminOpen(false)} className="text-slate-400 hover:text-slate-700">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Gemini Key #1</label>
                  <input
                    type="password"
                    value={adminDraft.geminiKey1}
                    onChange={(e) => setAdminDraft({ ...adminDraft, geminiKey1: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Gemini Key #2</label>
                  <input
                    type="password"
                    value={adminDraft.geminiKey2}
                    onChange={(e) => setAdminDraft({ ...adminDraft, geminiKey2: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Groq Key (AI Coach)</label>
                  <input
                    type="password"
                    value={adminDraft.groqKey}
                    onChange={(e) => setAdminDraft({ ...adminDraft, groqKey: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none"
                  />
                </div>
              </div>

              {testResult && (
                <div className="space-y-1.5 rounded-2xl bg-white/80 p-3 text-xs">
                  <p className={testResult.gemini1.ok ? 'text-teal-700' : 'text-rose-600'}>
                    • Gemini #1: {testResult.gemini1.msg}
                  </p>
                  <p className={testResult.gemini2.ok ? 'text-teal-700' : 'text-rose-600'}>
                    • Gemini #2: {testResult.gemini2.msg}
                  </p>
                  <p className={testResult.groq.ok ? 'text-teal-700' : 'text-rose-600'}>
                    • Groq Coach: {testResult.groq.msg}
                  </p>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={runAdminTest}
                  disabled={testing}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white py-2.5 text-xs font-bold text-slate-700 shadow-xs"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${testing ? 'animate-spin' : ''}`} />
                  Kiểm tra kết nối
                </button>
                <button
                  onClick={() => {
                    onUpdateApiSettings(adminDraft);
                    setAdminOpen(false);
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white"
                >
                  <Flame className="h-3.5 w-3.5" />
                  Lưu cấu hình
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
