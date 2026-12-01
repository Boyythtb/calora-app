import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  Check,
  ChefHat,
  Globe,
  Heart,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  ApiSettings,
  DetectedFoodItem,
  FoodCategory,
  FoodItem,
  FoodLogEntry,
  MealType,
} from '../types/nutrition';
import { analyzeFoodPhoto, analyzeFoodText, searchOnlineFoods } from '../services/aiService';
import { compressImageToBase64 } from '../utils/nutrition';

interface SmartLoggerModalProps {
  isOpen: boolean;
  defaultMeal: MealType;
  selectedDate: string;
  allFoods: FoodItem[];
  favoriteIds: string[];
  apiSettings: ApiSettings;
  onClose: () => void;
  onAddEntries: (entries: Omit<FoodLogEntry, 'id' | 'createdAt'>[]) => void;
  onToggleFavorite: (foodId: string) => void;
  onSaveCustomFood: (food: FoodItem) => void;
}

type LoggerTab = 'search' | 'photo' | 'voice' | 'custom';

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Bữa sáng',
  lunch: 'Bữa trưa',
  dinner: 'Bữa tối',
  snack: 'Bữa phụ',
};

const CATEGORIES: ('Tất cả' | 'Yêu thích' | FoodCategory)[] = [
  'Tất cả',
  'Yêu thích',
  'Món Việt',
  'Hàn · Nhật · Thái',
  'Âu & Healthy',
  'Thịt, Cá & Trứng',
  'Rau & Trái cây',
  'Đồ uống',
  'Ăn vặt & Bánh',
  'Món của tôi',
];

export const SmartLoggerModal: React.FC<SmartLoggerModalProps> = ({
  isOpen,
  defaultMeal,
  selectedDate,
  allFoods,
  favoriteIds,
  apiSettings,
  onClose,
  onAddEntries,
  onToggleFavorite,
  onSaveCustomFood,
}) => {
  const [tab, setTab] = useState<LoggerTab>('search');
  const [mealType, setMealType] = useState<MealType>(defaultMeal);

  // Search state
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'Tất cả' | 'Yêu thích' | FoodCategory>('Tất cả');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [servings, setServings] = useState(1);
  const [onlineResults, setOnlineResults] = useState<FoodItem[]>([]);
  const [searchingOnline, setSearchingOnline] = useState(false);
  const [onlineMessage, setOnlineMessage] = useState<string | null>(null);

  // AI Photo state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoData, setPhotoData] = useState<{ base64: string; mimeType: string } | null>(null);
  const [photoNote, setPhotoNote] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [detectedItems, setDetectedItems] = useState<(DetectedFoodItem & { multiplier: number })[]>([]);

  // AI Voice / Text state
  const [textInput, setTextInput] = useState('');
  const [isListening, setIsListening] = useState(false);

  // Recipe / Custom Food Builder state
  const [customName, setCustomName] = useState('');
  const [customServingLabel, setCustomServingLabel] = useState('1 phần');
  const [recipeServings, setRecipeServings] = useState(1);
  const [ingredients, setIngredients] = useState<{ name: string; calories: number; protein: number; carbs: number; fat: number }[]>([
    { name: '', calories: 0, protein: 0, carbs: 0, fat: 0 },
  ]);

  React.useEffect(() => {
    if (isOpen) {
      setMealType(defaultMeal);
      setAiError(null);
    }
  }, [isOpen, defaultMeal]);

  const filteredFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allFoods.filter((f) => {
      if (category === 'Yêu thích' && !favoriteIds.includes(f.id)) return false;
      if (category !== 'Tất cả' && category !== 'Yêu thích' && f.category !== category) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allFoods, category, favoriteIds, query]);

  const handleOnlineSearch = async () => {
    if (!query.trim()) {
      searchInputRef.current?.focus();
      setOnlineMessage('Hãy nhập tên món ăn hoặc mã vạch vào ô tìm kiếm trước khi bấm Tra cứu.');
      return;
    }
    setSearchingOnline(true);
    setOnlineMessage(null);
    try {
      const results = await searchOnlineFoods(query, apiSettings);
      setOnlineResults(results);
      if (results.length === 0) {
        setOnlineMessage('Không tìm thấy sản phẩm khớp. Bạn thử gõ tên rõ hơn hoặc dùng tab Nói / Gõ nhé.');
      }
    } catch {
      setOnlineResults([]);
      setOnlineMessage('Không thể tra cứu lúc này. Vui lòng thử lại sau giây lát.');
    } finally {
      setSearchingOnline(false);
    }
  };

  const handleConfirmSelectedFood = () => {
    if (!selectedFood) return;
    const mult = Math.max(0.25, servings);
    const isOnlineLookup = selectedFood.id.startsWith('off-') || selectedFood.id.startsWith('ai-lookup-');

    if (isOnlineLookup) {
      const alreadySaved = allFoods.some(
        (f) => f.category === 'Món của tôi' && f.name.toLowerCase() === selectedFood.name.toLowerCase()
      );
      if (!alreadySaved) {
        onSaveCustomFood({
          ...selectedFood,
          id: `custom-${Date.now()}`,
          category: 'Món của tôi',
          isCustom: true,
        });
      }
      setOnlineResults([]);
      setQuery('');
    }

    onAddEntries([
      {
        date: selectedDate,
        mealType,
        foodId: selectedFood.id,
        name: selectedFood.name,
        servings: mult,
        servingLabel: selectedFood.servingLabel,
        grams: Math.round(selectedFood.servingGrams * mult),
        calories: Math.round(selectedFood.calories * mult),
        protein: Math.round(selectedFood.protein * mult * 10) / 10,
        carbs: Math.round(selectedFood.carbs * mult * 10) / 10,
        fat: Math.round(selectedFood.fat * mult * 10) / 10,
        fiber: Math.round(selectedFood.fiber * mult * 10) / 10,
        sugar: Math.round(selectedFood.sugar * mult * 10) / 10,
        sodium: Math.round(selectedFood.sodium * mult),
        source: selectedFood.id.startsWith('off-') ? 'barcode' : selectedFood.isCustom || isOnlineLookup ? 'custom' : 'db',
      },
    ]);
    setSelectedFood(null);
    setServings(1);
    onClose();
  };

  const runPhotoAnalysis = async (base64: string, mimeType: string, note: string) => {
    setAiError(null);
    setAiLoading(true);
    setDetectedItems([]);
    try {
      const items = await analyzeFoodPhoto(base64, mimeType, apiSettings, note);
      if (items.length === 0) {
        setAiError('Chưa nhận diện rõ món ăn trong ảnh này. Bạn hãy thử chụp gần hơn hoặc thêm ghi chú rồi bấm Phân tích lại nhé.');
      } else {
        setDetectedItems(items.map((it) => ({ ...it, multiplier: 1 })));
      }
    } catch {
      setAiError('Không thể phân tích ảnh lúc này. Vui lòng thử lại hoặc chuyển sang tab Nói / Gõ để nhập nhanh.');
    } finally {
      setAiLoading(false);
    }
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAiError(null);
    setAiLoading(true);
    setDetectedItems([]);
    try {
      const compressed = await compressImageToBase64(file, 800, 0.82);
      setPhotoPreview(compressed.previewUrl);
      setPhotoData({ base64: compressed.base64, mimeType: compressed.mimeType });
      await runPhotoAnalysis(compressed.base64, compressed.mimeType, photoNote);
    } catch {
      setAiLoading(false);
      setAiError('Không thể đọc ảnh này. Vui lòng chọn ảnh khác nhé.');
    }
  };

  const handleAnalyzeText = async () => {
    if (!textInput.trim()) return;
    setAiError(null);
    setAiLoading(true);
    setDetectedItems([]);
    try {
      const items = await analyzeFoodText(textInput.trim(), apiSettings);
      setDetectedItems(items.map((it) => ({ ...it, multiplier: 1 })));
    } catch {
      setAiError('Không thể phân tích món ăn lúc này. Vui lòng thử lại sau giây lát.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleToggleVoice = () => {
    const SpeechRecognitionAPI =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      setAiError('Trình duyệt hiện tại chưa hỗ trợ nhập giọng nói.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recognition: any = new SpeechRecognitionAPI();
    recognition.lang = 'vi-VN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setIsListening(true);
    setAiError(null);

    recognition.onresult = (event: { results: { 0: { 0: { transcript: string } } } }) => {
      const transcript = event.results[0][0].transcript;
      setTextInput((prev) => (prev ? `${prev}, ${transcript}` : transcript));
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const handleConfirmDetected = (saveToMyFoods = false) => {
    if (detectedItems.length === 0) return;
    const entries: Omit<FoodLogEntry, 'id' | 'createdAt'>[] = detectedItems.map((it) => {
      const m = it.multiplier;
      if (saveToMyFoods) {
        onSaveCustomFood({
          id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: it.name,
          category: 'Món của tôi',
          servingLabel: it.servingLabel,
          servingGrams: Math.round(it.grams * m),
          calories: Math.round(it.calories * m),
          protein: Math.round(it.protein * m * 10) / 10,
          carbs: Math.round(it.carbs * m * 10) / 10,
          fat: Math.round(it.fat * m * 10) / 10,
          fiber: Math.round((it.fiber || 0) * m * 10) / 10,
          sugar: Math.round((it.sugar || 0) * m * 10) / 10,
          sodium: Math.round((it.sodium || 0) * m),
          isCustom: true,
        });
      }
      return {
        date: selectedDate,
        mealType,
        name: it.name,
        servings: m,
        servingLabel: it.servingLabel,
        grams: Math.round(it.grams * m),
        calories: Math.round(it.calories * m),
        protein: Math.round(it.protein * m * 10) / 10,
        carbs: Math.round(it.carbs * m * 10) / 10,
        fat: Math.round(it.fat * m * 10) / 10,
        fiber: Math.round((it.fiber || 0) * m * 10) / 10,
        sugar: Math.round((it.sugar || 0) * m * 10) / 10,
        sodium: Math.round((it.sodium || 0) * m),
        source: tab === 'photo' ? 'ai-photo' : 'ai-text',
      };
    });

    onAddEntries(entries);
    setDetectedItems([]);
    setPhotoPreview(null);
    setTextInput('');
    onClose();
  };

  const handleCreateRecipe = () => {
    if (!customName.trim()) return;
    const div = Math.max(1, recipeServings);
    const totals = ingredients.reduce(
      (acc, cur) => ({
        calories: acc.calories + (Number(cur.calories) || 0),
        protein: acc.protein + (Number(cur.protein) || 0),
        carbs: acc.carbs + (Number(cur.carbs) || 0),
        fat: acc.fat + (Number(cur.fat) || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
    const newFood: FoodItem = {
      id: `custom-${Date.now()}`,
      name: customName.trim(),
      category: 'Món của tôi',
      servingLabel: customServingLabel.trim() || '1 phần',
      servingGrams: 200,
      calories: Math.round(totals.calories / div),
      protein: Math.round((totals.protein / div) * 10) / 10,
      carbs: Math.round((totals.carbs / div) * 10) / 10,
      fat: Math.round((totals.fat / div) * 10) / 10,
      fiber: 2,
      sugar: 2,
      sodium: 200,
      isCustom: true,
      recipeIngredients: ingredients.filter((i) => i.name.trim() || i.calories > 0),
      recipeServings: div,
    };
    onSaveCustomFood(newFood);
    onAddEntries([
      {
        date: selectedDate,
        mealType,
        foodId: newFood.id,
        name: newFood.name,
        servings: 1,
        servingLabel: newFood.servingLabel,
        grams: newFood.servingGrams,
        calories: newFood.calories,
        protein: newFood.protein,
        carbs: newFood.carbs,
        fat: newFood.fat,
        fiber: newFood.fiber,
        sugar: newFood.sugar,
        sodium: newFood.sodium,
        source: 'custom',
      },
    ]);
    setCustomName('');
    setIngredients([{ name: '', calories: 0, protein: 0, carbs: 0, fat: 0 }]);
    setRecipeServings(1);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 240, damping: 26 }}
            className="liquid-glass relative z-10 flex h-[86dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[32px] sm:h-[680px] sm:max-h-[88vh] sm:rounded-[32px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200/60 px-5 py-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Thêm vào nhật ký</h2>
                <div className="mt-1 flex gap-1.5">
                  {(Object.keys(MEAL_LABELS) as MealType[]).map((m) => (
                    <button
                      key={m}
                      onClick={() => setMealType(m)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                        mealType === m
                          ? 'bg-slate-900 text-white'
                          : 'bg-white/70 text-slate-500 hover:bg-white'
                      }`}
                    >
                      {MEAL_LABELS[m]}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-slate-500 transition hover:bg-white hover:text-slate-900"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Segmented Liquid Glass Tabs */}
            <div className="px-5 pt-3">
              <div className="grid grid-cols-4 gap-1 rounded-2xl bg-slate-900/5 p-1">
                {(
                  [
                    { id: 'search', label: 'Kho món', icon: Search },
                    { id: 'photo', label: 'Chụp ảnh', icon: Camera },
                    { id: 'voice', label: 'Nói / Gõ', icon: Sparkles },
                    { id: 'custom', label: 'Tự tạo', icon: ChefHat },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setTab(item.id);
                        setAiError(null);
                      }}
                      className={`relative flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                        active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      {active && (
                        <motion.div
                          layoutId="loggerTabPill"
                          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                          className="absolute inset-0 rounded-xl bg-white shadow-sm"
                        />
                      )}
                      <Icon className="relative z-10 h-3.5 w-3.5" />
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable / Pinned Body */}
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-5 pt-4">
              {tab === 'search' && (
                <div className="flex min-h-0 flex-1 flex-col gap-3">
                  {/* Pinned Search & Categories Header */}
                  <div className="shrink-0 space-y-3">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={query}
                          onChange={(e) => {
                            setQuery(e.target.value);
                            if (onlineMessage) setOnlineMessage(null);
                          }}
                          onKeyDown={(e) => e.key === 'Enter' && handleOnlineSearch()}
                          placeholder="Tìm món Việt, Hàn, Nhật, Âu hoặc mã vạch..."
                          className="w-full rounded-2xl border border-white/80 bg-white/85 py-2.5 pr-4 pl-10 text-sm text-slate-900 outline-none focus:border-teal-500"
                        />
                      </div>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={handleOnlineSearch}
                        disabled={searchingOnline}
                        title="Tra cứu toàn cầu (OpenFoodFacts / Mã vạch / AI)"
                        className="flex shrink-0 items-center gap-1.5 rounded-2xl bg-slate-900 px-3.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-50"
                      >
                        {searchingOnline ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Globe className="h-3.5 w-3.5" />}
                        <span className="hidden sm:inline">Tra cứu</span>
                      </motion.button>
                    </div>

                    {onlineMessage && (
                      <p className="rounded-xl bg-amber-50/90 px-3 py-2 text-xs font-medium text-amber-800">
                        {onlineMessage}
                      </p>
                    )}

                    {/* Category Pills (wrap neatly on desktop, swipeable + wheel-scrollable on mobile) */}
                    <div
                      onWheel={(e) => {
                        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                          e.currentTarget.scrollLeft += e.deltaY;
                        }
                      }}
                      className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible"
                    >
                      {CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          onClick={() => setCategory(cat)}
                          className={`flex h-8 shrink-0 items-center whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition ${
                            category === cat
                              ? 'bg-teal-600 text-white shadow-xs'
                              : 'bg-white/75 text-slate-600 hover:bg-white'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    {/* Selected Food Portion Drawer */}
                    {selectedFood && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-2xl border border-teal-200 bg-teal-50/90 p-3.5"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-sm font-bold text-slate-900">{selectedFood.name}</p>
                            <p className="text-xs text-slate-500">{selectedFood.servingLabel}</p>
                          </div>
                          <button onClick={() => setSelectedFood(null)} className="text-slate-400 hover:text-slate-700">
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-1.5">
                            {[0.5, 1, 1.5, 2].map((s) => (
                              <button
                                key={s}
                                onClick={() => setServings(s)}
                                className={`rounded-xl px-2.5 py-1 text-xs font-bold ${
                                  servings === s ? 'bg-teal-600 text-white' : 'bg-white text-slate-700'
                                }`}
                              >
                                {s}x
                              </button>
                            ))}
                          </div>
                          <div className="tabular-nums text-right text-xs">
                            <span className="text-base font-extrabold text-teal-800">
                              {Math.round(selectedFood.calories * servings)} kcal
                            </span>
                            <p className="text-[11px] text-slate-600">
                              Đ {Math.round(selectedFood.protein * servings)}g · C {Math.round(selectedFood.carbs * servings)}g · B{' '}
                              {Math.round(selectedFood.fat * servings)}g
                            </p>
                          </div>
                        </div>
                        <motion.button
                          whileTap={{ scale: 0.97 }}
                          onClick={handleConfirmSelectedFood}
                          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-600 py-2.5 text-xs font-bold text-white shadow-sm"
                        >
                          <Check className="h-4 w-4" />
                          Thêm vào {MEAL_LABELS[mealType]}
                        </motion.button>
                      </motion.div>
                    )}
                  </div>

                  {/* ONLY THIS FOOD LIST SCROLLS */}
                  <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pb-5">
                    {onlineResults.length > 0 && (category === 'Tất cả' || category === 'Món của tôi') && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-600">
                            Kết quả tra cứu trực tuyến
                          </p>
                          <button
                            onClick={() => setOnlineResults([])}
                            className="text-[11px] font-semibold text-slate-400 hover:text-slate-700"
                          >
                            Ẩn kết quả
                          </button>
                        </div>
                        {onlineResults.map((food) => (
                          <button
                            key={food.id}
                            onClick={() => {
                              setSelectedFood(food);
                              setServings(1);
                            }}
                            className="flex w-full items-center justify-between rounded-2xl bg-sky-50/85 px-3.5 py-2.5 text-left transition hover:bg-sky-50"
                          >
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{food.name}</p>
                              <p className="text-[11px] text-slate-500">
                                {food.servingLabel} · Đ {food.protein}g · C {food.carbs}g · B {food.fat}g
                              </p>
                            </div>
                            <span className="tabular-nums text-sm font-bold text-sky-700">{food.calories} kcal</span>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      {filteredFoods.map((food) => {
                        const isFav = favoriteIds.includes(food.id);
                        return (
                          <div
                            key={food.id}
                            className="flex items-center justify-between rounded-2xl bg-white/80 px-3.5 py-2.5 transition hover:bg-white"
                          >
                            <button
                              onClick={() => {
                                setSelectedFood(food);
                                setServings(1);
                              }}
                              className="flex-1 text-left"
                            >
                              <p className="text-sm font-semibold text-slate-900">{food.name}</p>
                              <p className="text-[11px] text-slate-500">
                                {food.servingLabel} · Đ {food.protein}g · C {food.carbs}g · B {food.fat}g
                              </p>
                            </button>
                            <div className="flex items-center gap-2.5">
                              <span className="tabular-nums text-sm font-bold text-slate-800">{food.calories}</span>
                              <button
                                onClick={() => onToggleFavorite(food.id)}
                                className={`p-1 transition ${isFav ? 'text-rose-500' : 'text-slate-300 hover:text-rose-400'}`}
                              >
                                <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-500' : ''}`} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      {filteredFoods.length === 0 && onlineResults.length === 0 && (
                        <div className="rounded-2xl bg-white/60 p-6 text-center text-xs text-slate-500">
                          Không có trong kho sẵn. Bạn hãy bấm nút <b>Tra cứu</b> (biểu tượng quả cầu) hoặc chuyển sang tab <b>Nói / Gõ</b> để AI tự tính nhé!
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'photo' && (
                <div className="flex-1 space-y-3.5 overflow-y-auto pb-5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />

                  <input
                    type="text"
                    value={photoNote}
                    onChange={(e) => setPhotoNote(e.target.value)}
                    placeholder="Ghi chú thêm (tùy chọn, vd: 1 ly nước lọc, ít đường...)"
                    className="w-full rounded-2xl border border-white/80 bg-white/85 px-4 py-2.5 text-xs text-slate-800 outline-none focus:border-teal-500"
                  />

                  <div className="relative overflow-hidden rounded-3xl border-2 border-dashed border-teal-300/80 bg-white/60 p-4 text-center">
                    {photoPreview ? (
                      <div className="relative flex flex-col items-center">
                        <img src={photoPreview} alt="Món ăn" className="max-h-44 rounded-2xl object-cover shadow-md" />
                        {aiLoading && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl bg-slate-900/45 text-white backdrop-blur-xs">
                            <Loader2 className="h-6 w-6 animate-spin" />
                            <span className="text-xs font-bold">Đang nhận diện món ăn...</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        onClick={() => fileInputRef.current?.click()}
                        className="flex w-full flex-col items-center justify-center gap-2 py-4"
                      >
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-sky-500 text-white shadow-md">
                          <Camera className="h-6 w-6" />
                        </div>
                        <p className="text-sm font-bold text-slate-800">Chụp hoặc chọn ảnh món ăn</p>
                        <p className="text-xs text-slate-500">Hỗ trợ cả ảnh món ăn & bảng thành phần dinh dưỡng</p>
                      </motion.button>
                    )}
                  </div>

                  {photoPreview && (
                    <div className="flex gap-2">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => fileInputRef.current?.click()}
                        disabled={aiLoading}
                        className="flex-1 rounded-2xl bg-white/85 py-2.5 text-xs font-bold text-slate-700 shadow-xs disabled:opacity-50"
                      >
                        Chọn ảnh khác
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => photoData && runPhotoAnalysis(photoData.base64, photoData.mimeType, photoNote)}
                        disabled={aiLoading || !photoData}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-teal-600 to-sky-600 py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-50"
                      >
                        {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                        Phân tích lại
                      </motion.button>
                    </div>
                  )}

                  {aiError && <p className="rounded-2xl bg-rose-50 p-3 text-xs font-medium text-rose-600">{aiError}</p>}

                  {detectedItems.length > 0 && (
                    <DetectedReviewList
                      items={detectedItems}
                      setItems={setDetectedItems}
                      mealLabel={MEAL_LABELS[mealType]}
                      onConfirm={handleConfirmDetected}
                    />
                  )}
                </div>
              )}

              {tab === 'voice' && (
                <div className="flex-1 space-y-4 overflow-y-auto pb-5">
                  <div className="relative">
                    <textarea
                      rows={3}
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="Ví dụ: Sáng nay ăn 1 tô phở bò tái, 1 quả trứng chần và 1 ly cà phê sữa ít đường..."
                      className="w-full rounded-2xl border border-white/80 bg-white/85 p-3.5 pr-12 text-sm text-slate-900 outline-none focus:border-teal-500"
                    />
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={handleToggleVoice}
                      title="Nhập bằng giọng nói tiếng Việt"
                      className={`absolute right-3 bottom-3 flex h-9 w-9 items-center justify-center rounded-xl transition ${
                        isListening
                          ? 'animate-pulse bg-rose-500 text-white shadow-md shadow-rose-500/30'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    </motion.button>
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={handleAnalyzeText}
                    disabled={aiLoading || !textInput.trim()}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 to-sky-600 py-3 text-sm font-bold text-white shadow-md shadow-teal-600/20 disabled:opacity-45"
                  >
                    {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    Phân tích dinh dưỡng ngay
                  </motion.button>

                  {aiError && <p className="rounded-2xl bg-rose-50 p-3 text-xs font-medium text-rose-600">{aiError}</p>}

                  {detectedItems.length > 0 && (
                    <DetectedReviewList
                      items={detectedItems}
                      setItems={setDetectedItems}
                      mealLabel={MEAL_LABELS[mealType]}
                      onConfirm={handleConfirmDetected}
                    />
                  )}
                </div>
              )}

              {tab === 'custom' && (
                <div className="flex-1 space-y-3.5 overflow-y-auto pb-5">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">Tên món / Công thức</label>
                      <input
                        type="text"
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        placeholder="VD: Cơm ức gà meal-prep"
                        className="w-full rounded-2xl border border-white/80 bg-white/85 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">Đơn vị</label>
                        <input
                          type="text"
                          value={customServingLabel}
                          onChange={(e) => setCustomServingLabel(e.target.value)}
                          className="w-full rounded-2xl border border-white/80 bg-white/85 px-3 py-2.5 text-sm outline-none focus:border-teal-500"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">Chia khẩu phần</label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={recipeServings}
                          onChange={(e) => setRecipeServings(Math.max(1, Number(e.target.value) || 1))}
                          className="tabular-nums w-full rounded-2xl border border-white/80 bg-white/85 px-3 py-2.5 text-sm font-bold outline-none focus:border-teal-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-600">Nguyên liệu (tổng cả nồi / món)</span>
                      <button
                        onClick={() => setIngredients((prev) => [...prev, { name: '', calories: 0, protein: 0, carbs: 0, fat: 0 }])}
                        className="flex items-center gap-1 text-xs font-bold text-teal-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Thêm nguyên liệu
                      </button>
                    </div>
                    {ingredients.map((ing, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1.5 rounded-2xl bg-white/75 p-2.5">
                        <input
                          placeholder="Tên nguyên liệu"
                          value={ing.name}
                          onChange={(e) =>
                            setIngredients((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                          }
                          className="col-span-12 rounded-xl bg-white px-2.5 py-1.5 text-xs outline-none sm:col-span-4"
                        />
                        <input
                          type="number"
                          placeholder="Kcal"
                          value={ing.calories || ''}
                          onChange={(e) =>
                            setIngredients((p) =>
                              p.map((x, i) => (i === idx ? { ...x, calories: Number(e.target.value) || 0 } : x))
                            )
                          }
                          className="tabular-nums col-span-3 rounded-xl bg-white px-2 py-1.5 text-xs outline-none sm:col-span-2"
                        />
                        <input
                          type="number"
                          placeholder="Đạm"
                          value={ing.protein || ''}
                          onChange={(e) =>
                            setIngredients((p) =>
                              p.map((x, i) => (i === idx ? { ...x, protein: Number(e.target.value) || 0 } : x))
                            )
                          }
                          className="tabular-nums col-span-3 rounded-xl bg-white px-2 py-1.5 text-xs outline-none sm:col-span-2"
                        />
                        <input
                          type="number"
                          placeholder="Carb"
                          value={ing.carbs || ''}
                          onChange={(e) =>
                            setIngredients((p) =>
                              p.map((x, i) => (i === idx ? { ...x, carbs: Number(e.target.value) || 0 } : x))
                            )
                          }
                          className="tabular-nums col-span-3 rounded-xl bg-white px-2 py-1.5 text-xs outline-none sm:col-span-2"
                        />
                        <div className="col-span-3 flex items-center gap-1 sm:col-span-2">
                          <input
                            type="number"
                            placeholder="Béo"
                            value={ing.fat || ''}
                            onChange={(e) =>
                              setIngredients((p) =>
                                p.map((x, i) => (i === idx ? { ...x, fat: Number(e.target.value) || 0 } : x))
                              )
                            }
                            className="tabular-nums w-full rounded-xl bg-white px-2 py-1.5 text-xs outline-none"
                          />
                          {ingredients.length > 1 && (
                            <button
                              onClick={() => setIngredients((p) => p.filter((_, i) => i !== idx))}
                              className="text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={handleCreateRecipe}
                    disabled={!customName.trim()}
                    className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-slate-900 py-3 text-sm font-bold text-white disabled:opacity-40"
                  >
                    <Check className="h-4 w-4" />
                    Lưu vào Món của tôi & Thêm vào {MEAL_LABELS[mealType]}
                  </motion.button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

const DetectedReviewList: React.FC<{
  items: (DetectedFoodItem & { multiplier: number })[];
  setItems: React.Dispatch<React.SetStateAction<(DetectedFoodItem & { multiplier: number })[]>>;
  mealLabel: string;
  onConfirm: (saveToMyFoods: boolean) => void;
}> = ({ items, setItems, mealLabel, onConfirm }) => {
  const [saveCustom, setSaveCustom] = useState(false);

  return (
    <div className="space-y-2.5">
      <p className="text-xs font-bold text-slate-600">Xác nhận & điều chỉnh khẩu phần:</p>
      {items.map((item, idx) => (
        <div key={idx} className="rounded-2xl bg-white/85 p-3.5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-slate-900">{item.name}</p>
              <p className="text-[11px] text-slate-500">
                {item.servingLabel} (~{Math.round(item.grams * item.multiplier)}g)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="tabular-nums text-sm font-extrabold text-teal-700">
                {Math.round(item.calories * item.multiplier)} kcal
              </span>
              <button
                onClick={() => setItems((p) => p.filter((_, i) => i !== idx))}
                className="text-slate-400 hover:text-rose-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="flex gap-1">
              {[0.5, 0.75, 1, 1.5, 2].map((m) => (
                <button
                  key={m}
                  onClick={() => setItems((p) => p.map((x, i) => (i === idx ? { ...x, multiplier: m } : x)))}
                  className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                    item.multiplier === m ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {m}x
                </button>
              ))}
            </div>
            <span className="tabular-nums text-[11px] text-slate-500">
              Đ {Math.round(item.protein * item.multiplier)}g · C {Math.round(item.carbs * item.multiplier)}g · B{' '}
              {Math.round(item.fat * item.multiplier)}g
            </span>
          </div>
        </div>
      ))}

      <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
        <input
          type="checkbox"
          checked={saveCustom}
          onChange={(e) => setSaveCustom(e.target.checked)}
          className="rounded border-slate-300 text-teal-600"
        />
        Lưu các món này vào "Món của tôi" để lần sau chọn nhanh
      </label>

      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={() => onConfirm(saveCustom)}
        className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-slate-900 py-3 text-sm font-bold text-white shadow-md"
      >
        <Check className="h-4 w-4" />
        Lưu vào {mealLabel}
      </motion.button>
    </div>
  );
};
