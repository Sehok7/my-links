import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Bomb,
  Clock,
  RotateCcw,
  Volume2,
  VolumeX,
  Trophy,
  Shovel,
  Flag,
  HelpCircle,
} from 'lucide-react';
import { Cell, GameStatus, FaceMood, Difficulty } from './types';
import {
  DIFFICULTY_CONFIGS,
  createEmptyBoard,
  populateMines,
  revealCell,
  chordCell,
  toggleFlag,
  countFlags,
} from './utils/minesweeper';
import { CellButton } from './components/CellButton';
import { DigitalDisplay } from './components/DigitalDisplay';
import { WinModal } from './components/WinModal';
import {
  playClickSound,
  playFlagSound,
  playExplodeSound,
  playWinSound,
} from './utils/audio';

const CELL_SIZE_CLASSES: Record<Difficulty, string> = {
  beginner: 'w-9 h-9 sm:w-11 sm:h-11',
  intermediate: 'w-7 h-7 sm:w-8 sm:h-8',
  advanced: 'w-6 h-6 sm:w-7 sm:h-7',
};

const CONTAINER_MAX_WIDTH: Record<Difficulty, string> = {
  beginner: 'max-w-xl',
  intermediate: 'max-w-3xl',
  advanced: 'max-w-5xl',
};

const getBestTimeKey = (difficulty: Difficulty) => `minesweeper_best_time_${difficulty}`;

export default function App() {
  const [difficulty, setDifficulty] = useState<Difficulty>('beginner');
  const config = DIFFICULTY_CONFIGS[difficulty];
  const [board, setBoard] = useState<Cell[][]>(() =>
    createEmptyBoard(config.rows, config.cols)
  );
  const [status, setStatus] = useState<GameStatus>('ready');
  const [faceMood, setFaceMood] = useState<FaceMood>('idle');
  const [timer, setTimer] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [inputMode, setInputMode] = useState<'dig' | 'flag'>('dig');
  const [bestTime, setBestTime] = useState<number | null>(() => {
    const saved = localStorage.getItem(getBestTimeKey('beginner'));
    return saved ? parseInt(saved, 10) : null;
  });
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);
  const [showHelp, setShowHelp] = useState<boolean>(false);

  const timerIntervalRef = useRef<number | null>(null);

  // Stop timer helper
  const stopTimer = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, []);

  // Reset / New game (keeps current difficulty)
  const handleReset = useCallback(() => {
    stopTimer();
    setBoard(createEmptyBoard(config.rows, config.cols));
    setStatus('ready');
    setFaceMood('idle');
    setTimer(0);
    setIsNewRecord(false);
  }, [stopTimer, config.rows, config.cols]);

  // Switch difficulty and start a fresh game at the new size
  const handleDifficultyChange = useCallback(
    (next: Difficulty) => {
      if (next === difficulty) return;
      stopTimer();
      const nextConfig = DIFFICULTY_CONFIGS[next];
      setDifficulty(next);
      setBoard(createEmptyBoard(nextConfig.rows, nextConfig.cols));
      setStatus('ready');
      setFaceMood('idle');
      setTimer(0);
      setIsNewRecord(false);
      const saved = localStorage.getItem(getBestTimeKey(next));
      setBestTime(saved ? parseInt(saved, 10) : null);
    },
    [difficulty, stopTimer]
  );

  // Start timer on first active move
  const startTimer = useCallback(() => {
    stopTimer();
    timerIntervalRef.current = window.setInterval(() => {
      setTimer((prev) => {
        if (prev >= 999) {
          stopTimer();
          return 999;
        }
        return prev + 1;
      });
    }, 1000);
  }, [stopTimer]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, []);

  // Handle cell opening
  const handleOpen = useCallback(
    (r: number, c: number) => {
      if (status === 'won' || status === 'lost') return;

      let currentBoard = board;

      // First click: place mines safely
      if (status === 'ready') {
        currentBoard = populateMines(board, r, c, config.rows, config.cols, config.mines);
        setStatus('playing');
        startTimer();
      }

      const result = revealCell(currentBoard, r, c);
      setBoard(result.board);

      if (result.isGameOver) {
        stopTimer();
        setStatus('lost');
        setFaceMood('lost');
        if (soundEnabled) playExplodeSound();
      } else if (result.isWon) {
        stopTimer();
        setStatus('won');
        setFaceMood('won');
        if (soundEnabled) playWinSound();

        const finalTime = timer === 0 ? 1 : timer;
        if (bestTime === null || finalTime < bestTime) {
          setBestTime(finalTime);
          setIsNewRecord(true);
          localStorage.setItem(getBestTimeKey(difficulty), finalTime.toString());
        }
      } else {
        if (soundEnabled) playClickSound();
      }
    },
    [status, board, timer, bestTime, soundEnabled, startTimer, stopTimer, config, difficulty]
  );

  // Handle cell flag toggle
  const handleFlag = useCallback(
    (r: number, c: number) => {
      if (status === 'won' || status === 'lost') return;
      if (board[r][c].isOpen) return;

      const newBoard = toggleFlag(board, r, c);
      setBoard(newBoard);
      if (soundEnabled) playFlagSound();
    },
    [status, board, soundEnabled]
  );

  // Handle chord reveal on numbered cells
  const handleChord = useCallback(
    (r: number, c: number) => {
      if (status !== 'playing') return;

      const result = chordCell(board, r, c);
      if (!result.triggered) return;

      setBoard(result.board);

      if (result.isGameOver) {
        stopTimer();
        setStatus('lost');
        setFaceMood('lost');
        if (soundEnabled) playExplodeSound();
      } else if (result.isWon) {
        stopTimer();
        setStatus('won');
        setFaceMood('won');
        if (soundEnabled) playWinSound();

        const finalTime = timer === 0 ? 1 : timer;
        if (bestTime === null || finalTime < bestTime) {
          setBestTime(finalTime);
          setIsNewRecord(true);
          localStorage.setItem(getBestTimeKey(difficulty), finalTime.toString());
        }
      } else {
        if (soundEnabled) playClickSound();
      }
    },
    [status, board, timer, bestTime, soundEnabled, stopTimer, difficulty]
  );

  const handleCellMouseDown = () => {
    if (status === 'playing' || status === 'ready') {
      setFaceMood('pointing');
    }
  };

  const handleCellMouseUp = () => {
    if (status === 'playing' || status === 'ready') {
      setFaceMood('idle');
    }
  };

  const flaggedCount = countFlags(board);
  const remainingMines = Math.max(0, config.mines - flaggedCount);

  const getStatusText = () => {
    if (status === 'ready') return 'Ready to Scan';
    if (status === 'playing') return 'Scanning...';
    if (status === 'won') return 'System Clear';
    return 'Critical Failure';
  };

  const getStatusColor = () => {
    if (status === 'ready') return 'text-indigo-500';
    if (status === 'playing') return 'text-indigo-600 animate-pulse';
    if (status === 'won') return 'text-emerald-500';
    return 'text-red-500';
  };

  const getFaceEmoji = () => {
    if (status === 'won') return '😎';
    if (status === 'lost') return '😵';
    if (faceMood === 'pointing') return '😮';
    return '🙂';
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col items-center justify-center p-3 sm:p-6 transition-colors">
      <div
        className={`w-full ${CONTAINER_MAX_WIDTH[difficulty]} bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col gap-6 items-center transition-[max-width] duration-200`}
      >
        {/* Difficulty Selector */}
        <div
          id="difficulty-selector"
          className="w-full flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700"
        >
          {(Object.keys(DIFFICULTY_CONFIGS) as Difficulty[]).map((d) => (
            <button
              key={d}
              id={`difficulty-${d}-btn`}
              type="button"
              onClick={() => handleDifficultyChange(d)}
              aria-pressed={difficulty === d}
              className={`flex-1 px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                difficulty === d
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {DIFFICULTY_CONFIGS[d].label}
            </button>
          ))}
        </div>

        {/* Header Dashboard with Geometric Balance */}
        <div
          id="scoreboard-header"
          className="w-full flex justify-between items-center bg-slate-100 dark:bg-slate-800/80 px-4 sm:px-6 py-3.5 sm:py-4 rounded-2xl border border-slate-200 dark:border-slate-700"
        >
          {/* Mines Counter */}
          <div className="flex flex-col items-center">
            <span className="text-[10px] uppercase tracking-widest font-bold text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1">
              <Bomb className="w-3 h-3 text-indigo-500" />
              Mines
            </span>
            <span
              id="mine-count"
              className="text-2xl sm:text-3xl font-mono font-black text-indigo-600 dark:text-indigo-400 tracking-wider"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {String(remainingMines).padStart(3, '0')}
            </span>
          </div>

          {/* Central Title & Mood / Reset */}
          <div className="text-center px-2 flex flex-col items-center">
            <div className="flex items-center gap-2 mb-0.5">
              <h1 className="text-lg sm:text-xl font-black tracking-tighter text-slate-900 dark:text-white uppercase">
                MINESWEEPER
              </h1>
              <button
                id="reset-face-btn"
                type="button"
                onClick={handleReset}
                title="새 게임 시작"
                aria-label="새 게임 시작"
                className="w-8 h-8 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 shadow-xs hover:bg-slate-50 active:scale-95 flex items-center justify-center text-base transition-transform cursor-pointer"
              >
                {getFaceEmoji()}
              </button>
            </div>
            <div
              id="status-msg"
              className={`text-[10px] font-bold uppercase tracking-widest ${getStatusColor()}`}
            >
              {getStatusText()}
            </div>
          </div>

          {/* Timer Display */}
          <div className="flex flex-col items-center">
            <span className="text-[10px] uppercase tracking-widest font-bold text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1">
              <Clock className="w-3 h-3 text-indigo-500" />
              Time
            </span>
            <span
              id="timer"
              className="text-2xl sm:text-3xl font-mono font-black text-indigo-600 dark:text-indigo-400 tracking-wider"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {String(timer).padStart(3, '0')}
            </span>
          </div>
        </div>

        {/* Geometric Grid (size depends on difficulty) */}
        <div
          id="game-board-container"
          className="w-full p-2 sm:p-2.5 bg-slate-200 dark:bg-slate-950 rounded-2xl border-2 border-slate-300 dark:border-slate-800 shadow-inner flex justify-center items-center overflow-auto"
        >
          <div
            id="game-board"
            className="grid gap-1 sm:gap-1.5"
            style={{ gridTemplateColumns: `repeat(${config.cols}, minmax(0, 1fr))` }}
            onMouseLeave={handleCellMouseUp}
          >
            {board.map((row) =>
              row.map((cell) => (
                <CellButton
                  key={`${cell.r}-${cell.c}`}
                  cell={cell}
                  isGameActive={status !== 'won' && status !== 'lost'}
                  inputMode={inputMode}
                  sizeClass={CELL_SIZE_CLASSES[difficulty]}
                  onOpen={handleOpen}
                  onFlag={handleFlag}
                  onChord={handleChord}
                  onMouseDown={handleCellMouseDown}
                  onMouseUp={handleCellMouseUp}
                />
              ))
            )}
          </div>
        </div>

        {/* Banner on completion */}
        {status === 'won' && (
          <div
            id="result-banner"
            className="w-full py-3 bg-indigo-600 text-white text-center rounded-xl font-bold uppercase tracking-widest text-xs shadow-md animate-pulse"
          >
            Mission Accomplished — {config.rows}x{config.cols} Cleared
          </div>
        )}

        {status === 'lost' && (
          <div
            id="result-banner-lost"
            className="w-full py-3 bg-red-500 text-white text-center rounded-xl font-bold uppercase tracking-widest text-xs shadow-md flex items-center justify-center gap-2"
          >
            <Bomb className="w-4 h-4" />
            Mine Detonated — Click Face to Restart
          </div>
        )}

        {/* Controls & Tools Bar */}
        <div className="w-full flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-slate-800/80">
          {/* Mobile / Touch mode toggler */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              id="mode-dig-btn"
              type="button"
              onClick={() => setInputMode('dig')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                inputMode === 'dig'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Shovel className="w-3.5 h-3.5" />
              열기 (Dig)
            </button>
            <button
              id="mode-flag-btn"
              type="button"
              onClick={() => setInputMode('flag')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                inputMode === 'flag'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              깃발 (Flag)
            </button>
          </div>

          {/* Quick utility icons (sound, guide, best record) */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-bold mr-1">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                {bestTime !== null ? `${bestTime}s` : '--'}
              </span>
            </div>

            <button
              id="help-toggle-btn"
              type="button"
              onClick={() => setShowHelp((prev) => !prev)}
              aria-label="가이드"
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
            <button
              id="sound-toggle-btn"
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? '음소거' : '소리 켜기'}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-indigo-600" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>
          </div>
        </div>

        {/* Legend Footer from Geometric Balance */}
        <div className="flex gap-6 sm:gap-8 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-slate-300 dark:bg-slate-700 rounded-sm"></div>
            Left: Open
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-indigo-500 rounded-sm"></div>
            Right: Flag
          </div>
        </div>

        {/* Help guide toggle container */}
        {showHelp && (
          <div className="w-full p-4 bg-indigo-50/70 dark:bg-slate-800/80 border border-indigo-100 dark:border-slate-700 rounded-2xl text-xs text-slate-600 dark:text-slate-300 space-y-1.5 animate-in fade-in">
            <p className="font-bold text-indigo-900 dark:text-indigo-300 uppercase tracking-wider text-[11px]">
              조작 및 단축키 안내
            </p>
            <p>• <strong>좌클릭</strong>: 타일 열기 (첫 클릭은 항상 안전합니다)</p>
            <p>• <strong>우클릭 / 롱터치</strong>: 깃발 꽂기</p>
            <p>• <strong>숫자 클릭</strong>: 주변 깃발 수가 일치하면 남은 인접 타일 자동 열기 (Chording)</p>
            <p>• <strong>헤더 스마일 아이콘</strong>: 즉시 재시작</p>
          </div>
        )}

      </div>

      {/* Victory Celebration Modal */}
      {status === 'won' && (
        <WinModal
          time={timer}
          bestTime={bestTime}
          isNewRecord={isNewRecord}
          onRestart={handleReset}
        />
      )}
    </div>
  );
}
