import { SUDOKU_GAME_DIFFICULTIES } from "../../package/V4/Types";
import { getRawDifficulty } from "../../package/V4/difficulty";
import { getPuzzle, getPuzzleSolution, PuzzleValidationError } from "../../package/V4/validate";

export type ScoredPuzzle = {
  puzzle: string;
  sources: string[];
} & ({ score: number } | { error: string; message: string });

/** Preserve source membership while giving each exact puzzle equal weight. */
export function collectPuzzles(inputs: { name: string; text: string }[]): Map<string, string[]> {
  const puzzles = new Map<string, Set<string>>();
  for (const { name, text } of inputs) {
    for (const line of text.split(/\r?\n/)) {
      const puzzle = line.trim();
      if (!puzzle) continue;
      const sources = puzzles.get(puzzle) ?? new Set<string>();
      sources.add(name);
      puzzles.set(puzzle, sources);
    }
  }
  const ordered = new Map<string, string[]>();
  for (const puzzle of [...puzzles.keys()].sort()) {
    ordered.set(puzzle, [...puzzles.get(puzzle)!].sort());
  }
  return ordered;
}

export function scorePuzzle(puzzle: string, sources: string[]): ScoredPuzzle {
  if (!/^[0-9]{81}$/.test(puzzle)) {
    return { puzzle, sources, error: "INVALID_INPUT", message: "Expected 81 digits for a 9x9 puzzle." };
  }

  try {
    const board = getPuzzle(puzzle);
    const solution = getPuzzleSolution(board);
    const score = getRawDifficulty(board, solution);
    if (!Number.isSafeInteger(score)) throw new Error("Scorer did not return a safe integer.");
    return { puzzle, sources, score };
  } catch (error) {
    return {
      puzzle, sources,
      error: error instanceof PuzzleValidationError ? error.code : "SCORING_ERROR",
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

/** Nearest cumulative ninth at a distinct-score gap; lower count wins ties. */
export function deriveThresholds(scores: readonly number[]): number[] {
  if (!scores.length || scores.some((score) => !Number.isSafeInteger(score))) {
    throw new Error("Calibration requires finite integer scores.");
  }
  const sorted = [...scores].sort((a, b) => a - b);
  const gaps: { count: number; threshold: number }[] = [];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] !== sorted[i - 1]) gaps.push({ count: i, threshold: sorted[i] });
  }
  const labelCount = SUDOKU_GAME_DIFFICULTIES.length;
  if (gaps.length < labelCount - 1) {
    throw new Error("Insufficient distinct scores for all difficulty labels.");
  }

  const thresholds: number[] = [];
  for (let band = 1; band < labelCount; band++) {
    const targetCount = band * sorted.length / labelCount;
    let closest = gaps[0];
    // Gaps are ascending. A strict comparison keeps the lower count on ties.
    for (const gap of gaps) {
      if (Math.abs(gap.count - targetCount) < Math.abs(closest.count - targetCount)) {
        closest = gap;
      }
    }
    thresholds.push(closest.threshold);
  }

  if (new Set(thresholds).size !== thresholds.length) {
    throw new Error("Tied populations prevent distinct boundaries for every label.");
  }
  return thresholds;
}
