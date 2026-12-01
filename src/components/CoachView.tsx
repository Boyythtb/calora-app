import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Droplets, Home, Loader2, Plus, Send, Settings, Sparkles, Trash2, Utensils } from 'lucide-react';
import {
  ApiSettings,
  ChatMessage,
  DetectedFoodItem,
  FoodLogEntry,
  MacroTargets,
  MealType,
  UserProfile,
} from '../types/nutrition';
import { chatWithCoach, suggestSmartMeals } from '../services/aiService';

interface CoachViewProps {
  profile: UserProfile;
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  apiSettings: ApiSettings;
  selectedDate: string;
  dailyStats: {
    consumedCalories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    waterMl: number;
    todayFoods: string[];
  };
  targets: MacroTargets;
  onQuickAddMeal: (entry: Omit<FoodLogEntry, 'id' | 'createdAt'>) => void;
  onNavigateTab: (tab: 'home' | 'analytics' | 'profile') => void;
  onOpenLogger: () => void;
  onAddWater: (deltaMl: number) => void;
}

export const CoachView: React.FC<CoachViewProps> = ({
  profile,
  messages,
  setMessages,
  apiSettings,
  selectedDate,
  dailyStats,
  targets,
  onQuickAddMeal,
  onNavigateTab,
  onOpenLogger,
  onAddWater,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [addedKey, setAddedKey] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const remainingCal = Math.max(0, targets.calories - dailyStats.consumedCalories);
  const remainingProtein = Math.max(0, targets.proteinG - dailyStats.protein);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: Date.now(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const reply = await chatWithCoach(
        nextHistory,
        {
          ...dailyStats,
          targetCalories: targets.calories,
          targetProtein: targets.proteinG,
          waterGoalMl: profile.waterGoalMl,
        },
        profile,
        apiSettings
      );
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', content: reply, timestamp: Date.now() },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: 'Hiện trợ lý đang hơi bận một chút, bạn thử nhắn lại sau vài giây nhé!',
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestSmartMeals = async (promptNote = '') => {
    if (loading) return;
    const label = promptNote
      ? `Gợi ý món từ: ${promptNote}`
      : `Gợi ý 3 món ăn khớp phần còn lại (${Math.round(remainingCal)} kcal, ${Math.round(remainingProtein)}g đạm)`;
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', content: label, timestamp: Date.now() }]);
    setLoading(true);
    try {
      const items = await suggestSmartMeals(remainingCal, remainingProtein, promptNote, apiSettings);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: `Dưới đây là 3 gợi ý vừa vặn với ngân sách còn lại của bạn hôm nay (~${Math.round(remainingCal)} kcal). Chạm nút + để thêm thẳng vào nhật ký nhé:`,
          timestamp: Date.now(),
          suggestedItems: items,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: 'Chưa thể tạo gợi ý lúc này, bạn thử lại sau giây lát nhé!',
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const inferMealType = (): MealType => {
    const h = new Date().getHours();
    if (h < 10) return 'breakfast';
    if (h < 14) return 'lunch';
    if (h < 21) return 'dinner';
    return 'snack';
  };

  const handleAddSuggested = (item: DetectedFoodItem, key: string) => {
    onQuickAddMeal({
      date: selectedDate,
      mealType: inferMealType(),
      name: item.name,
      servings: 1,
      servingLabel: item.servingLabel,
      grams: item.grams,
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fat: item.fat,
      fiber: item.fiber || 2,
      sugar: item.sugar || 0,
      sodium: item.sodium || 0,
      source: 'ai-text',
    });
    setAddedKey(key);
    setTimeout(() => setAddedKey(null), 1600);
  };

  return (
    <div className="liquid-glass flex h-[calc(100dvh-220px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] min-h-[380px] flex-col overflow-hidden rounded-[28px] lg:h-[calc(100vh-110px)]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200/60 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 via-sky-500 to-indigo-500 text-white shadow-md shadow-sky-500/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">Trợ lý Dinh dưỡng Calora</h2>
            <p className="text-xs text-slate-500">
              Còn {Math.round(remainingCal)} kcal · {Math.round(remainingProtein)}g đạm hôm nay
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            onClick={() => setMessages([])}
            title="Xóa cuộc trò chuyện"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-white/80 hover:text-rose-500"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Quick Actions Strip */}
      <div className="flex gap-2 overflow-x-auto border-b border-slate-200/40 bg-white/35 px-4 py-2.5">
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => handleSuggestSmartMeals()}
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-teal-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs"
        >
          <Utensils className="h-3.5 w-3.5" />
          Gợi ý món vừa calo còn lại
        </motion.button>
        {[
          'Đánh giá thực đơn hôm nay giúp mình',
          'Lỡ ăn đồ ngọt hơi lố, mai cân bằng sao?',
          'Tủ lạnh còn trứng, ức gà và rau xanh nấu gì ngon?',
        ].map((q) => (
          <motion.button
            key={q}
            whileTap={{ scale: 0.96 }}
            onClick={() => sendMessage(q)}
            className="shrink-0 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-white"
          >
            {q}
          </motion.button>
        ))}
      </div>

      {/* Messages Area */}
      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-3xl bg-white/80 text-teal-600 shadow-sm">
              <Sparkles className="h-7 w-7" />
            </div>
            <p className="text-base font-bold text-slate-900">Hôm nay mình có thể giúp gì cho {profile.name}?</p>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Hỏi bất cứ điều gì về thực đơn, cách chọn món khi đi ăn ngoài, hoặc bấm nút gợi ý phía trên để chọn món khớp số calo còn lại.
            </p>
          </div>
        )}

        {messages.map((m) => {
          const isUser = m.role === 'user';
          const links = isUser ? [] : extractActionLinks(m.content);
          return (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-[22px] px-4 py-3 text-[13.5px] leading-relaxed sm:max-w-[80%] ${
                  isUser
                    ? 'whitespace-pre-wrap rounded-br-md bg-slate-900 text-white shadow-sm'
                    : 'rounded-bl-md bg-white/88 text-slate-800 shadow-xs'
                }`}
              >
                {isUser ? m.content : <FormattedCoachMessage text={m.content} />}
              </div>

              {/* Contextual App Deep Links */}
              {links.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {links.includes('LOGGER') && (
                    <button
                      onClick={onOpenLogger}
                      className="flex items-center gap-1 rounded-full bg-teal-600 px-3 py-1 text-[11px] font-bold text-white shadow-xs transition hover:bg-teal-700"
                    >
                      <Plus className="h-3 w-3" />
                      Mở thêm món
                    </button>
                  )}
                  {links.includes('WATER') && (
                    <button
                      onClick={() => onAddWater(200)}
                      className="flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1 text-[11px] font-bold text-sky-700 ring-1 ring-sky-200 transition hover:bg-sky-100"
                    >
                      <Droplets className="h-3 w-3" />
                      +200ml nước ngay
                    </button>
                  )}
                  {links.includes('ANALYTICS') && (
                    <button
                      onClick={() => onNavigateTab('analytics')}
                      className="flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-slate-700 shadow-xs transition hover:bg-white"
                    >
                      <BarChart3 className="h-3 w-3 text-indigo-600" />
                      Xem phân tích
                    </button>
                  )}
                  {links.includes('PROFILE') && (
                    <button
                      onClick={() => onNavigateTab('profile')}
                      className="flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-slate-700 shadow-xs transition hover:bg-white"
                    >
                      <Settings className="h-3 w-3 text-slate-600" />
                      Chỉnh mục tiêu
                    </button>
                  )}
                  {links.includes('HOME') && (
                    <button
                      onClick={() => onNavigateTab('home')}
                      className="flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-slate-700 shadow-xs transition hover:bg-white"
                    >
                      <Home className="h-3 w-3 text-teal-600" />
                      Về tổng quan
                    </button>
                  )}
                </div>
              )}

              {m.suggestedItems && m.suggestedItems.length > 0 && (
                <div className="mt-2 grid w-full max-w-[92%] gap-2 sm:max-w-[82%]">
                  {m.suggestedItems.map((item, idx) => {
                    const key = `${m.id}-${idx}`;
                    const isAdded = addedKey === key;
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-white bg-white/85 px-3.5 py-2.5 shadow-xs"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900">{item.name}</p>
                          <p className="tabular-nums text-[11px] text-slate-500">
                            {item.servingLabel} · <b className="text-teal-700">{item.calories} kcal</b> · Đ {item.protein}g · C{' '}
                            {item.carbs}g · B {item.fat}g
                          </p>
                        </div>
                        <motion.button
                          whileTap={{ scale: 0.92 }}
                          onClick={() => handleAddSuggested(item, key)}
                          className={`flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                            isAdded ? 'bg-teal-100 text-teal-800' : 'bg-slate-900 text-white'
                          }`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {isAdded ? 'Đã thêm' : 'Thêm'}
                        </motion.button>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" />
            Trợ lý đang suy nghĩ...
          </div>
        )}
      </div>

      {/* Input Bar */}
      <div className="border-t border-slate-200/60 bg-white/55 p-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhắn tin với trợ lý dinh dưỡng..."
            className="flex-1 rounded-2xl border border-white bg-white/90 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
          />
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="submit"
            disabled={loading || !input.trim()}
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </motion.button>
        </form>
      </div>
    </div>
  );
};

type ActionLinkType = 'LOGGER' | 'WATER' | 'ANALYTICS' | 'PROFILE' | 'HOME';

function extractActionLinks(text: string): ActionLinkType[] {
  const found = new Set<ActionLinkType>();
  const matches = text.match(/\[LINK:(LOGGER|WATER|ANALYTICS|PROFILE|HOME)\]/g);
  if (matches) {
    for (const m of matches) {
      const code = m.replace('[LINK:', '').replace(']', '') as ActionLinkType;
      found.add(code);
    }
  }
  return Array.from(found);
}

function renderInlineBold(line: string): React.ReactNode {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

const FormattedCoachMessage: React.FC<{ text: string }> = ({ text }) => {
  const cleaned = text
    .replace(/\[LINK:(LOGGER|WATER|ANALYTICS|PROFILE|HOME)\]/g, '')
    .trim();

  const lines = cleaned.split('\n');

  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line || /^[-*_]{3,}$/.test(line)) return null;

        // Skip markdown table separator rows like |---|---|
        if (/^\|[\s:-]+\|$/.test(line) || /^\|(\s*-+\s*\|)+$/.test(line)) return null;

        // Clean table rows into compact pill-like rows if any model still outputs a table
        if (line.startsWith('|') && line.endsWith('|')) {
          const cells = line
            .slice(1, -1)
            .split('|')
            .map((c) => c.trim())
            .filter(Boolean);
          if (cells.length === 0) return null;
          return (
            <div key={idx} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50/90 px-3 py-1.5 text-xs">
              <span className="font-semibold text-slate-800">{renderInlineBold(cells[0])}</span>
              <span className="tabular-nums text-slate-500">{renderInlineBold(cells.slice(1).join(' · '))}</span>
            </div>
          );
        }

        // Headings (###, ####)
        if (/^#{1,4}\s+/.test(line)) {
          const title = line.replace(/^#{1,4}\s+/, '');
          return (
            <p key={idx} className="pt-1.5 text-[13.5px] font-extrabold text-teal-800 first:pt-0">
              {renderInlineBold(title)}
            </p>
          );
        }

        // Blockquotes (>)
        if (line.startsWith('>')) {
          const body = line.replace(/^>\s*/, '');
          return (
            <div key={idx} className="border-l-2 border-teal-400 pl-2.5 text-xs text-slate-600">
              {renderInlineBold(body)}
            </div>
          );
        }

        // Bullet points (-, *, •)
        if (/^[-*•]\s+/.test(line)) {
          const content = line.replace(/^[-*•]\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
              <span className="flex-1">{renderInlineBold(content)}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
};
