# V4 game difficulty calibration

The calibration command scores the Clearinghouse puzzle corpus with the default V4 scorer and derives nine approximately equal population bands. Each unique puzzle is counted once, and tied scores stay in the same band.

After calibration, open `game-difficulty-results/summary.json` from the Clearinghouse root to review the results, package revision, and input hashes.

## Run calibration

From the Clearinghouse directory, with the sibling package checkout available:

```sh
bun calibration/calibrateGameDifficulty.ts
```

The script writes to the ignored `game-difficulty-results/` directory in Clearinghouse. The script uses six workers, processes batches concurrently, and writes records in stable puzzle-string order. It produces:

- `scores.jsonl`: a score or explicit error for every unique input puzzle, including source membership.
- `failures.json`: all validation and scoring failures.
- `gameDifficultyThresholds.ts` for the package to consume.
- `summary.json`: coverage, quantiles, label counts, source distributions, boundaries, and representative puzzles.

Each run scores the full corpus from scratch and replaces the local results after scoring. Unexpected scoring errors block calibration; validation errors are listed separately and must be reviewed before freezing thresholds. The full score artifact is generated locally rather than checked in.

When deliberately recalibrating, run the complete corpus, investigate every failure, inspect distribution changes, and copy the generated `gameDifficultyThresholds.ts` to `../package/V4/`. Review and commit the generated module in the package so standalone builds can use it. Legacy Clearinghouse ranges, ingestion, Redis, exports, and drill workflows remain on their existing score scale.
