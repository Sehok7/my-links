# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A single-page 9x9 Minesweeper game (10 mines) built with React 19 + TypeScript + Vite, styled with Tailwind CSS v4. This is a Google AI Studio-scaffolded project (see `metadata.json`), but the game itself is pure client-side state — it does not call the Gemini API or any backend.

## Commands

Package manager: either `npm` or `bun` work (`bun.lock` is present).

- Install: `npm install`
- Dev server: `npm run dev` (Vite, port 3000, `--host=0.0.0.0`)
- Type-check: `npm run lint` (runs `tsc --noEmit`; there is no separate ESLint config)
- Build: `npm run build`
- Preview production build: `npm run preview`
- Clean: `npm run clean` (removes `dist` and `server.js`)

There is no test suite/framework configured in this repo.

## Architecture

All game logic lives in `src/utils/minesweeper.ts` as pure, immutable functions operating on a `Cell[][]` board (`src/types.ts`). Every function (`revealCell`, `chordCell`, `toggleFlag`, `populateMines`) deep-clones the board and returns a new one rather than mutating in place — this is the pattern to follow when extending board logic.

- `populateMines(board, safeR, safeC)` places mines only after the first click, guaranteeing the first-clicked cell is never a mine.
- `revealCell` does a BFS flood-fill from the clicked cell, expanding through zero-neighbor cells, and marks the game lost/won as appropriate. On loss, it reveals all mines and marks incorrectly-placed flags (`isWrongFlag`). On win, it auto-flags all remaining mines.
- `chordCell` implements "chording": clicking an already-open numbered cell whose adjacent flag count matches its number auto-reveals the remaining unflagged neighbors (reusing `revealCell` internally).

`src/App.tsx` is the single stateful container — it owns board state, game status (`ready` | `playing` | `won` | `lost`), the timer (interval-based, started on first move), sound toggle, input mode (`dig`/`flag`, for touch devices without right-click), and the best-time record (persisted to `localStorage` under `minesweeper_best_time_9x9`). It wires user actions to the pure functions in `minesweeper.ts` and updates status/sound/timer as side effects.

Components under `src/components/` are presentational:
- `CellButton.tsx` — a single board cell. Handles left-click (open/chord depending on state), right-click/`onContextMenu` (flag), and a manual long-press timer for touch devices to trigger flagging without native context menus.
- `WinModal.tsx` — win screen with `canvas-confetti` celebration animation.

Sound effects (`src/utils/audio.ts`) are synthesized on the fly via the Web Audio API (oscillators/gain nodes) — there are no audio asset files.

UI copy is a mix of English and Korean by design (labels/status are English, help text and the win modal are Korean); match the existing language per-section when editing UI text.
