import React from 'react';
import { motion } from 'framer-motion';
import { Droplets, Minus, Plus } from 'lucide-react';

interface LiquidWaterCardProps {
  currentMl: number;
  goalMl: number;
  onAdd: (deltaMl: number) => void;
}

export const LiquidWaterCard: React.FC<LiquidWaterCardProps> = ({ currentMl, goalMl, onAdd }) => {
  const pct = Math.min(100, Math.max(0, Math.round((currentMl / Math.max(1, goalMl)) * 100)));

  return (
    <div className="liquid-glass relative overflow-hidden rounded-[26px] p-4 sm:p-5">
      {/* Animated rising water wave background */}
      <motion.div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 overflow-hidden"
        initial={false}
        animate={{ height: `${Math.max(6, pct * 0.78)}%` }}
        transition={{ type: 'spring', stiffness: 60, damping: 16 }}
      >
        <div className="animate-wave absolute -top-3 left-0 flex w-[200%]">
          <svg viewBox="0 0 1200 60" preserveAspectRatio="none" className="h-4 w-1/2 fill-sky-400/20">
            <path d="M0,30 C150,60 350,0 600,30 C850,60 1050,0 1200,30 L1200,60 L0,60 Z" />
          </svg>
          <svg viewBox="0 0 1200 60" preserveAspectRatio="none" className="h-4 w-1/2 fill-sky-400/20">
            <path d="M0,30 C150,60 350,0 600,30 C850,60 1050,0 1200,30 L1200,60 L0,60 Z" />
          </svg>
        </div>
        <div className="h-full w-full bg-gradient-to-t from-sky-400/25 via-sky-300/15 to-sky-200/10" />
      </motion.div>

      <div className="relative z-10 flex flex-col justify-between gap-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-sky-500/12 text-sky-600">
              <Droplets className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Nước uống</h3>
              <p className="tabular-nums text-xs text-slate-500">
                <span className="font-semibold text-sky-700">{currentMl}</span> / {goalMl} ml
              </p>
            </div>
          </div>
          <span className="tabular-nums rounded-full bg-white/75 px-2.5 py-0.5 text-xs font-bold text-sky-700 shadow-xs">
            {pct}%
          </span>
        </div>

        <div className="flex items-center gap-1.5 pt-1">
          <motion.button
            whileTap={{ scale: 0.93 }}
            onClick={() => onAdd(-200)}
            disabled={currentMl <= 0}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/75 text-slate-600 shadow-xs transition hover:bg-white disabled:opacity-40"
            title="Giảm 200ml"
          >
            <Minus className="h-3.5 w-3.5" />
          </motion.button>
          {[200, 300, 500].map((amt) => (
            <motion.button
              key={amt}
              whileTap={{ scale: 0.94 }}
              onClick={() => onAdd(amt)}
              className="flex flex-1 items-center justify-center gap-0.5 rounded-xl bg-white/80 py-1.5 text-xs font-semibold text-sky-700 shadow-xs transition hover:bg-white"
            >
              <Plus className="h-3 w-3" />
              {amt}
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
};
