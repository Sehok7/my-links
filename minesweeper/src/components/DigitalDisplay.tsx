import React from 'react';

interface DigitalDisplayProps {
  value: number;
  length?: number;
  label?: string;
  icon?: React.ReactNode;
}

export const DigitalDisplay: React.FC<DigitalDisplayProps> = ({
  value,
  length = 3,
  label,
  icon,
}) => {
  // Format to 3 digits (e.g. 010, -05, 999)
  const clampedVal = Math.max(-99, Math.min(999, value));
  let formatted = '';
  if (clampedVal < 0) {
    formatted = '-' + Math.abs(clampedVal).toString().padStart(length - 1, '0');
  } else {
    formatted = clampedVal.toString().padStart(length, '0');
  }

  return (
    <div className="flex flex-col items-center select-none">
      {label && (
        <span className="text-[10px] uppercase tracking-widest font-bold text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1">
          {icon}
          {label}
        </span>
      )}
      <div
        className="bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 font-mono text-2xl sm:text-3xl px-3 py-0.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex items-center justify-center tracking-wider font-black min-w-[76px]"
        style={{
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {formatted}
      </div>
    </div>
  );
};

