import { Cell, Difficulty, DifficultyConfig } from '../types';

export const BOARD_SIZE = 9;
export const TOTAL_MINES = 10;

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  beginner: { rows: 9, cols: 9, mines: 10, label: '초급' },
  intermediate: { rows: 16, cols: 16, mines: 40, label: '중급' },
  advanced: { rows: 16, cols: 30, mines: 99, label: '고급' },
};

export const DIRECTIONS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

export function createEmptyBoard(rows = BOARD_SIZE, cols = BOARD_SIZE): Cell[][] {
  const board: Cell[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: Cell[] = [];
    for (let c = 0; c < cols; c++) {
      row.push({
        r,
        c,
        isMine: false,
        isOpen: false,
        isFlagged: false,
        neighborMines: 0,
      });
    }
    board.push(row);
  }
  return board;
}

export function populateMines(
  board: Cell[][],
  safeR: number,
  safeC: number,
  rows = BOARD_SIZE,
  cols = BOARD_SIZE,
  minesCount = TOTAL_MINES
): Cell[][] {
  // Clone board deeply
  const newBoard: Cell[][] = board.map(row => row.map(cell => ({ ...cell })));

  // Generate all valid locations except the safe clicked cell and optionally its immediate neighbors if space allows
  const availableCoords: [number, number][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Keep at least the clicked cell safe
      if (r === safeR && c === safeC) continue;
      availableCoords.push([r, c]);
    }
  }

  // Shuffle available coordinates
  for (let i = availableCoords.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [availableCoords[i], availableCoords[j]] = [availableCoords[j], availableCoords[i]];
  }

  // Place mines
  const mineLocations = availableCoords.slice(0, minesCount);
  mineLocations.forEach(([r, c]) => {
    newBoard[r][c].isMine = true;
  });

  // Calculate neighbor numbers
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (newBoard[r][c].isMine) continue;
      let count = 0;
      for (const [dr, dc] of DIRECTIONS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && newBoard[nr][nc].isMine) {
          count++;
        }
      }
      newBoard[r][c].neighborMines = count;
    }
  }

  return newBoard;
}

export function revealCell(
  board: Cell[][],
  targetR: number,
  targetC: number
): { board: Cell[][]; isGameOver: boolean; isWon: boolean } {
  const rows = board.length;
  const cols = board[0].length;
  const newBoard: Cell[][] = board.map(row => row.map(cell => ({ ...cell })));

  const target = newBoard[targetR][targetC];
  if (target.isOpen || target.isFlagged) {
    return { board: newBoard, isGameOver: false, isWon: false };
  }

  // If clicked a mine -> lost!
  if (target.isMine) {
    target.isOpen = true;
    target.isExploded = true;

    // Reveal all mines and incorrect flags
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = newBoard[r][c];
        if (cell.isMine && !cell.isFlagged) {
          cell.isOpen = true;
        } else if (!cell.isMine && cell.isFlagged) {
          cell.isWrongFlag = true;
        }
      }
    }

    return { board: newBoard, isGameOver: true, isWon: false };
  }

  // Flood fill / BFS reveal
  const queue: [number, number][] = [[targetR, targetC]];
  target.isOpen = true;

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    const curr = newBoard[r][c];

    if (curr.neighborMines === 0) {
      for (const [dr, dc] of DIRECTIONS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
          const neighbor = newBoard[nr][nc];
          if (!neighbor.isOpen && !neighbor.isFlagged && !neighbor.isMine) {
            neighbor.isOpen = true;
            if (neighbor.neighborMines === 0) {
              queue.push([nr, nc]);
            }
          }
        }
      }
    }
  }

  // Check win condition
  const won = checkWinCondition(newBoard);
  if (won) {
    // Flag all unflagged mines automatically
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (newBoard[r][c].isMine) {
          newBoard[r][c].isFlagged = true;
        }
      }
    }
  }

  return { board: newBoard, isGameOver: false, isWon: won };
}

export function chordCell(
  board: Cell[][],
  r: number,
  c: number
): { board: Cell[][]; isGameOver: boolean; isWon: boolean; triggered: boolean } {
  const target = board[r][c];
  if (!target.isOpen || target.neighborMines === 0) {
    return { board, isGameOver: false, isWon: false, triggered: false };
  }

  const rows = board.length;
  const cols = board[0].length;

  // Count adjacent flags
  let flagCount = 0;
  for (const [dr, dc] of DIRECTIONS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
      if (board[nr][nc].isFlagged) {
        flagCount++;
      }
    }
  }

  if (flagCount !== target.neighborMines) {
    return { board, isGameOver: false, isWon: false, triggered: false };
  }

  // Open all unflagged unopened neighbors
  let nextBoard = board.map(row => row.map(cell => ({ ...cell })));
  let hitMine = false;

  for (const [dr, dc] of DIRECTIONS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
      const neighbor = nextBoard[nr][nc];
      if (!neighbor.isOpen && !neighbor.isFlagged) {
        const result = revealCell(nextBoard, nr, nc);
        nextBoard = result.board;
        if (result.isGameOver) {
          hitMine = true;
          break;
        }
      }
    }
  }

  if (hitMine) {
    return { board: nextBoard, isGameOver: true, isWon: false, triggered: true };
  }

  const won = checkWinCondition(nextBoard);
  return { board: nextBoard, isGameOver: false, isWon: won, triggered: true };
}

export function toggleFlag(board: Cell[][], r: number, c: number): Cell[][] {
  const cell = board[r][c];
  if (cell.isOpen) return board;

  return board.map((row, rowIdx) =>
    row.map((colCell, colIdx) => {
      if (rowIdx === r && colIdx === c) {
        return { ...colCell, isFlagged: !colCell.isFlagged };
      }
      return colCell;
    })
  );
}

export function checkWinCondition(board: Cell[][]): boolean {
  for (const row of board) {
    for (const cell of row) {
      if (!cell.isMine && !cell.isOpen) {
        return false;
      }
    }
  }
  return true;
}

export function countFlags(board: Cell[][]): number {
  let count = 0;
  for (const row of board) {
    for (const cell of row) {
      if (cell.isFlagged) count++;
    }
  }
  return count;
}
