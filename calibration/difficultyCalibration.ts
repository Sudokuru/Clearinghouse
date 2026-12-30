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
      if (!puzzles.has(puzzle)) puzzles.set(puzzle, new Set());
      puzzles.get(puzzle)!.add(name);
    }
  }
  return new Map([...puzzles].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
    .map(([puzzle, sources]) => [puzzle, [...sources].sort()]));
}

export function scorePuzzle(puzzle: string, sources: string[]): ScoredPuzzle {
  try {
    if (!/^[0-9]{81}$/.test(puzzle)) throw new Error("Expected 81 digits for a 9x9 puzzle.");
    const board = getPuzzle(puzzle);
    const solution = getPuzzleSolution(board);
    const score = getRawDifficulty(board, solution);
    if (!Number.isSafeInteger(score)) throw new Error("Scorer did not return a safe integer.");
    return { puzzle, sources, score };
  } catch (error) {
    return {
      puzzle, sources,
      error: error instanceof PuzzleValidationError ? error.code :
        !/^[0-9]{81}$/.test(puzzle) ? "INVALID_INPUT" : "SCORING_ERROR",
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
  if (gaps.length < 8) throw new Error("Insufficient distinct score gaps for nine labels.");
  const thresholds = Array.from({ length: 8 }, (_, index) => {
    const target = (index + 1) * sorted.length;
    let best = gaps[0];
    for (const gap of gaps) {
      if (Math.abs(gap.count * 9 - target) < Math.abs(best.count * 9 - target)) best = gap;
    }
    return best.threshold;
  });
  if (new Set(thresholds).size !== 8) throw new Error("Tied populations prevent eight distinct boundaries.");
  return thresholds;
}
