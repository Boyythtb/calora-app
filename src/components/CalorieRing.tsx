import React from 'react';
import { motion } from 'framer-motion';

interface CalorieRingProps {
  consumed: number;
  target: number;
  burned?: number;
  eatBack?: boolean;
  size?: number;
}

export const CalorieRing: React.FC<CalorieRingProps> = ({
  consumed,
  target,
  burned = 0,
  eatBack = false,
  size = 186,
}) => {
  const effectiveTarget = target + (eatBack ? burned : 0);
  const remaining = effectiveTarget - consumed;
  const isOver = remaining < 0;
  const rawProgress = effectiveTarget > 0 ? consumed / effectiveTarget : 0;
  const clamped = Math.min(1, Math.max(0, rawProgress));

  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 overflow-visible">
        <defs>
          <linearGradient id="caloraRingTeal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#14B8A6" />
            <stop offset="60%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
          <linearGradient id="caloraRingAmber" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#F43F5E" />
          </linearGradient>
          <filter id="ringGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Glass track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(15, 23, 42, 0.065)"
          strokeWidth={strokeWidth}
        />

        {/* Animated progress arc */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isOver ? 'url(#caloraRingAmber)' : 'url(#caloraRingTeal)'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ type: 'spring', stiffness: 65, damping: 16 }}
          filter="url(#ringGlow)"
        />
      </svg>

      {/* Center Readout */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {isOver ? 'Vượt nhẹ' : 'Còn lại'}
        </span>
        <motion.span
          key={remaining}
          initial={{ scale: 0.92, opacity: 0.6 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          className={`tabular-nums text-[34px] font-extrabold leading-tight tracking-tight ${
            isOver ? 'text-rose-500' : 'text-slate-900'
          }`}
        >
          {Math.abs(Math.round(remaining)).toLocaleString('vi-VN')}
        </motion.span>
        <span className="text-xs font-medium text-slate-500">
          / {effectiveTarget.toLocaleString('vi-VN')} kcal
        </span>
      </div>
    </div>
  );
};
