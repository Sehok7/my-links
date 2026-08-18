import React, { useRef } from 'react';
import { Flag, Bomb, X } from 'lucide-react';
import { Cell } from '../types';

interface CellButtonProps {
  cell: Cell;
  isGameActive: boolean;
  inputMode: 'dig' | 'flag';
  sizeClass: string;
  onOpen: (r: number, c: number) => void;
  onFlag: (r: number, c: number) => void;
  onChord: (r: number, c: number) => void;
  onMouseDown: () => void;
  onMouseUp: () => void;
}

const NUMBER_COLOR_CLASSES: Record<number, string> = {
  1: 'text-blue-500 dark:text-blue-400',
  2: 'text-green-500 dark:text-green-400',
  3: 'text-red-500 dark:text-red-400',
  4: 'text-indigo-800 dark:text-indigo-300',
  5: 'text-orange-900 dark:text-orange-400',
  6: 'text-cyan-600 dark:text-cyan-400',
  7: 'text-slate-900 dark:text-slate-100',
  8: 'text-slate-500 dark:text-slate-400',
};

export const CellButton: React.FC<CellButtonProps> = ({
  cell,
  isGameActive,
  inputMode,
  sizeClass,
  onOpen,
  onFlag,
  onChord,
  onMouseDown,
  onMouseUp,
}) => {
  const longPressTimerRef = useRef<number | null>(null);
  const isLongPressTriggered = useRef<boolean>(false);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isGameActive || cell.isOpen) return;
    onFlag(cell.r, cell.c);
  };

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isGameActive) return;

    if (cell.isOpen) {
      if (cell.neighborMines > 0) {
        onChord(cell.r, cell.c);
      }
      return;
    }

    if (inputMode === 'flag') {
      onFlag(cell.r, cell.c);
    } else {
      if (!cell.isFlagged) {
        onOpen(cell.r, cell.c);
      }
    }
  };

  // Touch handling for mobile
  const handleTouchStart = () => {
    if (!isGameActive || cell.isOpen) return;
    isLongPressTriggered.current = false;
    onMouseDown();

    longPressTimerRef.current = window.setTimeout(() => {
      isLongPressTriggered.current = true;
      onFlag(cell.r, cell.c);
      if ('vibrate' in navigator) {
        try {
          navigator.vibrate(40);
        } catch {
          // ignore vibration errors
        }
      }
    }, 400);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    onMouseUp();
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }

    if (isLongPressTriggered.current) {
      e.preventDefault();
      return;
    }
  };

  // Render content
  let content: React.ReactNode = null;

  if (cell.isOpen) {
    if (cell.isMine) {
      content = (
        <div className="flex items-center justify-center">
          {cell.isExploded ? (
            <div className="w-5 h-5 bg-red-500 rounded-full border-2 border-red-200 dark:border-red-300 animate-pulse flex items-center justify-center">
              <Bomb className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
            </div>
          ) : (
            <Bomb className="w-5 h-5 text-slate-800 dark:text-slate-200" strokeWidth={2.2} />
          )}
        </div>
      );
    } else if (cell.neighborMines > 0) {
      content = (
        <span
          className={`font-mono font-black text-base sm:text-lg select-none leading-none ${
            NUMBER_COLOR_CLASSES[cell.neighborMines] || 'text-slate-900'
          }`}
        >
          {cell.neighborMines}
        </span>
      );
    }
  } else {
    if (cell.isFlagged) {
      content = (
        <div className="relative flex items-center justify-center">
          <div className="w-4 h-4 bg-indigo-500 dark:bg-indigo-400 rounded-xs flex items-center justify-center shadow-xs">
            <Flag className="w-2.5 h-2.5 text-white fill-white" />
          </div>
          {cell.isWrongFlag && (
            <X className="w-5 h-5 text-red-500 absolute -inset-0.5 stroke-[3]" />
          )}
        </div>
      );
    }
  }

  let cellBgClass = '';
  if (cell.isOpen) {
    if (cell.isExploded) {
      cellBgClass = 'bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800';
    } else if (cell.isMine) {
      cellBgClass = 'bg-red-50/70 dark:bg-red-900/20 border border-red-200 dark:border-red-900';
    } else {
      cellBgClass = 'bg-white dark:bg-slate-900 shadow-inner border border-slate-100 dark:border-slate-800/80';
    }
  } else {
    cellBgClass =
      'bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700/80 border border-slate-200 dark:border-slate-700 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-500/50';
  }

  return (
    <button
      id={`cell-${cell.r}-${cell.c}`}
      type="button"
      tabIndex={-1}
      aria-label={`Row ${cell.r + 1} Column ${cell.c + 1}`}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      onMouseDown={onMouseDown}
      onMouseUp={onMouseUp}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`${sizeClass} rounded-lg flex items-center justify-center transition-colors duration-150 select-none focus:outline-none cursor-pointer ${cellBgClass}`}
    >
      {content}
    </button>
  );
};
