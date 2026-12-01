import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { User as FirebaseUser } from 'firebase/auth';
import {
  BarChart3,
  ChevronDown,
  ChevronUp,
  Cloud,
  Copy,
  Flame,
  Home,
  Loader2,
  MessageCircleHeart,
  Plus,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import {
  ApiSettings,
  ChatMessage,
  ExerciseLog,
  FastingSession,
  FoodItem,
  FoodLogEntry,
  MealType,
  UserProfile,
  WaterLog,
  WeightLog,
} from './types/nutrition';
import { GLOBAL_FOODS } from './data/globalFoods';
import {
  calculateAdaptiveTDEE,
  calculateHealthScore,
  calculateMacroTargets,
  calculateStreak,
  calculateTDEE,
  formatShortDate,
  getCalendarRange,
  getGentleInsight,
  getGreeting,
  getTodayStr,
} from './utils/nutrition';
import { DEFAULT_PROFILE, storage } from './utils/storage';
import { useDragScroll } from './utils/useDragScroll';
import {
  logoutUser,
  saveDayDoc,
  saveUserRootDoc,
  saveWeightDoc,
  subscribeAuth,
  subscribeUserCloudData,
} from './services/firebase';
import { AmbientBackground } from './components/AmbientBackground';
import { AuthScreen } from './components/AuthScreen';
import { OnboardingFlow } from './components/OnboardingFlow';
import { CalorieRing } from './components/CalorieRing';
import { LiquidWaterCard } from './components/LiquidWaterCard';
import { ExerciseCard, FastingCard } from './components/ExerciseAndFastingCards';
import { SmartLoggerModal } from './components/SmartLoggerModal';
import { AnalyticsView } from './components/AnalyticsView';
import { CoachView } from './components/CoachView';
import { ProfileView } from './components/ProfileView';

type ActiveTab = 'home' | 'analytics' | 'coach' | 'profile';

const MEALS: { id: MealType; title: string; subtitle: string }[] = [
  { id: 'breakfast', title: 'Bữa sáng', subtitle: 'Khởi đầu năng lượng' },
  { id: 'lunch', title: 'Bữa trưa', subtitle: 'Cân bằng dưỡng chất' },
  { id: 'dinner', title: 'Bữa tối', subtitle: 'Nhẹ nhàng & dễ tiêu' },
  { id: 'snack', title: 'Bữa phụ', subtitle: 'Đồ uống & ăn vặt' },
];

export function App() {
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [guestMode, setGuestMode] = useState(false);
  const cloudHydratedRef = useRef(false);

  const [profile, setProfile] = useState<UserProfile>(() => storage.getProfile());
  const [foodLogs, setFoodLogs] = useState<FoodLogEntry[]>(() => storage.getFoodLogs());
  const [waterLogs, setWaterLogs] = useState<WaterLog[]>(() => storage.getWaterLogs());
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>(() => storage.getWeightLogs());
  const [exerciseLogs, setExerciseLogs] = useState<ExerciseLog[]>(() => storage.getExerciseLogs());
  const [customFoods, setCustomFoods] = useState<FoodItem[]>(() => storage.getCustomFoods());
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => storage.getFavoriteIds());
  const [fasting, setFasting] = useState<FastingSession>(() => storage.getFasting());
  const [apiSettings, setApiSettings] = useState<ApiSettings>(() => storage.getApiSettings());
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(() => storage.getChatHistory());

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');

  // Always reset scroll to top when switching tabs (prevents iOS header push-up)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab]);
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayStr());
  const [loggerOpen, setLoggerOpen] = useState(false);
  const [loggerMeal, setLoggerMeal] = useState<MealType>('breakfast');
  const [showMicros, setShowMicros] = useState(false);
  const [showScoreDetail, setShowScoreDetail] = useState(false);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = subscribeAuth((u) => {
      setAuthUser(u);
      setAuthLoading(false);
      if (u) {
        setGuestMode(false);
      } else {
        cloudHydratedRef.current = false;
      }
    });
    return unsub;
  }, []);

  // Firebase Cloud Firestore Real-time Sync
  useEffect(() => {
    if (!authUser) return;
    cloudHydratedRef.current = false;

    const unsub = subscribeUserCloudData(authUser.uid, {
      onRoot: (data) => {
        if (data.profile) setProfile({ ...DEFAULT_PROFILE, ...data.profile });
        if (data.fasting) setFasting(data.fasting);
        if (Array.isArray(data.favoriteIds)) setFavoriteIds(data.favoriteIds);
        if (Array.isArray(data.customFoods)) setCustomFoods(data.customFoods);
        cloudHydratedRef.current = true;
      },
      onDays: (days) => {
        const nextFood: FoodLogEntry[] = [];
        const nextWater: WaterLog[] = [];
        const nextEx: ExerciseLog[] = [];
        for (const d of days) {
          if (d.waterMl > 0) nextWater.push({ date: d.date, ml: d.waterMl });
          nextFood.push(...d.foodLogs);
          nextEx.push(...d.exerciseLogs);
        }
        setFoodLogs(nextFood);
        setWaterLogs(nextWater);
        setExerciseLogs(nextEx);
      },
      onWeights: (weights) => {
        if (weights.length > 0) setWeightLogs(weights);
      },
    });
    return unsub;
  }, [authUser]);

  // Persist locally
  useEffect(() => storage.saveProfile(profile), [profile]);
  useEffect(() => storage.saveFoodLogs(foodLogs), [foodLogs]);
  useEffect(() => storage.saveWaterLogs(waterLogs), [waterLogs]);
  useEffect(() => storage.saveWeightLogs(weightLogs), [weightLogs]);
  useEffect(() => storage.saveExerciseLogs(exerciseLogs), [exerciseLogs]);
  useEffect(() => storage.saveCustomFoods(customFoods), [customFoods]);
  useEffect(() => storage.saveFavoriteIds(favoriteIds), [favoriteIds]);
  useEffect(() => storage.saveFasting(fasting), [fasting]);
  useEffect(() => storage.saveApiSettings(apiSettings), [apiSettings]);
  useEffect(() => storage.saveChatHistory(chatHistory), [chatHistory]);

  // Cloud write helpers
  const syncRootToCloud = (
    nextProfile = profile,
    nextFasting = fasting,
    nextFavs = favoriteIds,
    nextCustom = customFoods
  ) => {
    if (!authUser) return;
    saveUserRootDoc(authUser.uid, {
      profile: nextProfile,
      fasting: nextFasting,
      favoriteIds: nextFavs,
      customFoods: nextCustom,
    }).catch((err) => console.error('Cloud root sync error:', err));
  };

  const syncDayToCloud = (date: string, nextFoods = foodLogs, nextWater = waterLogs, nextEx = exerciseLogs) => {
    if (!authUser) return;
    const dayFood = nextFoods.filter((f) => f.date === date);
    const dayWater = nextWater.find((w) => w.date === date)?.ml || 0;
    const dayEx = nextEx.filter((e) => e.date === date);
    saveDayDoc(authUser.uid, date, {
      waterMl: dayWater,
      foodLogs: dayFood,
      exerciseLogs: dayEx,
    }).catch((err) => console.error('Cloud day sync error:', err));
  };

  const allFoods = useMemo(() => [...customFoods, ...GLOBAL_FOODS], [customFoods]);
  const calendarDays = useMemo(() => getCalendarRange(30, 3), []);
  const calendarDrag = useDragScroll<HTMLDivElement>();
  const calendarStripRef = calendarDrag.ref;
  const calendarInitializedRef = useRef(false);
  const loggedDateSet = useMemo(() => new Set(foodLogs.map((l) => l.date)), [foodLogs]);

  // Position calendar strip instantly on Today when mounted; smooth-scroll only on user day changes
  useLayoutEffect(() => {
    if (activeTab !== 'home' || authLoading || (!authUser && !guestMode) || !profile.onboarded) {
      calendarInitializedRef.current = false;
      return;
    }
    const container = calendarStripRef.current;
    if (!container) return;
    const activeBtn = container.querySelector<HTMLButtonElement>(`[data-date="${selectedDate}"]`);
    if (!activeBtn) return;
    const targetLeft = Math.max(0, activeBtn.offsetLeft - container.clientWidth / 2 + activeBtn.clientWidth / 2);

    if (!calendarInitializedRef.current) {
      container.scrollLeft = targetLeft;
      calendarInitializedRef.current = true;
    } else {
      container.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }
  }, [selectedDate, activeTab, authLoading, authUser, guestMode, profile.onboarded]);

  const formulaTdee = useMemo(() => calculateTDEE(profile), [profile]);
  const adaptive = useMemo(() => calculateAdaptiveTDEE(foodLogs, weightLogs, formulaTdee), [foodLogs, weightLogs, formulaTdee]);
  const targets = useMemo(() => calculateMacroTargets(profile, adaptive.adaptiveTdee), [profile, adaptive.adaptiveTdee]);
  const streak = useMemo(() => calculateStreak(foodLogs), [foodLogs]);

  // Selected day stats
  const dayFoods = useMemo(() => foodLogs.filter((l) => l.date === selectedDate), [foodLogs, selectedDate]);
  const dayExercises = useMemo(() => exerciseLogs.filter((e) => e.date === selectedDate), [exerciseLogs, selectedDate]);
  const dayWaterMl = useMemo(() => waterLogs.find((w) => w.date === selectedDate)?.ml || 0, [waterLogs, selectedDate]);

  const totals = useMemo(() => {
    return dayFoods.reduce(
      (acc, item) => ({
        calories: acc.calories + item.calories,
        protein: Math.round((acc.protein + item.protein) * 10) / 10,
        carbs: Math.round((acc.carbs + item.carbs) * 10) / 10,
        fat: Math.round((acc.fat + item.fat) * 10) / 10,
        fiber: Math.round((acc.fiber + item.fiber) * 10) / 10,
        sugar: Math.round((acc.sugar + item.sugar) * 10) / 10,
        sodium: Math.round(acc.sodium + item.sodium),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 }
    );
  }, [dayFoods]);

  const burnedToday = useMemo(() => dayExercises.reduce((s, e) => s + e.caloriesBurned, 0), [dayExercises]);
  const effectiveTargetCal = targets.calories + (profile.eatBackExerciseCalories ? burnedToday : 0);

  const healthScore = useMemo(
    () =>
      calculateHealthScore(
        totals.calories,
        effectiveTargetCal,
        totals.protein,
        targets.proteinG,
        totals.fiber,
        targets.fiberG,
        dayWaterMl,
        profile.waterGoalMl
      ),
    [totals, effectiveTargetCal, targets, dayWaterMl, profile.waterGoalMl]
  );

  const insight = useMemo(() => getGentleInsight(totals.calories, effectiveTargetCal), [totals.calories, effectiveTargetCal]);

  // Handlers
  const openAddModal = (meal?: MealType) => {
    if (meal) {
      setLoggerMeal(meal);
    } else {
      const h = new Date().getHours();
      setLoggerMeal(h < 10 ? 'breakfast' : h < 14 ? 'lunch' : h < 20 ? 'dinner' : 'snack');
    }
    setLoggerOpen(true);
  };

  const handleAddFoodEntries = (entries: Omit<FoodLogEntry, 'id' | 'createdAt'>[]) => {
    const now = Date.now();
    const withIds: FoodLogEntry[] = entries.map((e, idx) => ({
      ...e,
      id: `log-${now}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: now + idx,
    }));
    const nextFoods = [...foodLogs, ...withIds];
    setFoodLogs(nextFoods);
    const affectedDates = new Set(withIds.map((w) => w.date));
    affectedDates.forEach((d) => syncDayToCloud(d, nextFoods, waterLogs, exerciseLogs));
  };

  const handleDeleteFoodLog = (id: string) => {
    const target = foodLogs.find((l) => l.id === id);
    const nextFoods = foodLogs.filter((l) => l.id !== id);
    setFoodLogs(nextFoods);
    if (target) syncDayToCloud(target.date, nextFoods, waterLogs, exerciseLogs);
  };

  const handleCopyYesterdayMeal = (meal: MealType) => {
    const dt = new Date(selectedDate);
    dt.setDate(dt.getDate() - 1);
    const yStr = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const prevItems = foodLogs.filter((l) => l.date === yStr && l.mealType === meal);
    if (prevItems.length === 0) return;
    handleAddFoodEntries(
      prevItems.map(({ id: _id, createdAt: _c, ...rest }) => ({
        ...rest,
        date: selectedDate,
      }))
    );
  };

  const handleAddWater = (deltaMl: number) => {
    const existing = waterLogs.find((w) => w.date === selectedDate);
    const nextMl = Math.max(0, (existing?.ml || 0) + deltaMl);
    const nextWater = existing
      ? waterLogs.map((w) => (w.date === selectedDate ? { ...w, ml: nextMl } : w))
      : [...waterLogs, { date: selectedDate, ml: nextMl }];
    setWaterLogs(nextWater);
    syncDayToCloud(selectedDate, foodLogs, nextWater, exerciseLogs);
  };

  const handleAddWeight = (weightKg: number, date: string) => {
    const exists = weightLogs.some((w) => w.date === date);
    const nextWeights = exists
      ? weightLogs.map((w) => (w.date === date ? { ...w, weightKg } : w))
      : [...weightLogs, { date, weightKg }];
    setWeightLogs(nextWeights);
    const nextProfile = { ...profile, weightKg };
    setProfile(nextProfile);
    if (authUser) {
      saveWeightDoc(authUser.uid, { date, weightKg }).catch((e) => console.error(e));
      syncRootToCloud(nextProfile, fasting, favoriteIds, customFoods);
    }
  };

  const handleAddExercise = (log: Omit<ExerciseLog, 'id' | 'createdAt'>) => {
    const nextEx = [...exerciseLogs, { ...log, id: `ex-${Date.now()}`, createdAt: Date.now() }];
    setExerciseLogs(nextEx);
    syncDayToCloud(log.date, foodLogs, waterLogs, nextEx);
  };

  const handleDeleteExercise = (id: string) => {
    const target = exerciseLogs.find((e) => e.id === id);
    const nextEx = exerciseLogs.filter((e) => e.id !== id);
    setExerciseLogs(nextEx);
    if (target) syncDayToCloud(target.date, foodLogs, waterLogs, nextEx);
  };

  const handleToggleFasting = () => {
    const nextFasting: FastingSession = fasting.isActive
      ? { isActive: false, startTime: null, targetHours: profile.fastingTargetHours }
      : { isActive: true, startTime: Date.now(), targetHours: profile.fastingTargetHours };
    setFasting(nextFasting);
    syncRootToCloud(profile, nextFasting, favoriteIds, customFoods);
  };

  const handleUpdateProfile = (next: UserProfile) => {
    setProfile(next);
    syncRootToCloud(next, fasting, favoriteIds, customFoods);
  };

  const handleReloadFromStorage = () => {
    setProfile(storage.getProfile());
    setFoodLogs(storage.getFoodLogs());
    setWaterLogs(storage.getWaterLogs());
    setWeightLogs(storage.getWeightLogs());
    setExerciseLogs(storage.getExerciseLogs());
    setCustomFoods(storage.getCustomFoods());
    setFavoriteIds(storage.getFavoriteIds());
    setFasting(storage.getFasting());
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <AmbientBackground />
        <div className="liquid-glass flex items-center gap-3 rounded-3xl px-6 py-4 text-sm font-bold text-slate-700">
          <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
          Đang tải dữ liệu Calora...
        </div>
      </div>
    );
  }

  if (!authUser && !guestMode) {
    return (
      <>
        <AmbientBackground />
        <AuthScreen onGuestMode={() => setGuestMode(true)} />
      </>
    );
  }

  if (!profile.onboarded) {
    return (
      <>
        <AmbientBackground />
        <OnboardingFlow
          initialProfile={profile}
          onComplete={(completed) => {
            setProfile(completed);
            const today = getTodayStr();
            setWeightLogs([{ date: today, weightKg: completed.weightKg }]);
            if (authUser) {
              saveUserRootDoc(authUser.uid, {
                profile: completed,
                fasting,
                favoriteIds,
                customFoods,
              }).catch((e) => console.error(e));
              saveWeightDoc(authUser.uid, { date: today, weightKg: completed.weightKg }).catch((e) => console.error(e));
            }
          }}
        />
      </>
    );
  }

  const navItems: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Tổng quan', icon: Home },
    { id: 'analytics', label: 'Phân tích', icon: BarChart3 },
    { id: 'coach', label: 'Trợ lý AI', icon: MessageCircleHeart },
    { id: 'profile', label: 'Hồ sơ', icon: User },
  ];

  return (
    <div className="min-h-screen overflow-x-hidden">
      <AmbientBackground />
      {/* Subtle iOS Status Bar Scrim so scrolled content never clashes with clock/notch */}
      <div className="top-safe-scrim pointer-events-none fixed inset-x-0 top-0 z-40 bg-[#F4F7FB]/80 backdrop-blur-md lg:hidden" />

      <div className="mx-auto flex max-w-[1320px]">
        {/* === DESKTOP LIQUID GLASS SIDEBAR === */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between p-5 lg:flex">
          <div className="liquid-glass flex h-full flex-col justify-between rounded-[30px] p-5">
            <div>
              {/* Brand */}
              <div className="mb-7 flex items-center gap-3 px-1">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 via-sky-500 to-indigo-500 text-white shadow-md shadow-teal-500/25">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-lg font-extrabold tracking-tight text-slate-900">Calora</h1>
                  <p className="text-[11px] font-medium text-slate-400">Dinh dưỡng thông minh</p>
                </div>
              </div>

              {/* Nav Links */}
              <nav className="space-y-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id)}
                      className={`relative flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-bold transition ${
                        active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {active && (
                        <motion.div
                          layoutId="desktopNavPill"
                          transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                          className="absolute inset-0 rounded-2xl bg-white shadow-sm"
                        />
                      )}
                      <Icon className={`relative z-10 h-4.5 w-4.5 ${active ? 'text-teal-600' : ''}`} />
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Quick Add CTA */}
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => openAddModal()}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3.5 text-sm font-bold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800"
              >
                <Plus className="h-4.5 w-4.5" />
                Thêm bữa ăn
              </motion.button>
            </div>

            {/* Bottom Streak & Target Pill */}
            <div className="liquid-glass-subtle rounded-2xl p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-500">Chuỗi ghi chép</span>
                <span className="flex items-center gap-1 font-extrabold text-amber-600">
                  <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  {streak} ngày
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-500">Mục tiêu ngày</span>
                <span className="tabular-nums font-bold text-teal-700">{effectiveTargetCal} kcal</span>
              </div>
            </div>
          </div>
        </aside>

        {/* === MAIN CONTENT === */}
        <main className="pt-safe min-w-0 flex-1 px-4 pb-32 sm:px-6 lg:py-6 lg:pr-6 lg:pl-2">
          {/* Top Header */}
          <header className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500">{formatShortDate(selectedDate)}</p>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                {activeTab === 'home'
                  ? getGreeting(profile.name)
                  : activeTab === 'analytics'
                  ? 'Phân tích & Xu hướng'
                  : activeTab === 'coach'
                  ? 'Trợ lý Dinh dưỡng'
                  : 'Hồ sơ cá nhân'}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {authUser && (
                <div
                  title={`Đang đồng bộ: ${authUser.email}`}
                  className="liquid-glass-subtle flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-bold text-teal-700"
                >
                  <Cloud className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Đã đồng bộ</span>
                </div>
              )}
              <div className="liquid-glass-subtle flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-slate-700">
                <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                <span className="tabular-nums">{streak}</span>
              </div>
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={() => openAddModal()}
                className="hidden items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-sm sm:flex lg:hidden"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm món
              </motion.button>
            </div>
          </header>

          {/* Scrollable Calendar Strip centered on Today */}
          {activeTab === 'home' && (
            <div className="mb-4 flex min-w-0 items-center gap-2">
              <div
                ref={calendarStripRef}
                {...calendarDrag.handlers}
                className="liquid-glass-subtle no-scrollbar flex min-w-0 flex-1 cursor-grab snap-x snap-mandatory gap-1 overflow-x-auto rounded-[22px] p-1.5 select-none active:cursor-grabbing"
              >
                {calendarDays.map((d) => {
                  const selected = d.date === selectedDate;
                  const hasLog = loggedDateSet.has(d.date);
                  return (
                    <button
                      key={d.date}
                      data-date={d.date}
                      onClick={() => setSelectedDate(d.date)}
                      className={`relative flex w-[calc((100%-24px)/7)] min-w-[48px] shrink-0 snap-center flex-col items-center rounded-2xl py-2 transition ${
                        selected ? 'text-white' : 'text-slate-600 hover:bg-white/60'
                      }`}
                    >
                      {selected && (
                        <motion.div
                          layoutId="calendarDayPill"
                          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                          className="absolute inset-0 rounded-2xl bg-slate-900 shadow-sm"
                        />
                      )}
                      <span
                        className={`relative z-10 text-[10px] font-semibold ${
                          selected ? 'text-slate-300' : d.isToday ? 'text-teal-600' : 'text-slate-400'
                        }`}
                      >
                        {d.isToday ? 'Nay' : d.dayLabel}
                      </span>
                      <span className="tabular-nums relative z-10 text-xs font-extrabold">{d.dayNum}</span>
                      <span
                        className={`relative z-10 mt-0.5 h-1 w-1 rounded-full ${
                          hasLog ? (selected ? 'bg-teal-400' : 'bg-teal-500') : 'bg-transparent'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {selectedDate !== getTodayStr() && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setSelectedDate(getTodayStr())}
                  className="liquid-glass shrink-0 rounded-2xl px-3 py-3 text-[11px] font-bold text-teal-700"
                >
                  Hôm nay
                </motion.button>
              )}
            </div>
          )}

          {/* Tab Views */}
          <AnimatePresence mode="wait">
            {activeTab === 'home' && (
              <motion.div
                key="home"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                {/* 1. HERO CALORIE & MACRO CARD */}
                <section className="liquid-glass relative overflow-hidden rounded-[30px] p-5 sm:p-6">
                  {/* Top-Right Compact Health Score Badge */}
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Tổng quan năng lượng
                    </span>
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowScoreDetail((v) => !v)}
                      className="flex items-center gap-1.5 rounded-full border border-white bg-white/80 px-3 py-1 text-xs font-bold text-slate-800 shadow-xs transition hover:bg-white"
                    >
                      <span className="h-2 w-2 rounded-full bg-teal-500" />
                      Điểm sức khỏe: <span className="tabular-nums text-teal-700">{healthScore.total}/100</span>
                    </motion.button>
                  </div>

                  {/* Expandable Health Score Details */}
                  <AnimatePresence>
                    {showScoreDetail && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mb-4 overflow-hidden"
                      >
                        <div className="grid grid-cols-4 gap-2 rounded-2xl bg-white/70 p-3 text-center text-xs">
                          <div>
                            <p className="text-[10px] text-slate-500">Calo</p>
                            <p className="tabular-nums font-bold text-slate-900">{healthScore.calorieScore}/35</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-slate-500">Đạm</p>
                            <p className="tabular-nums font-bold text-rose-600">{healthScore.proteinScore}/25</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-slate-500">Chất xơ</p>
                            <p className="tabular-nums font-bold text-emerald-600">{healthScore.fiberScore}/20</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-slate-500">Nước</p>
                            <p className="tabular-nums font-bold text-sky-600">{healthScore.waterScore}/20</p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="grid items-center gap-6 md:grid-cols-12">
                    {/* Ring */}
                    <div className="flex flex-col items-center md:col-span-5">
                      <CalorieRing
                        consumed={totals.calories}
                        target={targets.calories}
                        burned={burnedToday}
                        eatBack={profile.eatBackExerciseCalories}
                      />
                      <div className="mt-4 flex w-full max-w-[260px] justify-between text-center text-xs">
                        <div>
                          <p className="text-[11px] text-slate-400">Đã nạp</p>
                          <p className="tabular-nums font-extrabold text-slate-900">
                            {totals.calories.toLocaleString('vi-VN')}
                          </p>
                        </div>
                        <div className="h-7 w-px bg-slate-200/80" />
                        <div>
                          <p className="text-[11px] text-slate-400">Tập luyện</p>
                          <p className="tabular-nums font-extrabold text-amber-600">{burnedToday}</p>
                        </div>
                        <div className="h-7 w-px bg-slate-200/80" />
                        <div>
                          <p className="text-[11px] text-slate-400">Mục tiêu</p>
                          <p className="tabular-nums font-extrabold text-teal-700">
                            {effectiveTargetCal.toLocaleString('vi-VN')}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Macros + Gentle Insight */}
                    <div className="space-y-4 md:col-span-7">
                      <div className="space-y-3">
                        <MacroBar label="Đạm (Protein)" value={totals.protein} target={targets.proteinG} color="bg-rose-500" textColor="text-rose-600" />
                        <MacroBar label="Tinh bột (Carbs)" value={totals.carbs} target={targets.carbsG} color="bg-amber-500" textColor="text-amber-600" />
                        <MacroBar label="Chất béo (Fat)" value={totals.fat} target={targets.fatG} color="bg-blue-500" textColor="text-blue-600" />
                      </div>

                      {/* Collapsible Micronutrients */}
                      <div>
                        <button
                          onClick={() => setShowMicros((v) => !v)}
                          className="flex items-center gap-1 text-xs font-semibold text-slate-500 transition hover:text-slate-800"
                        >
                          Vi chất (Xơ · Đường · Natri)
                          {showMicros ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        </button>
                        <AnimatePresence>
                          {showMicros && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mt-2 grid grid-cols-3 gap-2 overflow-hidden"
                            >
                              <div className="rounded-xl bg-white/70 px-3 py-2 text-xs">
                                <p className="text-[10px] text-slate-500">Chất xơ</p>
                                <p className="tabular-nums font-bold text-slate-800">
                                  {totals.fiber} / {targets.fiberG}g
                                </p>
                              </div>
                              <div className="rounded-xl bg-white/70 px-3 py-2 text-xs">
                                <p className="text-[10px] text-slate-500">Đường</p>
                                <p className="tabular-nums font-bold text-slate-800">{totals.sugar}g</p>
                              </div>
                              <div className="rounded-xl bg-white/70 px-3 py-2 text-xs">
                                <p className="text-[10px] text-slate-500">Natri</p>
                                <p className="tabular-nums font-bold text-slate-800">{totals.sodium}mg</p>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Gentle Zero-Guilt Insight */}
                      <div
                        className={`rounded-2xl border px-4 py-3 text-xs ${
                          insight.tone === 'teal'
                            ? 'border-teal-200/70 bg-teal-50/60 text-teal-900'
                            : insight.tone === 'amber'
                            ? 'border-amber-200/70 bg-amber-50/65 text-amber-900'
                            : 'border-rose-200/70 bg-rose-50/65 text-rose-900'
                        }`}
                      >
                        <p className="font-bold">{insight.title}</p>
                        <p className="mt-0.5 opacity-80">{insight.subtitle}</p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 2. BENTO UTILITIES ROW (Water + Exercise + Optional Fasting) */}
                <section className={`grid gap-4 ${profile.fastingEnabled ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
                  <LiquidWaterCard currentMl={dayWaterMl} goalMl={profile.waterGoalMl} onAdd={handleAddWater} />
                  <ExerciseCard
                    logs={dayExercises}
                    weightKg={profile.weightKg}
                    selectedDate={selectedDate}
                    onAdd={handleAddExercise}
                    onDelete={handleDeleteExercise}
                  />
                  {profile.fastingEnabled && (
                    <FastingCard
                      session={fasting}
                      targetHours={profile.fastingTargetHours}
                      onToggle={handleToggleFasting}
                    />
                  )}
                </section>

                {/* 3. FOUR MEALS DIARY */}
                <section className="grid gap-3 md:grid-cols-2">
                  {MEALS.map((meal) => {
                    const items = dayFoods.filter((f) => f.mealType === meal.id);
                    const mealCal = items.reduce((s, i) => s + i.calories, 0);
                    return (
                      <div key={meal.id} className="liquid-glass rounded-[26px] p-4 sm:p-5">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="text-sm font-extrabold text-slate-900">{meal.title}</h3>
                            <p className="tabular-nums text-xs text-slate-500">
                              {mealCal > 0 ? `${mealCal.toLocaleString('vi-VN')} kcal · ${items.length} món` : meal.subtitle}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {items.length === 0 && (
                              <button
                                onClick={() => handleCopyYesterdayMeal(meal.id)}
                                title="Sao chép từ hôm qua"
                                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/75 text-slate-500 transition hover:bg-white hover:text-slate-900"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <motion.button
                              whileTap={{ scale: 0.9 }}
                              onClick={() => openAddModal(meal.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs transition hover:bg-slate-800"
                            >
                              <Plus className="h-4 w-4" />
                            </motion.button>
                          </div>
                        </div>

                        {items.length > 0 && (
                          <div className="mt-3 space-y-1.5 border-t border-slate-200/50 pt-3">
                            {items.map((entry) => (
                              <div
                                key={entry.id}
                                className="flex items-center justify-between gap-2 rounded-2xl bg-white/70 px-3 py-2 text-xs"
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-semibold text-slate-800">{entry.name}</p>
                                  <p className="tabular-nums text-[11px] text-slate-400">
                                    {entry.servings !== 1 ? `${entry.servings}x ` : ''}
                                    {entry.servingLabel} · Đ {entry.protein}g · C {entry.carbs}g · B {entry.fat}g
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="tabular-nums font-bold text-slate-900">{entry.calories}</span>
                                  <button
                                    onClick={() => handleDeleteFoodLog(entry.id)}
                                    className="text-slate-300 transition hover:text-rose-500"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </section>
              </motion.div>
            )}

            {activeTab === 'analytics' && (
              <motion.div
                key="analytics"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
              >
                <AnalyticsView
                  profile={profile}
                  foodLogs={foodLogs}
                  weightLogs={weightLogs}
                  targets={targets}
                  onAddWeight={handleAddWeight}
                />
              </motion.div>
            )}

            {activeTab === 'coach' && (
              <motion.div
                key="coach"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
              >
                <CoachView
                  profile={profile}
                  messages={chatHistory}
                  setMessages={setChatHistory}
                  apiSettings={apiSettings}
                  selectedDate={selectedDate}
                  dailyStats={{
                    consumedCalories: totals.calories,
                    protein: totals.protein,
                    carbs: totals.carbs,
                    fat: totals.fat,
                    fiber: totals.fiber,
                    waterMl: dayWaterMl,
                    todayFoods: dayFoods.map((f) => `${f.name} (${f.calories} kcal)`),
                  }}
                  targets={targets}
                  onQuickAddMeal={(entry) => handleAddFoodEntries([entry])}
                  onNavigateTab={(t) => setActiveTab(t)}
                  onOpenLogger={() => openAddModal()}
                  onAddWater={handleAddWater}
                />
              </motion.div>
            )}

            {activeTab === 'profile' && (
              <motion.div
                key="profile"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
              >
                <ProfileView
                  profile={profile}
                  apiSettings={apiSettings}
                  userEmail={authUser?.email}
                  onLogout={async () => {
                    await logoutUser();
                    setGuestMode(false);
                  }}
                  onUpdateProfile={handleUpdateProfile}
                  onUpdateApiSettings={setApiSettings}
                  onDataImported={handleReloadFromStorage}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* === MOBILE FLOATING APPLE LIQUID GLASS DOCK === */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-40 px-4 pt-2 lg:hidden">
        <div className="liquid-dock mx-auto flex max-w-md items-center justify-between rounded-[28px] px-2.5 py-2">
          {navItems.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-bold transition ${
                  active ? 'text-slate-900' : 'text-slate-400'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="mobileDockPill"
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    className="absolute inset-0 rounded-2xl bg-white/90 shadow-xs"
                  />
                )}
                <Icon className={`relative z-10 h-5 w-5 ${active ? 'text-teal-600' : ''}`} />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}

          {/* Center Floating Add Button */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => openAddModal()}
            aria-label="Thêm món ăn"
            className="mx-1.5 -mt-5 flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 via-sky-500 to-indigo-500 text-white shadow-lg shadow-sky-500/35 ring-4 ring-white/90"
          >
            <Plus className="h-6 w-6 stroke-[2.6]" />
          </motion.button>

          {navItems.slice(2).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-bold transition ${
                  active ? 'text-slate-900' : 'text-slate-400'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="mobileDockPill"
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    className="absolute inset-0 rounded-2xl bg-white/90 shadow-xs"
                  />
                )}
                <Icon className={`relative z-10 h-5 w-5 ${active ? 'text-teal-600' : ''}`} />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Smart Logger Modal */}
      <SmartLoggerModal
        isOpen={loggerOpen}
        defaultMeal={loggerMeal}
        selectedDate={selectedDate}
        allFoods={allFoods}
        favoriteIds={favoriteIds}
        apiSettings={apiSettings}
        onClose={() => setLoggerOpen(false)}
        onAddEntries={handleAddFoodEntries}
        onToggleFavorite={(id) => {
          const next = favoriteIds.includes(id) ? favoriteIds.filter((x) => x !== id) : [...favoriteIds, id];
          setFavoriteIds(next);
          syncRootToCloud(profile, fasting, next, customFoods);
        }}
        onSaveCustomFood={(food) => {
          const next = [food, ...customFoods];
          setCustomFoods(next);
          syncRootToCloud(profile, fasting, favoriteIds, next);
        }}
      />
    </div>
  );
}

const MacroBar: React.FC<{
  label: string;
  value: number;
  target: number;
  color: string;
  textColor: string;
}> = ({ label, value, target, color, textColor }) => {
  const pct = Math.min(100, Math.round((value / Math.max(1, target)) * 100));
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700">{label}</span>
        <span className="tabular-nums font-bold text-slate-900">
          <span className={textColor}>{value}g</span> <span className="font-medium text-slate-400">/ {target}g</span>
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-900/6">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ type: 'spring', stiffness: 80, damping: 18 }}
          className={`h-full rounded-full ${color}`}
        />
      </div>
    </div>
  );
};

export default App;
