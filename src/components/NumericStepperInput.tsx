import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';

interface NumericStepperInputProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (next: number) => void;
}

export const NumericStepperInput: React.FC<NumericStepperInputProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
}) => {
  const [raw, setRaw] = useState(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setRaw(String(value));
    }
  }, [value, focused]);

  const commitValue = (str: string) => {
    const normalized = str.replace(',', '.').trim();
    const parsed = parseFloat(normalized);
    if (isNaN(parsed)) {
      setRaw(String(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, step < 1 ? Math.round(parsed * 10) / 10 : Math.round(parsed)));
    setRaw(String(clamped));
    onChange(clamped);
  };

  const adjust = (delta: number) => {
    const next = Math.min(max, Math.max(min, Math.round((value + delta) * 10) / 10));
    setRaw(String(next));
    onChange(next);
  };

  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
        {label} {unit && <span className="font-normal text-slate-400">({unit})</span>}
      </label>
      <div className="flex items-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white/85 p-1 transition focus-within:border-teal-500 focus-within:ring-4 focus-within:ring-teal-500/10">
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={() => adjust(-step)}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100/90 text-slate-600 transition hover:bg-slate-200/80 active:bg-slate-200"
          aria-label={`Giảm ${label}`}
        >
          <Minus className="h-3.5 w-3.5" />
        </motion.button>

        <input
          type="text"
          inputMode={step < 1 ? 'decimal' : 'numeric'}
          value={raw}
          onFocus={(e) => {
            setFocused(true);
            e.target.select();
          }}
          onChange={(e) => {
            const v = e.target.value;
            if (/^[0-9]*[.,]?[0-9]*$/.test(v)) {
              setRaw(v);
              const parsed = parseFloat(v.replace(',', '.'));
              if (!isNaN(parsed) && parsed >= min && parsed <= max) {
                onChange(step < 1 ? Math.round(parsed * 10) / 10 : Math.round(parsed));
              }
            }
          }}
          onBlur={() => {
            setFocused(false);
            commitValue(raw);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              (e.target as HTMLInputElement).blur();
            }
          }}
          className="tabular-nums w-full min-w-0 bg-transparent text-center text-base font-extrabold text-slate-900 outline-none"
        />

        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={() => adjust(step)}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100/90 text-slate-600 transition hover:bg-slate-200/80 active:bg-slate-200"
          aria-label={`Tăng ${label}`}
        >
          <Plus className="h-3.5 w-3.5" />
        </motion.button>
      </div>
    </div>
  );
};
