import {
  ApiSettings,
  ChatMessage,
  DetectedFoodItem,
  FoodItem,
  UserProfile,
} from '../types/nutrition';

const GEMINI_MODELS = ['gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const GROQ_CHAT_MODELS = ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'];

interface GeminiPart {
  text?: string;
  inlineData?: { mimeType: string; data: string };
}

async function callGeminiOnce(
  apiKey: string,
  model: string,
  parts: GeminiPart[],
  jsonMode = false
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: jsonMode ? 0.2 : 0.7,
        ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Gemini ${model} (${res.status}): ${errText.slice(0, 140)}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty response');
  return text;
}

async function callGeminiWithRotation(
  settings: ApiSettings,
  parts: GeminiPart[],
  jsonMode = false
): Promise<string> {
  const keys = [settings.geminiKey1, settings.geminiKey2].filter((k) => k.trim().length > 0);
  const errors: string[] = [];

  for (const rawKey of keys) {
    const key = rawKey.trim();
    for (const model of GEMINI_MODELS) {
      try {
        return await callGeminiOnce(key, model, parts, jsonMode);
      } catch (e) {
        errors.push(e instanceof Error ? e.message : String(e));
      }
    }
  }
  throw new Error(errors.join(' | ') || 'Chưa cấu hình khóa AI');
}

async function callGroq(
  apiKey: string,
  messages: { role: 'system' | 'user' | 'assistant'; content: unknown }[],
  jsonMode = false
): Promise<string> {
  if (!apiKey.trim()) throw new Error('Chưa cấu hình khóa trò chuyện');
  const errors: string[] = [];

  for (const model of GROQ_CHAT_MODELS) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: jsonMode ? 0.2 : 0.75,
          ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => res.statusText);
        throw new Error(`Groq ${model} (${res.status}): ${errText.slice(0, 140)}`);
      }

      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content) throw new Error('Empty response');
      return content;
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  }
  throw new Error(errors.join(' | ') || 'Lỗi kết nối Groq');
}

function parseFoodArray(rawText: string): DetectedFoodItem[] {
  const cleaned = rawText
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();
  const jsonMatch = cleaned.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
  const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);
  const items = Array.isArray(parsed) ? parsed : parsed.items || parsed.foods || [];
  return items.map((item: Record<string, unknown>) => ({
    name: String(item.name || 'Món ăn'),
    servingLabel: String(item.servingLabel || '1 phần'),
    grams: Math.max(10, Math.round(Number(item.grams) || 150)),
    calories: Math.max(0, Math.round(Number(item.calories) || 0)),
    protein: Math.max(0, Math.round((Number(item.protein) || 0) * 10) / 10),
    carbs: Math.max(0, Math.round((Number(item.carbs) || 0) * 10) / 10),
    fat: Math.max(0, Math.round((Number(item.fat) || 0) * 10) / 10),
    fiber: Math.max(0, Math.round((Number(item.fiber) || 0) * 10) / 10),
    sugar: Math.max(0, Math.round((Number(item.sugar) || 0) * 10) / 10),
    sodium: Math.max(0, Math.round(Number(item.sodium) || 0)),
  }));
}

const FOOD_JSON_SCHEMA_PROMPT = `Bạn là chuyên gia dinh dưỡng toàn cầu am hiểu ẩm thực Việt Nam, châu Á và phương Tây.
Hãy phân tích món ăn và trả về DUY NHẤT JSON hợp lệ (không thêm chữ giải thích bên ngoài) theo mẫu:
{
  "items": [
    {
      "name": "Tên món ăn bằng tiếng Việt gọn gàng",
      "servingLabel": "Khẩu phần thực tế (vd: 1 tô vừa, 1 đĩa, 1 ly 500ml)",
      "grams": 250,
      "calories": 380,
      "protein": 22.0,
      "carbs": 45.0,
      "fat": 11.5,
      "fiber": 3.0,
      "sugar": 4.0,
      "sodium": 650
    }
  ]
}
Lưu ý: Ước lượng sát thực tế (bao gồm dầu mỡ, nước sốt, topping nếu có). Nếu là ảnh bảng thành phần dinh dưỡng (Nutrition Facts), hãy đọc chính xác số liệu theo 1 khẩu phần.`;

export async function analyzeFoodPhoto(
  base64: string,
  mimeType: string,
  settings: ApiSettings,
  extraNote = ''
): Promise<DetectedFoodItem[]> {
  const prompt = extraNote
    ? `${FOOD_JSON_SCHEMA_PROMPT}\nGhi chú thêm: "${extraNote}"`
    : `${FOOD_JSON_SCHEMA_PROMPT}\nNhận diện tất cả món ăn, đồ uống hoặc bảng thành phần dinh dưỡng trong ảnh.`;

  const text = await callGeminiWithRotation(
    settings,
    [{ text: prompt }, { inlineData: { mimeType, data: base64 } }],
    true
  );
  return parseFoodArray(text);
}

export async function analyzeFoodText(userText: string, settings: ApiSettings): Promise<DetectedFoodItem[]> {
  const prompt = `${FOOD_JSON_SCHEMA_PROMPT}\nTách và tính chi tiết dinh dưỡng cho nội dung sau: "${userText}"`;

  try {
    const text = await callGeminiWithRotation(settings, [{ text: prompt }], true);
    return parseFoodArray(text);
  } catch (err) {
    if (!settings.groqKey.trim()) throw err;
    const text = await callGroq(settings.groqKey, [{ role: 'user', content: prompt }], true);
    return parseFoodArray(text);
  }
}

export async function suggestSmartMeals(
  remainingCalories: number,
  remainingProtein: number,
  userPrompt: string,
  settings: ApiSettings
): Promise<DetectedFoodItem[]> {
  const prompt = `${FOOD_JSON_SCHEMA_PROMPT}
Hãy đề xuất đúng 3 món ăn ngon, dễ tìm hoặc dễ nấu (đa dạng Việt/Á/Âu) phù hợp với ngân sách còn lại:
- Mục tiêu mỗi món khoảng: ${Math.max(180, Math.min(800, Math.round(remainingCalories)))} kcal
- Ưu tiên khoảng: ${Math.max(12, Math.round(remainingProtein))}g đạm (protein)
${userPrompt ? `- Yêu cầu cụ thể của người dùng: "${userPrompt}"` : ''}`;

  try {
    const text = await callGeminiWithRotation(settings, [{ text: prompt }], true);
    return parseFoodArray(text);
  } catch (err) {
    if (!settings.groqKey.trim()) throw err;
    const text = await callGroq(settings.groqKey, [{ role: 'user', content: prompt }], true);
    return parseFoodArray(text);
  }
}

export async function chatWithCoach(
  history: ChatMessage[],
  dailyContext: {
    consumedCalories: number;
    targetCalories: number;
    protein: number;
    targetProtein: number;
    carbs: number;
    fat: number;
    fiber: number;
    waterMl: number;
    waterGoalMl: number;
    todayFoods: string[];
  },
  profile: UserProfile,
  settings: ApiSettings
): Promise<string> {
  const systemPrompt = `Bạn là Calora AI Coach — chuyên gia dinh dưỡng hiện đại, khoa học, lịch sự và nói tiếng Việt tự nhiên.
Quy tắc trình bày BẮT BUỘC (để đọc đẹp trên điện thoại):
- TUYỆT ĐỐI KHÔNG dùng bảng Markdown (không dùng ký tự "|", không kẻ bảng "---"), KHÔNG dùng blockquote ">", KHÔNG viết quá dài lê thê.
- Trình bày ngắn gọn, khoa học bằng tiêu đề ngắn và gạch đầu dòng gọn (ví dụ: "• Bữa sáng (~450 kcal): 2 trứng ốp la + 1 lát bánh mì nguyên cám — 22g Đạm").
- Chỉ dùng con số súc tích, dễ hiểu; luôn động viên tích cực, không gây cảm giác tội lỗi.
- Nếu phù hợp, ở dòng CUỐI CÙNG có thể gắn 1-2 thẻ liên kết nhanh để người dùng bấm chuyển trang ngay trong app:
  [LINK:LOGGER] (khi khuyên ghi thêm món ăn)
  [LINK:WATER] (khi nhắc uống thêm nước)
  [LINK:ANALYTICS] (khi nói về biểu đồ cân nặng / xu hướng calo)
  [LINK:PROFILE] (khi khuyên chỉnh mục tiêu / TDEE)

Dữ liệu hôm nay của ${profile.name}:
- Mục tiêu: ${profile.goal === 'lose' ? 'Giảm mỡ' : profile.goal === 'gain' ? 'Tăng cân / tăng cơ' : 'Duy trì vóc dáng'} (${profile.weightKg}kg -> ${profile.targetWeightKg}kg)
- Calo: ${dailyContext.consumedCalories} / ${dailyContext.targetCalories} kcal
- Macro: Đạm ${dailyContext.protein}/${dailyContext.targetProtein}g · Tinh bột ${dailyContext.carbs}g · Chất béo ${dailyContext.fat}g · Chất xơ ${dailyContext.fiber}g
- Nước: ${dailyContext.waterMl} / ${dailyContext.waterGoalMl} ml
- Đã ăn hôm nay: ${dailyContext.todayFoods.length > 0 ? dailyContext.todayFoods.join(', ') : 'Chưa ghi nhận món nào'}`;

  const recent = history.slice(-10).map((m) => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }));

  try {
    return await callGroq(settings.groqKey, [{ role: 'system', content: systemPrompt }, ...recent], false);
  } catch (groqErr) {
    const transcript = recent.map((m) => `${m.role === 'user' ? 'Người dùng' : 'Coach'}: ${m.content}`).join('\n');
    try {
      return await callGeminiWithRotation(
        settings,
        [{ text: `${systemPrompt}\n\nHội thoại:\n${transcript}\n\nTrả lời tin nhắn cuối cùng:` }],
        false
      );
    } catch {
      throw groqErr;
    }
  }
}

export async function searchOnlineFoods(query: string, settings?: ApiSettings): Promise<FoodItem[]> {
  const clean = query.trim();
  if (!clean) return [];
  const isBarcode = /^\d{8,14}$/.test(clean);

  const fetchWithTimeout = async (url: string, ms = 4500) => {
    const ctrl = new AbortController();
    const id = setTimeout(() => ctrl.abort(), ms);
    try {
      return await fetch(url, { signal: ctrl.signal });
    } finally {
      clearTimeout(id);
    }
  };

  try {
    if (isBarcode) {
      const res = await fetchWithTimeout(`https://world.openfoodfacts.org/api/v0/product/${encodeURIComponent(clean)}.json`);
      if (res.ok) {
        const data = await res.json();
        if (data.status === 1 && data.product) {
          const p = data.product;
          const n = p.nutriments || {};
          const kcal = Math.round(Number(n['energy-kcal_100g'] || (n['energy_100g'] ? n['energy_100g'] / 4.184 : 0)) || 0);
          return [
            {
              id: `off-${clean}`,
              name: p.product_name_vi || p.product_name || `Sản phẩm ${clean}`,
              category: 'Ăn vặt & Bánh',
              servingLabel: p.serving_size || '100g',
              servingGrams: 100,
              calories: kcal,
              protein: Math.round((Number(n.proteins_100g) || 0) * 10) / 10,
              carbs: Math.round((Number(n.carbohydrates_100g) || 0) * 10) / 10,
              fat: Math.round((Number(n.fat_100g) || 0) * 10) / 10,
              fiber: Math.round((Number(n.fiber_100g) || 0) * 10) / 10,
              sugar: Math.round((Number(n.sugars_100g) || 0) * 10) / 10,
              sodium: Math.round((Number(n.sodium_100g) || 0) * 1000),
            },
          ];
        }
      }
    } else {
      const res = await fetchWithTimeout(
        `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(clean)}&search_simple=1&action=process&json=1&page_size=6`
      );
      if (res.ok) {
        const data = await res.json();
        const products = Array.isArray(data.products) ? data.products : [];
        const mapped = products
          .filter((p: Record<string, unknown>) => p.product_name || p.product_name_vi)
          .slice(0, 5)
          .map((p: Record<string, unknown>, i: number) => {
            const n = (p.nutriments || {}) as Record<string, unknown>;
            const kcal = Math.round(Number(n['energy-kcal_100g'] || (n['energy_100g'] ? Number(n['energy_100g']) / 4.184 : 0)) || 0);
            return {
              id: `off-${p.code || i}`,
              name: String(p.product_name_vi || p.product_name),
              category: 'Ăn vặt & Bánh' as const,
              servingLabel: String(p.serving_size || '100g'),
              servingGrams: 100,
              calories: kcal,
              protein: Math.round((Number(n.proteins_100g) || 0) * 10) / 10,
              carbs: Math.round((Number(n.carbohydrates_100g) || 0) * 10) / 10,
              fat: Math.round((Number(n.fat_100g) || 0) * 10) / 10,
              fiber: Math.round((Number(n.fiber_100g) || 0) * 10) / 10,
              sugar: Math.round((Number(n.sugars_100g) || 0) * 10) / 10,
              sodium: Math.round((Number(n.sodium_100g) || 0) * 1000),
            };
          });
        if (mapped.length > 0) return mapped;
      }
    }
  } catch {
    // OpenFoodFacts timeout or CORS fallback below
  }

  // Fallback to AI text lookup if OpenFoodFacts returns nothing
  if (settings && !isBarcode) {
    const aiItems = await analyzeFoodText(clean, settings);
    return aiItems.map((it, idx) => ({
      id: `ai-lookup-${Date.now()}-${idx}`,
      name: it.name,
      category: 'Món của tôi',
      servingLabel: it.servingLabel,
      servingGrams: it.grams,
      calories: it.calories,
      protein: it.protein,
      carbs: it.carbs,
      fat: it.fat,
      fiber: it.fiber || 0,
      sugar: it.sugar || 0,
      sodium: it.sodium || 0,
    }));
  }

  return [];
}

export async function testAdminConnections(settings: ApiSettings): Promise<{
  gemini1: { ok: boolean; msg: string };
  gemini2: { ok: boolean; msg: string };
  groq: { ok: boolean; msg: string };
}> {
  const checkGemini = async (key: string) => {
    if (!key.trim()) return { ok: false, msg: 'Trống' };
    try {
      await callGeminiOnce(key.trim(), GEMINI_MODELS[0], [{ text: 'OK' }], false);
      return { ok: true, msg: `Hoạt động tốt (${GEMINI_MODELS[0]})` };
    } catch (e) {
      return { ok: false, msg: e instanceof Error ? e.message : 'Lỗi' };
    }
  };
  const checkGroq = async (key: string) => {
    if (!key.trim()) return { ok: false, msg: 'Trống' };
    try {
      await callGroq(key.trim(), [{ role: 'user', content: 'OK' }], false);
      return { ok: true, msg: `Hoạt động tốt (${GROQ_CHAT_MODELS[0]})` };
    } catch (e) {
      return { ok: false, msg: e instanceof Error ? e.message : 'Lỗi' };
    }
  };

  const [gemini1, gemini2, groq] = await Promise.all([
    checkGemini(settings.geminiKey1),
    checkGemini(settings.geminiKey2),
    checkGroq(settings.groqKey),
  ]);
  return { gemini1, gemini2, groq };
}
