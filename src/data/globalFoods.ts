import { ExercisePreset, FoodItem } from '../types/nutrition';

export const GLOBAL_FOODS: FoodItem[] = [
  // === MÓN VIỆT ===
  { id: 'vn-com-trang', name: 'Cơm trắng', category: 'Món Việt', servingLabel: '1 chén vừa', servingGrams: 150, calories: 195, protein: 4.0, carbs: 42.0, fat: 0.4, fiber: 0.6, sugar: 0.1, sodium: 2 },
  { id: 'vn-com-gao-lut', name: 'Cơm gạo lứt', category: 'Món Việt', servingLabel: '1 chén vừa', servingGrams: 150, calories: 168, protein: 3.8, carbs: 35.0, fat: 1.4, fiber: 2.7, sugar: 0.5, sodium: 5 },
  { id: 'vn-pho-bo', name: 'Phở bò tái chín', category: 'Món Việt', servingLabel: '1 tô vừa', servingGrams: 550, calories: 460, protein: 26.0, carbs: 58.0, fat: 12.0, fiber: 2.0, sugar: 3.5, sodium: 1350 },
  { id: 'vn-pho-ga', name: 'Phở gà ta', category: 'Món Việt', servingLabel: '1 tô vừa', servingGrams: 520, calories: 410, protein: 28.0, carbs: 54.0, fat: 8.5, fiber: 1.8, sugar: 2.5, sodium: 1180 },
  { id: 'vn-bun-bo-hue', name: 'Bún bò Huế', category: 'Món Việt', servingLabel: '1 tô vừa', servingGrams: 600, calories: 540, protein: 28.0, carbs: 62.0, fat: 19.0, fiber: 3.0, sugar: 4.0, sodium: 1500 },
  { id: 'vn-bun-cha', name: 'Bún chả Hà Nội', category: 'Món Việt', servingLabel: '1 suất', servingGrams: 450, calories: 560, protein: 25.0, carbs: 64.0, fat: 22.0, fiber: 3.5, sugar: 12.0, sodium: 1200 },
  { id: 'vn-com-tam', name: 'Cơm tấm sườn bì chả', category: 'Món Việt', servingLabel: '1 đĩa', servingGrams: 450, calories: 690, protein: 32.0, carbs: 82.0, fat: 25.0, fiber: 2.5, sugar: 8.0, sodium: 1100 },
  { id: 'vn-banh-mi-thit', name: 'Bánh mì thịt pate', category: 'Món Việt', servingLabel: '1 ổ', servingGrams: 200, calories: 430, protein: 18.0, carbs: 52.0, fat: 16.0, fiber: 2.8, sugar: 4.5, sodium: 890 },
  { id: 'vn-banh-mi-op-la', name: 'Bánh mì trứng ốp la (2 trứng)', category: 'Món Việt', servingLabel: '1 ổ', servingGrams: 190, calories: 390, protein: 16.0, carbs: 46.0, fat: 15.0, fiber: 2.2, sugar: 3.0, sodium: 620 },
  { id: 'vn-goi-cuon', name: 'Gỏi cuốn tôm thịt', category: 'Món Việt', servingLabel: '2 cuốn', servingGrams: 160, calories: 170, protein: 12.0, carbs: 22.0, fat: 3.5, fiber: 2.4, sugar: 3.0, sodium: 410 },
  { id: 'vn-xoi-xeo', name: 'Xôi xéo hành phi', category: 'Món Việt', servingLabel: '1 gói vừa', servingGrams: 200, calories: 440, protein: 10.0, carbs: 72.0, fat: 12.0, fiber: 3.5, sugar: 2.0, sodium: 340 },
  { id: 'vn-chao-ga', name: 'Cháo gà xé', category: 'Món Việt', servingLabel: '1 tô', servingGrams: 400, calories: 270, protein: 18.0, carbs: 36.0, fat: 5.5, fiber: 1.0, sugar: 1.0, sodium: 750 },

  // === HÀN · NHẬT · THÁI ===
  { id: 'kr-bibimbap', name: 'Cơm trộn Bibimbap Hàn Quốc', category: 'Hàn · Nhật · Thái', servingLabel: '1 tô', servingGrams: 450, calories: 560, protein: 22.0, carbs: 76.0, fat: 18.0, fiber: 6.0, sugar: 9.0, sodium: 1050 },
  { id: 'kr-kimbap', name: 'Kimbap truyền thống', category: 'Hàn · Nhật · Thái', servingLabel: '1 cuộn (8 khoanh)', servingGrams: 240, calories: 365, protein: 12.5, carbs: 58.0, fat: 9.0, fiber: 3.2, sugar: 4.5, sodium: 780 },
  { id: 'kr-tokbokki', name: 'Tokbokki chả cá cay ngọt', category: 'Hàn · Nhật · Thái', servingLabel: '1 phần', servingGrams: 280, calories: 420, protein: 10.0, carbs: 78.0, fat: 7.5, fiber: 2.5, sugar: 14.0, sodium: 1120 },
  { id: 'jp-sushi-salmon', name: 'Sushi cá hồi (Nigiri)', category: 'Hàn · Nhật · Thái', servingLabel: '4 miếng', servingGrams: 140, calories: 230, protein: 15.0, carbs: 28.0, fat: 6.2, fiber: 0.8, sugar: 3.0, sodium: 460 },
  { id: 'jp-sashimi-salmon', name: 'Sashimi cá hồi tươi', category: 'Hàn · Nhật · Thái', servingLabel: '100g (5 lát)', servingGrams: 100, calories: 182, protein: 20.0, carbs: 0.0, fat: 10.8, fiber: 0.0, sugar: 0.0, sodium: 55 },
  { id: 'jp-ramen-tonkotsu', name: 'Mì Ramen Tonkotsu thịt xá xíu', category: 'Hàn · Nhật · Thái', servingLabel: '1 tô', servingGrams: 580, calories: 640, protein: 29.0, carbs: 66.0, fat: 28.0, fiber: 3.0, sugar: 4.0, sodium: 1750 },
  { id: 'jp-miso-soup', name: 'Súp Miso đậu hũ rong biển', category: 'Hàn · Nhật · Thái', servingLabel: '1 chén', servingGrams: 240, calories: 65, protein: 4.5, carbs: 7.5, fat: 2.0, fiber: 1.5, sugar: 1.5, sodium: 820 },
  { id: 'th-pad-thai', name: 'Pad Thái tôm trứng', category: 'Hàn · Nhật · Thái', servingLabel: '1 đĩa', servingGrams: 350, calories: 580, protein: 23.0, carbs: 72.0, fat: 22.0, fiber: 3.2, sugar: 15.0, sodium: 1240 },
  { id: 'th-tom-yum', name: 'Súp Tom Yum hải sản', category: 'Hàn · Nhật · Thái', servingLabel: '1 tô', servingGrams: 350, calories: 195, protein: 18.0, carbs: 12.0, fat: 8.5, fiber: 2.0, sugar: 4.5, sodium: 1380 },

  // === ÂU & HEALTHY ===
  { id: 'eu-steak', name: 'Bò bít tết (Beef Steak thăn nội)', category: 'Âu & Healthy', servingLabel: '150g', servingGrams: 150, calories: 310, protein: 38.0, carbs: 0.5, fat: 17.0, fiber: 0.0, sugar: 0.0, sodium: 180 },
  { id: 'eu-pasta-bolognese', name: 'Mì Ý sốt bò bằm (Spaghetti Bolognese)', category: 'Âu & Healthy', servingLabel: '1 đĩa', servingGrams: 340, calories: 520, protein: 25.0, carbs: 66.0, fat: 17.0, fiber: 4.5, sugar: 8.0, sodium: 860 },
  { id: 'eu-caesar-salad', name: 'Salad Caesar ức gà nướng', category: 'Âu & Healthy', servingLabel: '1 tô lớn', servingGrams: 280, calories: 340, protein: 28.0, carbs: 14.0, fat: 19.0, fiber: 4.0, sugar: 3.5, sodium: 680 },
  { id: 'eu-avocado-toast', name: 'Bánh mì nguyên cám bơ & trứng chần', category: 'Âu & Healthy', servingLabel: '1 phần', servingGrams: 180, calories: 325, protein: 13.5, carbs: 27.0, fat: 18.5, fiber: 7.5, sugar: 2.5, sodium: 340 },
  { id: 'eu-pizza-slice', name: 'Pizza phô mai pepperoni', category: 'Âu & Healthy', servingLabel: '1 miếng vừa', servingGrams: 115, calories: 295, protein: 12.5, carbs: 33.0, fat: 12.5, fiber: 2.0, sugar: 3.5, sodium: 640 },
  { id: 'eu-burger-beef', name: 'Burger bò phô mai', category: 'Âu & Healthy', servingLabel: '1 cái', servingGrams: 220, calories: 510, protein: 26.0, carbs: 42.0, fat: 26.0, fiber: 2.5, sugar: 7.5, sodium: 960 },
  { id: 'eu-poke-bowl', name: 'Poke Bowl cá hồi bơ gạo lứt', category: 'Âu & Healthy', servingLabel: '1 tô', servingGrams: 380, calories: 485, protein: 30.0, carbs: 48.0, fat: 19.0, fiber: 6.5, sugar: 5.0, sodium: 720 },
  { id: 'eu-oatmeal-berry', name: 'Yến mạch qua đêm (Overnight Oats)', category: 'Âu & Healthy', servingLabel: '1 hũ (250g)', servingGrams: 250, calories: 290, protein: 12.0, carbs: 44.0, fat: 7.5, fiber: 6.5, sugar: 9.0, sodium: 95 },
  { id: 'eu-whey-scoop', name: 'Whey Protein Isolate', category: 'Âu & Healthy', servingLabel: '1 muỗng (30g)', servingGrams: 30, calories: 118, protein: 25.0, carbs: 2.0, fat: 1.0, fiber: 0.5, sugar: 1.0, sodium: 110 },

  // === THỊT, CÁ & TRỨNG ===
  { id: 'pro-uc-ga', name: 'Ức gà áp chảo / luộc (không da)', category: 'Thịt, Cá & Trứng', servingLabel: '100g', servingGrams: 100, calories: 165, protein: 31.0, carbs: 0.0, fat: 3.6, fiber: 0, sugar: 0, sodium: 74 },
  { id: 'pro-trung-luoc', name: 'Trứng gà luộc', category: 'Thịt, Cá & Trứng', servingLabel: '1 quả', servingGrams: 55, calories: 78, protein: 6.5, carbs: 0.6, fat: 5.3, fiber: 0, sugar: 0.5, sodium: 65 },
  { id: 'pro-ca-hoi', name: 'Cá hồi áp chảo', category: 'Thịt, Cá & Trứng', servingLabel: '100g', servingGrams: 100, calories: 208, protein: 20.4, carbs: 0.0, fat: 13.4, fiber: 0, sugar: 0, sodium: 59 },
  { id: 'pro-tom-hap', name: 'Tôm sú hấp / luộc', category: 'Thịt, Cá & Trứng', servingLabel: '100g', servingGrams: 100, calories: 99, protein: 24.0, carbs: 0.2, fat: 0.3, fiber: 0, sugar: 0, sodium: 111 },
  { id: 'pro-dau-hu', name: 'Đậu hũ non / đậu phụ hấp', category: 'Thịt, Cá & Trứng', servingLabel: '150g', servingGrams: 150, calories: 114, protein: 12.0, carbs: 2.8, fat: 6.5, fiber: 1.2, sugar: 0.6, sodium: 15 },

  // === RAU & TRÁI CÂY ===
  { id: 'veg-khoai-lang', name: 'Khoai lang mật nướng / luộc', category: 'Rau & Trái cây', servingLabel: '1 củ vừa (150g)', servingGrams: 150, calories: 135, protein: 2.4, carbs: 31.0, fat: 0.2, fiber: 4.5, sugar: 7.0, sodium: 54 },
  { id: 'veg-bong-cai', name: 'Bông cải xanh luộc', category: 'Rau & Trái cây', servingLabel: '150g', servingGrams: 150, calories: 52, protein: 3.8, carbs: 10.5, fat: 0.5, fiber: 4.8, sugar: 2.2, sodium: 45 },
  { id: 'veg-chuoi', name: 'Chuối tươi', category: 'Rau & Trái cây', servingLabel: '1 quả vừa', servingGrams: 118, calories: 105, protein: 1.3, carbs: 27.0, fat: 0.4, fiber: 3.1, sugar: 14.4, sodium: 1 },
  { id: 'veg-tao', name: 'Táo Envy / Gala', category: 'Rau & Trái cây', servingLabel: '1 quả vừa', servingGrams: 180, calories: 95, protein: 0.5, carbs: 25.0, fat: 0.3, fiber: 4.4, sugar: 19.0, sodium: 2 },
  { id: 'veg-bo', name: 'Quả bơ sáp', category: 'Rau & Trái cây', servingLabel: '1/2 quả (100g)', servingGrams: 100, calories: 160, protein: 2.0, carbs: 8.5, fat: 14.7, fiber: 6.7, sugar: 0.7, sodium: 7 },
  { id: 'veg-dau-tay', name: 'Dâu tây tươi', category: 'Rau & Trái cây', servingLabel: '150g', servingGrams: 150, calories: 48, protein: 1.0, carbs: 11.5, fat: 0.5, fiber: 3.0, sugar: 7.3, sodium: 2 },

  // === ĐỒ UỐNG ===
  { id: 'drk-americano', name: 'Americano / Cà phê đen không đường', category: 'Đồ uống', servingLabel: '1 ly', servingGrams: 250, calories: 8, protein: 0.3, carbs: 1.0, fat: 0.0, fiber: 0, sugar: 0, sodium: 10 },
  { id: 'drk-cf-sua', name: 'Cà phê sữa đá', category: 'Đồ uống', servingLabel: '1 ly', servingGrams: 220, calories: 135, protein: 2.5, carbs: 20.0, fat: 4.5, fiber: 0, sugar: 18.0, sodium: 35 },
  { id: 'drk-matcha', name: 'Matcha Latte ít đường (sữa tươi)', category: 'Đồ uống', servingLabel: '1 ly (350ml)', servingGrams: 350, calories: 165, protein: 6.5, carbs: 21.0, fat: 6.0, fiber: 1.0, sugar: 15.0, sodium: 90 },
  { id: 'drk-tra-sua-50', name: 'Trà sữa trân châu (50% đường)', category: 'Đồ uống', servingLabel: '1 ly size M', servingGrams: 500, calories: 320, protein: 4.0, carbs: 50.0, fat: 11.0, fiber: 0.5, sugar: 30.0, sodium: 110 },
  { id: 'drk-tra-dao', name: 'Trà đào cam sả', category: 'Đồ uống', servingLabel: '1 ly (500ml)', servingGrams: 500, calories: 145, protein: 0.5, carbs: 35.0, fat: 0.2, fiber: 0.5, sugar: 31.0, sodium: 15 },
  { id: 'drk-sua-hat', name: 'Sữa hạt hạnh nhân không đường', category: 'Đồ uống', servingLabel: '1 hộp (180ml)', servingGrams: 180, calories: 45, protein: 1.5, carbs: 2.5, fat: 3.2, fiber: 0.8, sugar: 0.5, sodium: 95 },

  // === ĂN VẶT & BÁNH ===
  { id: 'snk-greek-yogurt', name: 'Sữa chua Hy Lạp không đường', category: 'Ăn vặt & Bánh', servingLabel: '1 hũ (100g)', servingGrams: 100, calories: 97, protein: 9.0, carbs: 4.0, fat: 5.0, fiber: 0, sugar: 3.8, sodium: 45 },
  { id: 'snk-granola', name: 'Granola siêu hạt ăn kiêng', category: 'Ăn vặt & Bánh', servingLabel: '40g', servingGrams: 40, calories: 188, protein: 5.8, carbs: 22.0, fat: 8.8, fiber: 3.8, sugar: 4.5, sodium: 25 },
  { id: 'snk-croissant', name: 'Bánh sừng bò bơ (Croissant)', category: 'Ăn vặt & Bánh', servingLabel: '1 cái vừa', servingGrams: 65, calories: 265, protein: 5.5, carbs: 30.0, fat: 13.8, fiber: 1.6, sugar: 7.0, sodium: 290 },
  { id: 'snk-almond', name: 'Hạnh nhân rang mộc', category: 'Ăn vặt & Bánh', servingLabel: '28g (1 nắm nhỏ)', servingGrams: 28, calories: 164, protein: 6.0, carbs: 6.1, fat: 14.2, fiber: 3.5, sugar: 1.2, sodium: 1 },
  { id: 'snk-dark-choco', name: 'Sô-cô-la đen 70%', category: 'Ăn vặt & Bánh', servingLabel: '20g (2 ô vuông)', servingGrams: 20, calories: 118, protein: 1.6, carbs: 9.2, fat: 8.5, fiber: 2.2, sugar: 4.8, sodium: 4 },
  { id: 'snk-banh-trang', name: 'Bánh tráng trộn', category: 'Ăn vặt & Bánh', servingLabel: '1 bịch vừa', servingGrams: 180, calories: 380, protein: 8.0, carbs: 56.0, fat: 14.0, fiber: 2.0, sugar: 7.0, sodium: 950 },
];

export const EXERCISE_PRESETS: ExercisePreset[] = [
  { id: 'walk', name: 'Đi bộ nhẹ nhàng', met: 3.5, emoji: '🚶' },
  { id: 'brisk', name: 'Đi bộ nhanh', met: 4.6, emoji: '🏃' },
  { id: 'jog', name: 'Chạy bộ', met: 8.2, emoji: '👟' },
  { id: 'gym', name: 'Tập Gym / Kháng lực', met: 5.2, emoji: '🏋️' },
  { id: 'yoga', name: 'Yoga / Pilates', met: 3.0, emoji: '🧘' },
  { id: 'cycle', name: 'Đạp xe', met: 6.8, emoji: '🚴' },
  { id: 'badminton', name: 'Cầu lông / Pickleball', met: 5.8, emoji: '🏸' },
  { id: 'swim', name: 'Bơi lội', met: 7.2, emoji: '🏊' },
  { id: 'cardio', name: 'Cardio / HIIT / Nhảy', met: 7.5, emoji: '⚡' },
];
