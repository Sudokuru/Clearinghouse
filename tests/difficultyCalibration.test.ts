import { describe, expect, it } from "bun:test";
import {
  collectPuzzles,
  deriveThresholds,
  readCheckpoint,
  scorePuzzle,
} from "../calibration/difficultyCalibration";

describe("collectPuzzles", () => {
  it("counts a puzzle once while retaining every source it came from", () => {
    const inputs = [
      { name: "second.txt", text: " 222\r\n111\r\n222\r\n" },
      { name: "first.txt", text: "111\n" },
    ];

    expect([...collectPuzzles(inputs)]).toEqual([
      ["111", ["first.txt", "second.txt"]],
      ["222", ["second.txt"]],
    ]);
  });
});

describe("deriveThresholds", () => {
  it("keeps equal scores together and favors the lower gap when equally close", () => {
    // The first ninth targets two puzzles. The two puzzles scoring 1
    // straddle that cut, so the first band ends after the single score of 0.
    const scores = [16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 1, 0];

    expect(deriveThresholds(scores)).toEqual([1, 3, 5, 7, 9, 11, 13, 15]);
  });

  it("rejects a distribution whose tied scores collapse multiple boundaries", () => {
    const scores = [...Array(100).fill(0), 1, 2, 3, 4, 5, 6, 7, 8];

    expect(() => deriveThresholds(scores)).toThrow("distinct boundaries");
  });
});

describe("scorePuzzle", () => {
  it("records malformed and nonunique puzzles as distinct failures", () => {
    const sources = ["puzzles.txt"];
    const ambiguousPuzzle = "0".repeat(81);

    expect(scorePuzzle("invalid", sources)).toMatchObject({
      puzzle: "invalid", sources, error: "INVALID_INPUT",
    });
    expect(scorePuzzle(ambiguousPuzzle, sources)).toMatchObject({
      puzzle: ambiguousPuzzle, sources, error: "MULTIPLE_SOLUTIONS",
    });
  });
});

describe("readCheckpoint", () => {
  const context = { inputs: ["original"] };
  const puzzles = new Map([
    ["111", ["puzzles.txt"]],
    ["222", ["puzzles.txt"]],
    ["333", ["puzzles.txt"]],
  ]);
  const scored = { puzzle: "111", sources: ["puzzles.txt"], score: -12 };
  const failed = { puzzle: "222", sources: ["puzzles.txt"], error: "INVALID_INPUT", message: "Invalid puzzle" };

  function checkpoint(...rows: Array<typeof scored | typeof failed>): string {
    return [context, ...rows].map((row) => JSON.stringify(row)).join("\n") + "\n";
  }

  it("restores the completed prefix, including failed puzzles", () => {
    const rows = readCheckpoint(checkpoint(scored, failed), context, puzzles);

    expect(rows).toEqual([scored, failed]);
  });

  it("rejects a checkpoint for different inputs", () => {
    expect(() => readCheckpoint(checkpoint(scored), { inputs: ["changed"] }, puzzles))
      .toThrow("context differs");
  });

  it("rejects a skipped or repeated puzzle before resuming", () => {
    expect(() => readCheckpoint(checkpoint(failed), context, puzzles))
      .toThrow("Invalid checkpoint row 2");
    expect(() => readCheckpoint(checkpoint(scored, scored), context, puzzles))
      .toThrow("Invalid checkpoint row 3");
  });

  it("rejects a truncated final record", () => {
    const truncated = checkpoint(scored, failed).slice(0, -5);

    expect(() => readCheckpoint(truncated, context, puzzles)).toThrow("Incomplete checkpoint line");
  });
});
