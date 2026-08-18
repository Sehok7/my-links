import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, RotateCcw, Clock, Sparkles } from 'lucide-react';

interface WinModalProps {
  time: number;
  bestTime: number | null;
  isNewRecord: boolean;
  onRestart: () => void;
}

export const WinModal: React.FC<WinModalProps> = ({
  time,
  bestTime,
  isNewRecord,
  onRestart,
}) => {
  useEffect(() => {
    // Launch fireworks confetti
    const duration = 2.5 * 1000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.7 },
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.7 },
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  }, []);

  return (
    <div
      id="win-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div
        id="win-modal-card"
        className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-2xl text-center relative overflow-hidden flex flex-col items-center"
      >
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-800 flex items-center justify-center mb-4 text-indigo-600 dark:text-indigo-400 shadow-xs">
          <Trophy className="w-8 h-8" />
        </div>

        <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest mb-1">
          System Clear
        </span>
        <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white mb-2">
          축하합니다!
        </h2>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-6">
          모든 지뢰 구역을 안전하게 확보했습니다.
        </p>

        <div className="w-full bg-slate-100 dark:bg-slate-800/60 rounded-2xl p-4 mb-6 border border-slate-200 dark:border-slate-700/60 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-indigo-500" />
              클리어 시간
            </span>
            <span className="font-mono font-black text-lg text-slate-900 dark:text-white">
              {time}초
            </span>
          </div>

          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200 dark:border-slate-700">
            <span className="text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              최고 기록
            </span>
            <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
              {bestTime !== null ? `${bestTime}초` : `${time}초`}
            </span>
          </div>

          {isNewRecord && (
            <div className="mt-2 py-1 px-3 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 border border-indigo-200 dark:border-indigo-700">
              <Sparkles className="w-3.5 h-3.5" />
              NEW RECORD!
            </div>
          )}
        </div>

        <button
          id="play-again-btn"
          type="button"
          onClick={onRestart}
          className="w-full py-3.5 px-6 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-bold text-sm tracking-wide rounded-2xl shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          다시 플레이하기
        </button>
      </div>
    </div>
  );
};
