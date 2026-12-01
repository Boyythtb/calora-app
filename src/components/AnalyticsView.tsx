import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, Flame, Plus, Scale, TrendingDown, TrendingUp } from 'lucide-react';
import { FoodLogEntry, MacroTargets, UserProfile, WeightLog } from '../types/nutrition';
import {
  calculateAdaptiveTDEE,
  calculateBMI,
  calculateMovingAverageWeight,
  calculateTDEE,
  estimateGoalDate,
  getLastNDays,
  getTodayStr,
} from '../utils/nutrition';

interface AnalyticsViewProps {
  profile: UserProfile;
  foodLogs: FoodLogEntry[];
  weightLogs: WeightLog[];
  targets: MacroTargets;
  onAddWeight: (weightKg: number, date: string) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  profile,
  foodLogs,
  weightLogs,
  targets,
  onAddWeight,
}) => {
  const [range, setRange] = useState<7 | 14>(7);
  const [newWeight, setNewWeight] = useState(String(weightLogs[weightLogs.length - 1]?.weightKg ?? profile.weightKg));

  const days = useMemo(() => getLastNDays(range), [range]);

  const dailyCalories = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of foodLogs) {
      map.set(l.date, (map.get(l.date) || 0) + l.calories);
    }
    return days.map((d) => ({ ...d, calories: Math.round(map.get(d.date) || 0) }));
  }, [days, foodLogs]);

  const maxCal = Math.max(targets.calories * 1.2, ...dailyCalories.map((d) => d.calories), 1500);
  const avgCal = useMemo(() => {
    const logged = dailyCalories.filter((d) => d.calories > 0);
    if (logged.length === 0) return 0;
    return Math.round(logged.reduce((s, d) => s + d.calories, 0) / logged.length);
  }, [dailyCalories]);

  const weightSeries = useMemo(() => calculateMovingAverageWeight(weightLogs, 7).slice(-14), [weightLogs]);
  const latestWeight = weightSeries[weightSeries.length - 1]?.raw ?? profile.weightKg;
  const latestAvg = weightSeries[weightSeries.length - 1]?.avg ?? profile.weightKg;
  const firstAvg = weightSeries[0]?.avg ?? latestAvg;
  const deltaKg = Math.round((latestAvg - firstAvg) * 10) / 10;

  const formulaTdee = calculateTDEE(profile);
  const adaptive = useMemo(() => calculateAdaptiveTDEE(foodLogs, weightLogs, formulaTdee), [foodLogs, weightLogs, formulaTdee]);
  const bmi = calculateBMI(latestWeight, profile.heightCm);
  const eta = estimateGoalDate({ ...profile, weightKg: latestWeight });

  const handleLogWeight = () => {
    const val = parseFloat(newWeight);
    if (isNaN(val) || val < 25 || val > 250) return;
    onAddWeight(Math.round(val * 10) / 10, getTodayStr());
  };

  // SVG weight polyline calculation
  const wMin = Math.min(...weightSeries.map((p) => Math.min(p.raw, p.avg)), profile.targetWeightKg) - 1;
  const wMax = Math.max(...weightSeries.map((p) => Math.max(p.raw, p.avg)), profile.targetWeightKg) + 1;
  const wSpan = Math.max(1, wMax - wMin);

  const svgPoints = (getter: (p: { raw: number; avg: number }) => number) =>
    weightSeries
      .map((p, idx) => {
        const x = weightSeries.length === 1 ? 150 : 16 + (idx / (weightSeries.length - 1)) * 268;
        const y = 112 - ((getter(p) - wMin) / wSpan) * 92;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="space-y-4">
      {/* Top KPI Bento Grid */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="liquid-glass rounded-[24px] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Flame className="h-3.5 w-3.5 text-teal-600" />
            Trung bình {range} ngày
          </div>
          <p className="tabular-nums mt-1.5 text-2xl font-extrabold text-slate-900">
            {avgCal > 0 ? avgCal.toLocaleString('vi-VN') : '—'}
          </p>
          <p className="text-[11px] text-slate-500">Mục tiêu {targets.calories.toLocaleString('vi-VN')} kcal</p>
        </div>

        <div className="liquid-glass rounded-[24px] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Scale className="h-3.5 w-3.5 text-indigo-600" />
            Xu hướng cân nặng
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="tabular-nums text-2xl font-extrabold text-slate-900">{latestAvg} kg</span>
            {deltaKg !== 0 && (
              <span className={`flex items-center text-xs font-bold ${deltaKg < 0 ? 'text-teal-600' : 'text-amber-600'}`}>
                {deltaKg < 0 ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
                {deltaKg > 0 ? `+${deltaKg}` : deltaKg}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500">BMI {bmi.value} · {bmi.category}</p>
        </div>

        <div className="liquid-glass rounded-[24px] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Activity className="h-3.5 w-3.5 text-sky-600" />
            Adaptive TDEE
          </div>
          <p className="tabular-nums mt-1.5 text-2xl font-extrabold text-slate-900">
            {(adaptive.adaptiveTdee ?? formulaTdee).toLocaleString('vi-VN')}
          </p>
          <p className="text-[11px] text-slate-500">
            {adaptive.adaptiveTdee
              ? `Tự học từ ${adaptive.daysTracked} ngày thực tế`
              : `Cần thêm ${Math.max(1, 7 - adaptive.daysTracked)} ngày để hiệu chỉnh`}
          </p>
        </div>

        <div className="liquid-glass rounded-[24px] p-4">
          <div className="text-xs font-semibold text-slate-500">Dự kiến chạm đích</div>
          <p className="tabular-nums mt-1.5 text-lg font-extrabold text-teal-700">{eta || 'Đang duy trì'}</p>
          <p className="text-[11px] text-slate-500">Mục tiêu {profile.targetWeightKg} kg</p>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Calorie Bar Chart */}
        <div className="liquid-glass rounded-[28px] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Năng lượng nạp vào</h3>
              <p className="text-xs text-slate-500">Đường nét đứt là mức mục tiêu mỗi ngày</p>
            </div>
            <div className="flex rounded-xl bg-slate-900/5 p-0.5 text-xs font-bold">
              {([7, 14] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`rounded-lg px-2.5 py-1 transition ${range === r ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                >
                  {r}N
                </button>
              ))}
            </div>
          </div>

          <div className="relative h-44 pt-4">
            {/* Target reference line */}
            <div
              className="pointer-events-none absolute inset-x-0 border-t border-dashed border-teal-500/60"
              style={{ bottom: `${(targets.calories / maxCal) * 100}%` }}
            >
              <span className="absolute -top-4 right-0 rounded bg-teal-50 px-1.5 text-[10px] font-bold text-teal-700">
                {targets.calories}
              </span>
            </div>

            <div className="flex h-full items-end justify-between gap-1.5">
              {dailyCalories.map((d) => {
                const heightPct = Math.min(100, Math.round((d.calories / maxCal) * 100));
                const over = d.calories > targets.calories * 1.08;
                return (
                  <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                    <div className="flex w-full flex-1 items-end justify-center">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${Math.max(d.calories > 0 ? 6 : 2, heightPct)}%` }}
                        transition={{ type: 'spring', stiffness: 120, damping: 18 }}
                        title={`${d.date}: ${d.calories} kcal`}
                        className={`w-full max-w-[26px] rounded-t-xl ${
                          d.calories === 0
                            ? 'bg-slate-200/70'
                            : over
                            ? 'bg-gradient-to-t from-amber-500 to-rose-400'
                            : 'bg-gradient-to-t from-teal-600 to-sky-400'
                        }`}
                      />
                    </div>
                    <span className={`text-[10px] font-semibold ${d.isToday ? 'text-teal-700' : 'text-slate-400'}`}>
                      {range === 7 ? d.dayLabel : d.dayNum}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Weight Moving Average Chart */}
        <div className="liquid-glass rounded-[28px] p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Biểu đồ cân nặng (Làm mượt 7 ngày)</h3>
              <p className="text-xs text-slate-500">Đường đậm giúp loại bỏ dao động nước hàng ngày</p>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                step="0.1"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                className="tabular-nums w-20 rounded-xl border border-white/80 bg-white/85 px-2.5 py-1.5 text-xs font-bold text-slate-900 outline-none focus:border-teal-500"
              />
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={handleLogWeight}
                className="flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Ghi cân
              </motion.button>
            </div>
          </div>

          <div className="rounded-2xl bg-white/60 p-3">
            <svg viewBox="0 0 300 128" className="h-36 w-full overflow-visible">
              {/* Target weight line */}
              <line
                x1="12"
                x2="288"
                y1={112 - ((profile.targetWeightKg - wMin) / wSpan) * 92}
                y2={112 - ((profile.targetWeightKg - wMin) / wSpan) * 92}
                stroke="rgba(20, 184, 166, 0.45)"
                strokeDasharray="4 4"
                strokeWidth="1.2"
              />
              {/* Raw weight dots */}
              {weightSeries.length > 1 && (
                <polyline
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.45)"
                  strokeWidth="1.5"
                  points={svgPoints((p) => p.raw)}
                />
              )}
              {/* Moving average smooth line */}
              {weightSeries.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#0F766E"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={svgPoints((p) => p.avg)}
                />
              )}
              {weightSeries.map((p, idx) => {
                const x = weightSeries.length === 1 ? 150 : 16 + (idx / (weightSeries.length - 1)) * 268;
                const y = 112 - ((p.avg - wMin) / wSpan) * 92;
                return (
                  <g key={p.date}>
                    <circle cx={x} cy={y} r="3.5" fill="#FFFFFF" stroke="#0F766E" strokeWidth="2" />
                  </g>
                );
              })}
            </svg>
            <div className="mt-1 flex justify-between text-[11px] font-medium text-slate-400">
              <span>{weightSeries[0]?.date.slice(5)}</span>
              <span className="text-teal-700">Mục tiêu: {profile.targetWeightKg} kg</span>
              <span>{weightSeries[weightSeries.length - 1]?.date.slice(5)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
