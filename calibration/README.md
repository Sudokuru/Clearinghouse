# V4 game difficulty calibration

The calibration command scores the Clearinghouse puzzle corpus with the default V4 scorer and derives nine approximately equal population bands. Each unique puzzle is counted once, and tied scores stay in the same band.

The checked-in JSON records the thresholds, population counts, quantiles, example puzzles, and run provenance. [Calibration results](game-difficulty-calibration.json)

## Reproduce or resume

From the Clearinghouse directory, with the sibling package checkout available:

```sh
bun calibration/calibrateGameDifficulty.ts
```

The script writes to the ignored `game-difficulty-results/` directory in Clearinghouse. The script uses six workers, processes batches concurrently, and writes records in stable puzzle-string order. It produces:

- `scores.jsonl`: context header followed by a score or explicit error for every unique input puzzle, including source membership.
- `failures.json`: all validation and scoring failures.
- `gameDifficultyThresholds.ts` for the package to consume.
- `summary.json`: coverage, quantiles, label counts, source distributions, boundaries, and representative puzzles.

Re-run the same command to resume a completed ordered prefix or regenerate the summary. Input hashes, source hashes, calibration-helper hash, and base revision must match; otherwise move the existing results directory aside so the script can create a new one. One process may write to a given output directory at a time. A partially written final JSONL line is rejected explicitly: remove only that incomplete final line before resuming. Unexpected scoring errors block calibration; validation errors are listed separately and must be reviewed before freezing thresholds. The full score artifact is generated locally rather than checked in.

When deliberately recalibrating, run the complete corpus, investigate every failure, inspect distribution changes, and copy the generated `gameDifficultyThresholds.ts` to `../package/V4/`. Update the checked-in JSON summary. Review and commit the generated module in the package so standalone builds can use it. Legacy Clearinghouse ranges, ingestion, Redis, exports, and drill workflows remain on their existing score scale.
