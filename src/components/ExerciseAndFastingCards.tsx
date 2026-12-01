import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Dumbbell, Flame, Play, Plus, Square, Timer, Trash2 } from 'lucide-react';
import { ExerciseLog, FastingSession } from '../types/nutrition';
import { EXERCISE_PRESETS } from '../data/globalFoods';

interface ExerciseCardProps {
  logs: ExerciseLog[];
  weightKg: number;
  selectedDate: string;
  onAdd: (log: Omit<ExerciseLog, 'id' | 'createdAt'>) => void;
  onDelete: (id: string) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({ logs, weightKg, selectedDate, onAdd, onDelete }) => {
  const [openPicker, setOpenPicker] = useState(false);
  const [presetId, setPresetId] = useState(EXERCISE_PRESETS[0].id);
  const [minutes, setMinutes] = useState(30);

  const totalBurned = logs.reduce((s, l) => s + l.caloriesBurned, 0);
  const selectedPreset = EXERCISE_PRESETS.find((p) => p.id === presetId) || EXERCISE_PRESETS[0];
  const estimatedKcal = Math.round((selectedPreset.met * 3.5 * weightKg) / 200 * minutes);

  const handleSave = () => {
    onAdd({
      date: selectedDate,
      name: `${selectedPreset.emoji} ${selectedPreset.name}`,
      minutes,
      caloriesBurned: estimatedKcal,
    });
    setOpenPicker(false);
  };

  return (
    <div className="liquid-glass flex flex-col justify-between rounded-[26px] p-4 sm:p-5">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-500/12 text-amber-600">
            <Dumbbell className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">Vận động</h3>
            <p className="tabular-nums text-xs text-slate-500">
              Đã đốt <span className="font-bold text-amber-600">{totalBurned} kcal</span>
            </p>
          </div>
        </div>
        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={() => setOpenPicker((v) => !v)}
          className="flex h-8 items-center gap-1 rounded-xl bg-white/80 px-2.5 text-xs font-bold text-slate-700 shadow-xs hover:bg-white"
        >
          <Plus className="h-3.5 w-3.5" />
          Ghi tập
        </motion.button>
      </div>

      {openPicker && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mt-3 space-y-2.5 rounded-2xl bg-white/75 p-3"
        >
          <select
            value={presetId}
            onChange={(e) => setPresetId(e.target.value)}
            className="w-full rounded-xl border border-slate-200/70 bg-white px-2.5 py-1.5 text-xs font-semibold outline-none"
          >
            {EXERCISE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.emoji} {p.name}
              </option>
            ))}
          </select>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={5}
                max={240}
                value={minutes}
                onChange={(e) => setMinutes(Math.max(5, Number(e.target.value) || 15))}
                className="tabular-nums w-16 rounded-xl border border-slate-200 bg-white px-2 py-1 text-xs font-bold outline-none"
              />
              <span className="text-xs text-slate-500">phút</span>
            </div>
            <span className="tabular-nums flex items-center gap-0.5 text-xs font-extrabold text-amber-600">
              <Flame className="h-3.5 w-3.5" />~{estimatedKcal} kcal
            </span>
          </div>
          <button
            onClick={handleSave}
            className="w-full rounded-xl bg-slate-900 py-1.5 text-xs font-bold text-white"
          >
            Lưu buổi tập
          </button>
        </motion.div>
      )}

      {logs.length > 0 && !openPicker && (
        <div className="mt-3 space-y-1.5">
          {logs.slice(0, 2).map((l) => (
            <div key={l.id} className="flex items-center justify-between rounded-xl bg-white/65 px-2.5 py-1.5 text-xs">
              <span className="truncate font-medium text-slate-700">
                {l.name} · {l.minutes}p
              </span>
              <div className="flex items-center gap-2">
                <span className="tabular-nums font-bold text-amber-600">-{l.caloriesBurned}</span>
                <button onClick={() => onDelete(l.id)} className="text-slate-400 hover:text-rose-500">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface FastingCardProps {
  session: FastingSession;
  targetHours: number;
  onToggle: () => void;
}

export const FastingCard: React.FC<FastingCardProps> = ({ session, targetHours, onToggle }) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!session.isActive) return;
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, [session.isActive]);

  const elapsedMs = session.isActive && session.startTime ? Math.max(0, now - session.startTime) : 0;
  const elapsedHours = elapsedMs / 3600000;
  const pct = Math.min(100, Math.round((elapsedHours / targetHours) * 100));

  const hrs = Math.floor(elapsedHours);
  const mins = Math.floor((elapsedMs % 3600000) / 60000);

  let phase = 'Sẵn sàng bắt đầu';
  if (session.isActive) {
    if (elapsedHours < 4) phase = 'Tiêu hóa & ổn định đường huyết';
    else if (elapsedHours < 12) phase = 'Chuyển sang dùng năng lượng dự trữ';
    else if (elapsedHours < 16) phase = 'Đang đốt mỡ (Fat Burning)';
    else phase = 'Tự thực bào (Autophagy)';
  }

  return (
    <div className="liquid-glass flex flex-col justify-between rounded-[26px] p-4 sm:p-5">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-indigo-500/12 text-indigo-600">
            <Timer className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">Nhịn ăn {targetHours}:{24 - targetHours}</h3>
            <p className="text-[11px] text-slate-500">{phase}</p>
          </div>
        </div>
        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={onToggle}
          className={`flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-bold shadow-xs ${
            session.isActive ? 'bg-rose-50 text-rose-600' : 'bg-indigo-600 text-white'
          }`}
        >
          {session.isActive ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
          {session.isActive ? 'Kết thúc' : 'Bắt đầu'}
        </motion.button>
      </div>

      <div className="mt-3">
        <div className="mb-1 flex justify-between text-xs">
          <span className="tabular-nums font-bold text-slate-800">
            {session.isActive ? `${hrs}g ${mins}p` : `0g 0p`}
          </span>
          <span className="tabular-nums font-semibold text-indigo-600">{pct}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-900/6">
          <motion.div
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ type: 'spring', stiffness: 80, damping: 18 }}
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-sky-500"
          />
        </div>
      </div>
    </div>
  );
};
