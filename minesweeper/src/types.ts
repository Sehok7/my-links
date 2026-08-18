export type GameStatus = 'ready' | 'playing' | 'won' | 'lost';

export type FaceMood = 'idle' | 'pointing' | 'won' | 'lost';

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

export interface DifficultyConfig {
  rows: number;
  cols: number;
  mines: number;
  label: string;
}

export interface Cell {
  r: number;
  c: number;
  isMine: boolean;
  isOpen: boolean;
  isFlagged: boolean;
  neighborMines: number;
  isExploded?: boolean;
  isWrongFlag?: boolean;
}

export interface GameStats {
  bestTime: number | null;
  gamesWon: number;
  gamesPlayed: number;
}
