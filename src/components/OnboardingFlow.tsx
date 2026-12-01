import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Flame, Sparkles, Target } from 'lucide-react';
import { ActivityLevel, DietPreset, GoalType, UserProfile } from '../types/nutrition';
import {
  ACTIVITY_INFO,
  calculateBMI,
  calculateBMR,
  calculateMacroTargets,
  calculateTDEE,
  DIET_PRESETS,
  estimateGoalDate,
} from '../utils/nutrition';
import { NumericStepperInput } from './NumericStepperInput';

interface OnboardingFlowProps {
  initialProfile: UserProfile;
  onComplete: (profile: UserProfile) => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ initialProfile, onComplete }) => {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<UserProfile>({ ...initialProfile });

  const bmi = calculateBMI(form.weightKg, form.heightCm);
  const bmr = calculateBMR(form);
  const tdee = calculateTDEE(form);
  const macros = calculateMacroTargets(form);
  const eta = estimateGoalDate(form);

  const update = <K extends keyof UserProfile>(key: K, val: UserProfile[K]) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const totalSteps = 4;

  return (
    <div className="pt-safe pb-safe flex min-h-screen items-center justify-center px-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 120, damping: 18 }}
        className="liquid-glass w-full max-w-lg rounded-[32px] p-6 sm:p-8"
      >
        {/* Brand & Progress */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 via-sky-500 to-indigo-500 text-white shadow-md shadow-teal-500/20">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-slate-900">Calora</span>
              <p className="text-[11px] font-medium text-slate-400">Thiết lập kế hoạch cá nhân</p>
            </div>
          </div>
          <div className="flex gap-1.5">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === step ? 'w-7 bg-teal-600' : i < step ? 'w-3 bg-teal-300' : 'w-3 bg-slate-200'
                }`}
              />
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="step0"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-5"
            >
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                  Chào bạn, mục tiêu của bạn là gì?
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Calora sẽ tính toán chính xác năng lượng và dinh dưỡng phù hợp riêng cho cơ thể bạn.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">Tên hiển thị của bạn</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  placeholder="Ví dụ: Minh Anh"
                  className="w-full rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                />
              </div>

              <div className="grid gap-2.5">
                {(
                  [
                    { id: 'lose', title: 'Giảm mỡ & thon gọn', desc: 'Thâm hụt calo khoa học, giữ cơ bền vững' },
                    { id: 'maintain', title: 'Duy trì vóc dáng & sống khỏe', desc: 'Cân bằng năng lượng và dinh dưỡng mỗi ngày' },
                    { id: 'gain', title: 'Tăng cân & phát triển cơ', desc: 'Thặng dư calo sạch kết hợp giàu đạm' },
                  ] as { id: GoalType; title: string; desc: string }[]
                ).map((g) => (
                  <motion.button
                    key={g.id}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => update('goal', g.id)}
                    className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
                      form.goal === g.id
                        ? 'border-teal-500 bg-teal-50/70 shadow-sm'
                        : 'border-white/80 bg-white/60 hover:bg-white/85'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{g.title}</p>
                      <p className="text-xs text-slate-500">{g.desc}</p>
                    </div>
                    <div
                      className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                        form.goal === g.id ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-300'
                      }`}
                    >
                      {form.goal === g.id && <Check className="h-3.5 w-3.5" />}
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-5"
            >
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Chỉ số cơ thể</h2>
                <p className="mt-1 text-sm text-slate-500">Dùng để tính BMR (Mifflin-St Jeor) và chỉ số BMI chuẩn.</p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {(['female', 'male'] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => update('gender', g)}
                    className={`rounded-2xl border py-3 text-sm font-bold transition ${
                      form.gender === g
                        ? 'border-teal-500 bg-teal-50/80 text-teal-800'
                        : 'border-white/80 bg-white/60 text-slate-600'
                    }`}
                  >
                    {g === 'female' ? 'Nữ' : 'Nam'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <NumericStepperInput
                  label="Tuổi"
                  value={form.age}
                  min={13}
                  max={90}
                  step={1}
                  onChange={(v) => update('age', v)}
                />
                <NumericStepperInput
                  label="Chiều cao"
                  unit="cm"
                  value={form.heightCm}
                  min={120}
                  max={220}
                  step={1}
                  onChange={(v) => update('heightCm', v)}
                />
                <NumericStepperInput
                  label="Cân nặng hiện tại"
                  unit="kg"
                  value={form.weightKg}
                  min={30}
                  max={200}
                  step={0.5}
                  onChange={(v) => update('weightKg', v)}
                />
                <NumericStepperInput
                  label="Cân nặng mục tiêu"
                  unit="kg"
                  value={form.targetWeightKg}
                  min={30}
                  max={200}
                  step={0.5}
                  onChange={(v) => update('targetWeightKg', v)}
                />
              </div>

              <div className="liquid-glass-subtle flex items-center justify-between rounded-2xl px-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Chỉ số BMI hiện tại</p>
                  <p className="tabular-nums text-lg font-extrabold text-slate-900">{bmi.value}</p>
                </div>
                <span
                  className="rounded-full px-3 py-1 text-xs font-bold"
                  style={{ backgroundColor: `${bmi.color}18`, color: bmi.color }}
                >
                  {bmi.category}
                </span>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-4"
            >
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Mức độ vận động & Chế độ ăn</h2>
                <p className="mt-1 text-sm text-slate-500">Chọn lối sống gần với nhịp sinh hoạt hằng tuần của bạn nhất.</p>
              </div>

              <div className="grid gap-2">
                {(Object.keys(ACTIVITY_INFO) as ActivityLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => update('activityLevel', lvl)}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-2.5 text-left transition ${
                      form.activityLevel === lvl
                        ? 'border-teal-500 bg-teal-50/75'
                        : 'border-white/80 bg-white/60 hover:bg-white/80'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{ACTIVITY_INFO[lvl].title}</p>
                      <p className="text-xs text-slate-500">{ACTIVITY_INFO[lvl].desc}</p>
                    </div>
                    {form.activityLevel === lvl && <Check className="h-4 w-4 text-teal-600" />}
                  </button>
                ))}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">Tỷ lệ Dinh dưỡng (Macro)</label>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(DIET_PRESETS) as DietPreset[]).map((preset) => (
                    <button
                      key={preset}
                      onClick={() => update('dietPreset', preset)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                        form.dietPreset === preset
                          ? 'border-teal-600 bg-teal-600 text-white shadow-sm'
                          : 'border-white/80 bg-white/70 text-slate-700 hover:bg-white'
                      }`}
                    >
                      {DIET_PRESETS[preset].name}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">{DIET_PRESETS[form.dietPreset].desc}</p>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-5"
            >
              <div className="text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-sky-500 text-white shadow-lg shadow-teal-500/25">
                  <Target className="h-6 w-6" />
                </div>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Kế hoạch dành riêng cho {form.name || 'bạn'}</h2>
                <p className="mt-1 text-sm text-slate-500">Mọi chỉ số đã được tính toán khoa học và có thể điều chỉnh bất cứ lúc nào.</p>
              </div>

              <div className="rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 p-5 text-white shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-teal-300">Mục tiêu mỗi ngày</span>
                  <span className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold">
                    <Flame className="h-3 w-3 text-amber-400" />
                    TDEE {tdee} kcal
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="tabular-nums text-4xl font-extrabold tracking-tight">
                    {macros.calories.toLocaleString('vi-VN')}
                  </span>
                  <span className="text-sm font-medium text-slate-300">kcal / ngày</span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-4 text-center">
                  <div>
                    <p className="text-[11px] text-rose-300">Đạm (Protein)</p>
                    <p className="tabular-nums text-base font-bold">{macros.proteinG}g</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-amber-300">Tinh bột (Carb)</p>
                    <p className="tabular-nums text-base font-bold">{macros.carbsG}g</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-sky-300">Chất béo (Fat)</p>
                    <p className="tabular-nums text-base font-bold">{macros.fatG}g</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="liquid-glass-subtle rounded-2xl p-3">
                  <p className="text-slate-500">BMR cơ bản</p>
                  <p className="tabular-nums mt-0.5 text-sm font-bold text-slate-900">{bmr} kcal</p>
                </div>
                <div className="liquid-glass-subtle rounded-2xl p-3">
                  <p className="text-slate-500">Dự kiến đạt mục tiêu</p>
                  <p className="tabular-nums mt-0.5 text-sm font-bold text-teal-700">{eta || 'Duy trì ổn định'}</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation Footer */}
        <div className="mt-7 flex items-center justify-between gap-3">
          {step > 0 ? (
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => setStep((s) => s - 1)}
              className="flex items-center gap-1.5 rounded-2xl bg-white/75 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Quay lại
            </motion.button>
          ) : (
            <div />
          )}

          {step < totalSteps - 1 ? (
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => setStep((s) => s + 1)}
              className="flex items-center gap-1.5 rounded-2xl bg-slate-900 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800"
            >
              Tiếp tục
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          ) : (
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() =>
                onComplete({
                  ...form,
                  waterGoalMl: Math.round((form.weightKg * 35) / 100) * 100,
                  onboarded: true,
                })
              }
              className="flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-teal-600 to-sky-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-teal-600/25 transition hover:brightness-105"
            >
              Bắt đầu ngay
              <Sparkles className="h-4 w-4" />
            </motion.button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
