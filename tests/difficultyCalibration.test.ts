import { describe, expect, it } from "bun:test";
import {
  collectPuzzles,
  deriveThresholds,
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
  it("splits 18 distinct scores into nine pairs", () => {
    const scores = Array.from({ length: 18 }, (_, index) => index - 9);
    expect(deriveThresholds(scores)).toEqual([-7, -5, -3, -1, 1, 3, 5, 7]);
  });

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
  it("returns the default V4 score with the original puzzle and sources", () => {
    const puzzle = "000000000000002065000040700053000480049000001100030000708100020000503000004700009";
    const sources = ["puzzles2.txt"];
    expect(scorePuzzle(puzzle, sources)).toEqual({ puzzle, sources, score: 11592 });
  });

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
