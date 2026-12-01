import {
  ActivityLevel,
  DietPreset,
  FoodLogEntry,
  HealthScoreResult,
  MacroTargets,
  UserProfile,
  WeightLog,
} from '../types/nutrition';

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export const ACTIVITY_INFO: Record<ActivityLevel, { title: string; desc: string }> = {
  sedentary: { title: 'Ít vận động', desc: 'Ngồi văn phòng, ít di chuyển' },
  light: { title: 'Vận động nhẹ', desc: 'Tập 1–3 buổi/tuần hoặc đi bộ đều' },
  moderate: { title: 'Vận động vừa', desc: 'Tập luyện 3–5 buổi/tuần' },
  active: { title: 'Năng động', desc: 'Tập luyện 6–7 buổi/tuần' },
  very_active: { title: 'Cường độ cao', desc: 'Vận động viên / thể lực nặng' },
};

export const DIET_PRESETS: Record<DietPreset, { name: string; desc: string; ratios: [number, number, number] }> = {
  balanced: { name: 'Cân bằng', desc: '25% Đạm · 45% Tinh bột · 30% Béo', ratios: [0.25, 0.45, 0.30] },
  eat_clean: { name: 'Eat Clean', desc: '30% Đạm · 45% Tinh bột · 25% Béo', ratios: [0.30, 0.45, 0.25] },
  high_protein: { name: 'Giàu Đạm', desc: '35% Đạm · 40% Tinh bột · 25% Béo', ratios: [0.35, 0.40, 0.25] },
  low_carb: { name: 'Low-Carb', desc: '35% Đạm · 25% Tinh bột · 40% Béo', ratios: [0.35, 0.25, 0.40] },
  keto: { name: 'Keto', desc: '25% Đạm · 10% Tinh bột · 65% Béo', ratios: [0.25, 0.10, 0.65] },
};

export function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayStr(): string {
  return toDateStr(new Date());
}

export function getCalendarRange(pastDays = 30, futureDays = 3): { date: string; dayLabel: string; dayNum: number; monthNum: number; isToday: boolean }[] {
  const days: { date: string; dayLabel: string; dayNum: number; monthNum: number; isToday: boolean }[] = [];
  const weekdayLabels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const today = new Date();
  for (let i = -pastDays; i <= futureDays; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push({
      date: toDateStr(d),
      dayLabel: weekdayLabels[d.getDay()],
      dayNum: d.getDate(),
      monthNum: d.getMonth() + 1,
      isToday: i === 0,
    });
  }
  return days;
}

export function getLastNDays(n: number): { date: string; dayLabel: string; dayNum: number; isToday: boolean }[] {
  const days: { date: string; dayLabel: string; dayNum: number; isToday: boolean }[] = [];
  const weekdayLabels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push({
      date: toDateStr(d),
      dayLabel: weekdayLabels[d.getDay()],
      dayNum: d.getDate(),
      isToday: i === 0,
    });
  }
  return days;
}

export function formatShortDate(dateStr: string): string {
  if (dateStr === getTodayStr()) return 'Hôm nay';
  const [, m, d] = dateStr.split('-');
  return `${d}/${m}`;
}

export function calculateBMI(weightKg: number, heightCm: number): { value: number; category: string; color: string } {
  const hM = heightCm / 100;
  if (hM <= 0) return { value: 0, category: '—', color: '#64748B' };
  const val = Math.round((weightKg / (hM * hM)) * 10) / 10;
  if (val < 18.5) return { value: val, category: 'Thiếu cân', color: '#0284C7' };
  if (val < 23) return { value: val, category: 'Cân đối', color: '#0F766E' };
  if (val < 25) return { value: val, category: 'Hơi đầy đặn', color: '#D97706' };
  return { value: val, category: 'Thừa cân', color: '#E11D48' };
}

export function calculateBMR(profile: UserProfile): number {
  const base = 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age;
  return Math.round(profile.gender === 'male' ? base + 5 : base - 161);
}

export function calculateTDEE(profile: UserProfile): number {
  return Math.round(calculateBMR(profile) * ACTIVITY_MULTIPLIERS[profile.activityLevel]);
}

export function calculateMacroTargets(profile: UserProfile, adaptiveTdee?: number | null): MacroTargets {
  const baseTdee = adaptiveTdee ?? calculateTDEE(profile);
  const dailyDelta = Math.round(profile.weeklyRateKg * 1100);
  let targetCal = baseTdee;

  if (profile.goal === 'lose') {
    targetCal = Math.max(1200, baseTdee - dailyDelta);
  } else if (profile.goal === 'gain') {
    targetCal = baseTdee + dailyDelta;
  }

  const [pRatio, cRatio, fRatio] = DIET_PRESETS[profile.dietPreset].ratios;
  return {
    calories: targetCal,
    proteinG: Math.round((targetCal * pRatio) / 4),
    carbsG: Math.round((targetCal * cRatio) / 4),
    fatG: Math.round((targetCal * fRatio) / 9),
    fiberG: Math.round((targetCal / 1000) * 14),
  };
}

export function estimateGoalDate(profile: UserProfile): string | null {
  if (profile.goal === 'maintain' || profile.weeklyRateKg <= 0) return null;
  const diff = Math.abs(profile.weightKg - profile.targetWeightKg);
  if (diff < 0.2) return 'Đã chạm mục tiêu';
  const weeks = diff / profile.weeklyRateKg;
  const target = new Date();
  target.setDate(target.getDate() + Math.round(weeks * 7));
  return `${String(target.getDate()).padStart(2, '0')}/${String(target.getMonth() + 1).padStart(2, '0')}/${target.getFullYear()}`;
}

export function calculateAdaptiveTDEE(
  logs: FoodLogEntry[],
  weights: WeightLog[],
  fallbackTdee: number
): { adaptiveTdee: number | null; confidence: 'low' | 'medium' | 'high'; daysTracked: number } {
  if (weights.length < 2) return { adaptiveTdee: null, confidence: 'low', daysTracked: 0 };

  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const spanDays = Math.round((new Date(last.date).getTime() - new Date(first.date).getTime()) / 86400000);
  if (spanDays < 6) return { adaptiveTdee: null, confidence: 'low', daysTracked: spanDays };

  const dailyTotals = new Map<string, number>();
  for (const l of logs) {
    if (l.date >= first.date && l.date <= last.date) {
      dailyTotals.set(l.date, (dailyTotals.get(l.date) || 0) + l.calories);
    }
  }
  const validDays = Array.from(dailyTotals.values()).filter((c) => c >= 500);
  if (validDays.length < 5) return { adaptiveTdee: null, confidence: 'low', daysTracked: validDays.length };

  const avgIntake = validDays.reduce((a, b) => a + b, 0) / validDays.length;
  const weightDeltaKg = last.weightKg - first.weightKg;
  const raw = Math.round(avgIntake - (weightDeltaKg * 7700) / spanDays);
  const clamped = Math.max(Math.round(fallbackTdee * 0.7), Math.min(Math.round(fallbackTdee * 1.3), raw));

  return {
    adaptiveTdee: clamped,
    confidence: validDays.length >= 10 ? 'high' : 'medium',
    daysTracked: validDays.length,
  };
}

export function calculateMovingAverageWeight(weights: WeightLog[], windowSize = 7): { date: string; raw: number; avg: number }[] {
  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map((w, idx) => {
    const slice = sorted.slice(Math.max(0, idx - windowSize + 1), idx + 1);
    const avg = slice.reduce((s, item) => s + item.weightKg, 0) / slice.length;
    return { date: w.date, raw: w.weightKg, avg: Math.round(avg * 10) / 10 };
  });
}

export function calculateHealthScore(
  consumedCal: number,
  targetCal: number,
  protein: number,
  targetProtein: number,
  fiber: number,
  targetFiber: number,
  waterMl: number,
  waterGoalMl: number
): HealthScoreResult {
  if (consumedCal === 0 && waterMl === 0) {
    return { total: 0, calorieScore: 0, proteinScore: 0, fiberScore: 0, waterScore: 0, label: 'Chưa có dữ liệu' };
  }

  // 1. Calorie adherence (max 35 pts)
  const calDiffRatio = targetCal > 0 ? Math.abs(consumedCal - targetCal) / targetCal : 1;
  const calorieScore = consumedCal === 0 ? 0 : Math.max(0, Math.round(35 * (1 - Math.min(1, calDiffRatio * 1.6))));

  // 2. Protein adherence (max 25 pts)
  const protRatio = targetProtein > 0 ? Math.min(1, protein / targetProtein) : 0;
  const proteinScore = Math.round(25 * protRatio);

  // 3. Fiber adherence (max 20 pts)
  const fibRatio = targetFiber > 0 ? Math.min(1, fiber / targetFiber) : 0;
  const fiberScore = Math.round(20 * fibRatio);

  // 4. Water adherence (max 20 pts)
  const watRatio = waterGoalMl > 0 ? Math.min(1, waterMl / waterGoalMl) : 0;
  const waterScore = Math.round(20 * watRatio);

  const total = calorieScore + proteinScore + fiberScore + waterScore;
  let label = 'Cần cải thiện';
  if (total >= 85) label = 'Xuất sắc';
  else if (total >= 70) label = 'Rất tốt';
  else if (total >= 50) label = 'Khá ổn';

  return { total, calorieScore, proteinScore, fiberScore, waterScore, label };
}

export function calculateStreak(logs: FoodLogEntry[]): number {
  const dates = new Set(logs.map((l) => l.date));
  if (dates.size === 0) return 0;
  let streak = 0;
  const cursor = new Date();
  if (!dates.has(getTodayStr())) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dates.has(toDateStr(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function getGreeting(name: string): string {
  const h = new Date().getHours();
  const display = name.trim() || 'bạn';
  if (h < 11) return `Chào buổi sáng, ${display}`;
  if (h < 14) return `Chào buổi trưa, ${display}`;
  if (h < 18) return `Chào buổi chiều, ${display}`;
  return `Buổi tối thư thái, ${display}`;
}

export function getGentleInsight(consumed: number, target: number): { title: string; subtitle: string; tone: 'teal' | 'amber' | 'rose' } {
  const ratio = target > 0 ? consumed / target : 0;
  if (consumed === 0) {
    return {
      title: 'Bắt đầu ngày mới cân bằng',
      subtitle: 'Chạm nút + để chụp ảnh, nói hoặc chọn món ăn đầu tiên của bạn.',
      tone: 'teal',
    };
  }
  if (ratio <= 0.85) {
    return {
      title: 'Đang đi đúng tiến độ',
      subtitle: `Còn ${Math.round(target - consumed)} kcal trong ngân sách hôm nay. Ưu tiên đạm và rau xanh.`,
      tone: 'teal',
    };
  }
  if (ratio <= 1.06) {
    return {
      title: 'Hoàn hảo mục tiêu hôm nay',
      subtitle: 'Lượng năng lượng đã khớp sát với kế hoạch cá nhân của bạn.',
      tone: 'teal',
    };
  }
  if (ratio <= 1.22) {
    return {
      title: 'Vượt nhẹ mục tiêu',
      subtitle: `Dư khoảng ${Math.round(consumed - target)} kcal — đi bộ thêm 20 phút hoặc ăn nhẹ bữa kế tiếp là cân bằng.`,
      tone: 'amber',
    };
  }
  return {
    title: 'Đừng lo lắng, mai mình cân bằng lại',
    subtitle: 'Một ngày thưởng thức thoải mái không làm ảnh hưởng kết quả dài hạn.',
    tone: 'rose',
  };
}

export function compressImageToBase64(file: File, maxDim = 800, quality = 0.82): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Không thể xử lý ảnh'));
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({ base64: dataUrl.split(',')[1], mimeType: 'image/jpeg', previewUrl: dataUrl });
      };
      img.onerror = () => reject(new Error('Không đọc được hình ảnh'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Không thể mở tệp ảnh'));
    reader.readAsDataURL(file);
  });
}
